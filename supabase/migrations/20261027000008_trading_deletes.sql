-- Sellers can add and edit Trading, and anyone who sees the ledger can delete an empty memo or a return record
-- (each asks for the user's own password).
--
-- REBUILT: the original file was never committed. This version was rebuilt on 2026-12-17 from the
-- live database, so it holds the objects as they are today rather than as first written.

-- ---------- 1. Check the signed-in user's password ----------
create or replace function public.assert_my_password(p_password text) returns void
language plpgsql security definer set search_path = '' as $$
declare ok boolean;
begin
  select (u.encrypted_password = extensions.crypt(coalesce(p_password, ''), u.encrypted_password)) into ok
    from auth.users u where u.id = (select auth.uid());
  if ok is not true then raise exception 'Wrong password. Nothing was changed.'; end if;
end $$;
-- Only used inside other functions, never called from the website directly.
revoke execute on function public.assert_my_password(text) from public, anon, authenticated;

-- ---------- 2. Trading: sellers may add and edit ----------
create or replace function public.save_trade(p jsonb, p_cost jsonb default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  tid uuid := nullif(p ->> 'id', '')::uuid; uid uuid := (select auth.uid());
  sold_to text := nullif(btrim(p ->> 'sold_to'), ''); memo_no text := nullif(btrim(p ->> 'memo_no'), '');
  price numeric := nullif(p ->> 'sale_price', '')::numeric; mid uuid; old_memo uuid;
begin
  if not public.can_edit_trades() then raise exception 'You do not have permission to edit trades.' using errcode = '42501'; end if;
  if p_cost is not null and not public.can_edit_trades() then raise exception 'You do not have permission to set purchase details.' using errcode = '42501'; end if;
  if (sold_to is null) <> (memo_no is null) or (memo_no is null) <> (price is null) then
    raise exception 'To record a sale, fill in Sold To, Memo and Sale Price together.';
  end if;
  if price is not null then mid := public.get_or_create_memo(memo_no, sold_to); end if;
  if tid is null then
    insert into public.trades (trade_date, item, memo_id, sale_price, date_sold, notes, created_by)
    values (nullif(p ->> 'trade_date', '')::date, btrim(p ->> 'item'), mid, price,
      case when price is null then null else coalesce(nullif(p ->> 'date_sold', '')::date, current_date) end,
      nullif(btrim(p ->> 'notes'), ''), uid) returning id into tid;
    perform public.write_audit('trade.created', 'trade', tid::text, jsonb_build_object('item', p ->> 'item'));
  else
    select memo_id into old_memo from public.trades where id = tid for update;
    if not found then raise exception 'That trade does not exist.' using errcode = 'P0002'; end if;
    update public.trades set trade_date = nullif(p ->> 'trade_date', '')::date, item = btrim(p ->> 'item'),
      memo_id = mid, sale_price = price,
      date_sold = case when price is null then null else coalesce(nullif(p ->> 'date_sold', '')::date, current_date) end,
      notes = nullif(btrim(p ->> 'notes'), '') where id = tid;
    perform public.assert_memo_not_overpaid(old_memo);
    perform public.write_audit('trade.updated', 'trade', tid::text, jsonb_build_object('item', p ->> 'item'));
  end if;
  perform public.assert_memo_not_overpaid(mid);
  if p_cost is not null then
    insert into public.trade_costs (trade_id, vendor, purchase_price)
    values (tid, nullif(btrim(p_cost ->> 'vendor'), ''), coalesce(nullif(p_cost ->> 'purchase_price', '')::numeric, 0))
    on conflict (trade_id) do update set vendor = excluded.vendor, purchase_price = excluded.purchase_price;
    perform public.write_audit('trade.cost_set', 'trade', tid::text, '{}'::jsonb);
  end if;
  return tid;
end $$;

-- ---------- 3. Delete an empty memo (with its payments and return records) ----------
create or replace function public.delete_memo(p_memo uuid, p_password text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_no text; v_buyer text; v_pieces int; v_pay jsonb; v_ret jsonb;
begin
  if not public.can_view_ledger() then raise exception 'You do not have permission to delete memos.' using errcode = '42501'; end if;
  perform public.assert_my_password(p_password);
  select m.memo_no, b.name into v_no, v_buyer from public.memos m join public.buyers b on b.id = m.buyer_id where m.id = p_memo for update of m;
  if not found then raise exception 'That memo does not exist.' using errcode = 'P0002'; end if;
  select (select count(*) from public.orders where memo_id = p_memo) + (select count(*) from public.trades where memo_id = p_memo) into v_pieces;
  if v_pieces > 0 then
    raise exception 'This memo still has % piece(s) on it. Return them first (Return this piece), then delete the empty memo.', v_pieces;
  end if;
  select coalesce(jsonb_agg(to_jsonb(p)), '[]'::jsonb) into v_pay from public.payments p where p.memo_id = p_memo;
  select coalesce(jsonb_agg(to_jsonb(r)), '[]'::jsonb) into v_ret from public.returns r where r.memo_id = p_memo;
  delete from public.returns where memo_id = p_memo;
  delete from public.payments where memo_id = p_memo;
  delete from public.memos where id = p_memo;
  perform public.write_audit('memo.deleted', 'memo', p_memo::text, jsonb_build_object('memo_no', v_no, 'buyer', v_buyer, 'payments', v_pay, 'returns', v_ret));
end $$;

-- ---------- 4. Delete a return record ----------
create or replace function public.delete_return(p_return uuid, p_password text) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.returns%rowtype; v_bill numeric; v_paid numeric;
begin
  if not public.can_view_ledger() then raise exception 'You do not have permission to delete returns.' using errcode = '42501'; end if;
  perform public.assert_my_password(p_password);
  select * into r from public.returns where id = p_return for update;
  if not found then raise exception 'That return does not exist.' using errcode = 'P0002'; end if;
  perform 1 from public.memos where id = r.memo_id for update;
  select total_bill, total_paid into v_bill, v_paid from public.memo_summary where id = r.memo_id;
  if v_paid + r.refund > v_bill + 0.004 then
    raise exception 'This return refunded % to the buyer. Deleting its record would leave memo % overpaid. Delete the whole memo once it has no pieces, or keep the record.', r.refund, r.memo_no;
  end if;
  delete from public.returns where id = p_return;
  perform public.write_audit('return.deleted', 'return', p_return::text, to_jsonb(r));
end $$;

revoke execute on function public.delete_memo(uuid, text), public.delete_return(uuid, text) from public, anon, authenticated;
grant execute on function public.delete_memo(uuid, text), public.delete_return(uuid, text) to authenticated;
