-- Pieces out with a customer now sit on a real memo (compulsory), and can be finalized into a sale on that memo.
-- Existing holds without a memo number are kept; every new or changed hold needs one.
alter table public.order_holds add constraint order_holds_memo_required check (memo_no is not null) not valid;
alter table public.trade_holds add constraint trade_holds_memo_required check (memo_no is not null) not valid;

-- Internal: removes a memo that holds nothing (no pieces, payments, returns or pieces out).
create function public.drop_memo_if_unused(p_memo text) returns void
language plpgsql security definer set search_path = '' as $$
declare mid uuid;
begin
  if p_memo is null then return; end if;
  select id into mid from public.memos where memo_no = p_memo;
  if mid is null then return; end if;
  if exists (select 1 from public.orders where memo_id = mid) or exists (select 1 from public.trades where memo_id = mid)
     or exists (select 1 from public.payments where memo_id = mid) or exists (select 1 from public.returns where memo_id = mid)
     or exists (select 1 from public.order_holds where memo_no = p_memo) or exists (select 1 from public.trade_holds where memo_no = p_memo) then
    return;
  end if;
  delete from public.memos where id = mid;
end $$;

create function public.drop_memo_after_hold() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.drop_memo_if_unused(old.memo_no);
  return null;
end $$;
create trigger order_holds_drop_memo after delete on public.order_holds for each row execute function public.drop_memo_after_hold();
create trigger trade_holds_drop_memo after delete on public.trade_holds for each row execute function public.drop_memo_after_hold();

-- A memo with pieces out cannot be deleted.
create function public.memo_block_delete_with_holds() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.order_holds where memo_no = old.memo_no) or exists (select 1 from public.trade_holds where memo_no = old.memo_no) then
    raise exception 'Memo % still has pieces out with a customer. Bring them back or finalize them first.', old.memo_no;
  end if;
  return old;
end $$;
create trigger memos_block_delete before delete on public.memos for each row execute function public.memo_block_delete_with_holds();

create or replace function public.set_order_hold(p_order uuid, p_held_by text, p_since date default null, p_note text default null, p_memo text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare who text := btrim(p_held_by); sold numeric; memo text := nullif(upper(btrim(p_memo)), ''); mid uuid; old text;
begin
  if public.current_app_role() is null then raise exception 'You do not have permission to do this.' using errcode = '42501'; end if;
  if who is null or who = '' then raise exception 'Enter who has the piece.'; end if;
  if memo is null then raise exception 'Enter the memo number.'; end if;
  if memo !~ '^[A-Z0-9._-]{1,20}$' then raise exception 'Memo: letters, numbers and . _ - only (up to 20).'; end if;
  select sale_price into sold from public.orders where id = p_order for update;
  if not found then raise exception 'That order does not exist.' using errcode = 'P0002'; end if;
  if sold is not null then raise exception 'This piece is already sold. Return it first if it came back.'; end if;
  select memo_no into old from public.order_holds where order_id = p_order;
  mid := public.get_or_create_memo(memo, who);                       -- one memo number, one customer
  select b.name into who from public.memos m join public.buyers b on b.id = m.buyer_id where m.id = mid;
  insert into public.order_holds (order_id, held_by, held_since, note, memo_no, created_by)
  values (p_order, who, coalesce(p_since, current_date), nullif(btrim(p_note), ''), memo, (select auth.uid()))
  on conflict (order_id) do update set held_by = excluded.held_by, held_since = excluded.held_since, note = excluded.note, memo_no = excluded.memo_no;
  if old is not null and old <> memo then perform public.drop_memo_if_unused(old); end if;
  perform public.write_audit('order.hold_set', 'order', p_order::text, jsonb_build_object('held_by', who, 'memo', memo));
end $$;

create or replace function public.set_trade_hold(p_trade uuid, p_held_by text, p_since date default null, p_note text default null, p_memo text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare who text := btrim(p_held_by); sold numeric; memo text := nullif(upper(btrim(p_memo)), ''); mid uuid; old text;
begin
  if public.current_app_role() is null then raise exception 'You do not have permission to do this.' using errcode = '42501'; end if;
  if who is null or who = '' then raise exception 'Enter who has the piece.'; end if;
  if memo is null then raise exception 'Enter the memo number.'; end if;
  if memo !~ '^[A-Z0-9._-]{1,20}$' then raise exception 'Memo: letters, numbers and . _ - only (up to 20).'; end if;
  select sale_price into sold from public.trades where id = p_trade for update;
  if not found then raise exception 'That trading item does not exist.' using errcode = 'P0002'; end if;
  if sold is not null then raise exception 'This piece is already sold. Return it first if it came back.'; end if;
  select memo_no into old from public.trade_holds where trade_id = p_trade;
  mid := public.get_or_create_memo(memo, who);
  select b.name into who from public.memos m join public.buyers b on b.id = m.buyer_id where m.id = mid;
  insert into public.trade_holds (trade_id, held_by, held_since, note, memo_no, created_by)
  values (p_trade, who, coalesce(p_since, current_date), nullif(btrim(p_note), ''), memo, (select auth.uid()))
  on conflict (trade_id) do update set held_by = excluded.held_by, held_since = excluded.held_since, note = excluded.note, memo_no = excluded.memo_no;
  if old is not null and old <> memo then perform public.drop_memo_if_unused(old); end if;
  perform public.write_audit('trade.hold_set', 'trade', p_trade::text, jsonb_build_object('held_by', who, 'memo', memo));
end $$;

-- The buyer kept the piece: it is sold on the memo it is out on. The "out" marker goes away by itself.
create function public.finalize_hold(p_kind text, p_id uuid, p_price numeric, p_date date default null) returns void
language plpgsql security definer set search_path = '' as $$
declare h record; mid uuid; d date := coalesce(p_date, current_date);
begin
  if public.current_app_role() is null then raise exception 'You do not have permission to do this.' using errcode = '42501'; end if;
  if p_price is null or p_price <= 0 then raise exception 'Enter the sale price (above zero).'; end if;
  if p_price <> round(p_price, 2) then raise exception 'The sale price can have 2 decimals at most.'; end if;
  if p_kind = 'order' then
    select held_by, memo_no into h from public.order_holds where order_id = p_id for update;
  elsif p_kind = 'trade' then
    select held_by, memo_no into h from public.trade_holds where trade_id = p_id for update;
  else
    raise exception 'Unknown piece type.';
  end if;
  if not found then raise exception 'That piece is not marked as out.' using errcode = 'P0002'; end if;
  if h.memo_no is null then raise exception 'This piece has no memo number. Put it back in stock and mark it out again with a memo.'; end if;
  mid := public.get_or_create_memo(h.memo_no, h.held_by);
  if p_kind = 'order' then
    update public.orders set memo_id = mid, sale_price = p_price, date_sold = d where id = p_id and sale_price is null;
  else
    update public.trades set memo_id = mid, sale_price = p_price, date_sold = d where id = p_id and sale_price is null;
  end if;
  if not found then raise exception 'This piece is already sold.'; end if;
  perform public.write_audit('hold.finalized', p_kind, p_id::text, jsonb_build_object('memo', h.memo_no, 'price', p_price));
end $$;

revoke execute on function public.drop_memo_if_unused(text), public.drop_memo_after_hold(), public.memo_block_delete_with_holds(),
  public.finalize_hold(text, uuid, numeric, date) from public, anon, authenticated;
grant execute on function public.finalize_hold(text, uuid, numeric, date) to authenticated;
