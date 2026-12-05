-- GemVault: memo number on pieces out with a customer, and "out with a customer" for Trading too.
-- set_order_hold gets an optional memo argument (the old 4-argument version is replaced).
-- Anyone with a role can mark a piece out or bring it back (sellers included).

-- ---------- 1. Memo number on order holds ----------
alter table public.order_holds
  add column memo_no text check (memo_no is null or memo_no ~ '^[A-Z0-9._-]{1,20}$');
create index order_holds_memo_idx on public.order_holds (memo_no) where memo_no is not null;

-- ---------- 2. Trading holds ----------
-- No foreign key on purpose; a trigger removes the hold when its trade is deleted.
create table public.trade_holds (
  trade_id uuid primary key,
  held_by text not null check (char_length(btrim(held_by)) between 1 and 120),
  held_since date not null default current_date,
  note text check (char_length(note) <= 300),
  memo_no text check (memo_no is null or memo_no ~ '^[A-Z0-9._-]{1,20}$'),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index trade_holds_memo_idx on public.trade_holds (memo_no) where memo_no is not null;
alter table public.trade_holds enable row level security;
revoke all on public.trade_holds from anon, authenticated;
grant select on public.trade_holds to authenticated;
create policy trade_holds_select on public.trade_holds for select to authenticated
  using (exists (select 1 from public.trades t where t.id = trade_id));

create function public.clear_trade_hold_when_sold() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.memo_id is not null then delete from public.trade_holds where trade_id = new.id; end if;
  return null;
end $$;
create trigger trades_clear_hold after insert or update of memo_id on public.trades
  for each row execute function public.clear_trade_hold_when_sold();

create function public.drop_trade_hold_with_trade() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.trade_holds where trade_id = old.id;
  return null;
end $$;
create trigger trades_drop_hold after delete on public.trades
  for each row execute function public.drop_trade_hold_with_trade();

-- ---------- 3. One memo number, one customer ----------
-- Internal: a memo number on a hold must not belong to another customer (in a memo or in another hold).
create function public.assert_hold_memo(p_memo text, p_who text, p_order uuid, p_trade uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare other text;
begin
  if p_memo is null then return; end if;
  perform pg_advisory_xact_lock(hashtext('hold-memo:' || p_memo));
  select b.name into other from public.memos m join public.buyers b on b.id = m.buyer_id
   where m.memo_no = p_memo and lower(btrim(b.name)) <> lower(btrim(p_who)) limit 1;
  if other is null then
    select h.held_by into other from public.order_holds h
     where h.memo_no = p_memo and lower(btrim(h.held_by)) <> lower(btrim(p_who)) and h.order_id is distinct from p_order limit 1;
  end if;
  if other is null then
    select h.held_by into other from public.trade_holds h
     where h.memo_no = p_memo and lower(btrim(h.held_by)) <> lower(btrim(p_who)) and h.trade_id is distinct from p_trade limit 1;
  end if;
  if other is not null then
    raise exception 'Memo % already belongs to %. Use another memo number or the same customer.', p_memo, other;
  end if;
end $$;

-- A sale cannot take a memo number that pieces are out on with a different customer.
create function public.memo_not_held_by_other() returns trigger
language plpgsql security definer set search_path = '' as $$
declare who text; other text;
begin
  perform pg_advisory_xact_lock(hashtext('hold-memo:' || new.memo_no));
  select name into who from public.buyers where id = new.buyer_id;
  select h.held_by into other from (
    select held_by, memo_no from public.order_holds union all select held_by, memo_no from public.trade_holds
  ) h where h.memo_no = new.memo_no and lower(btrim(h.held_by)) <> lower(btrim(who)) limit 1;
  if other is not null then
    raise exception 'Memo % is already used for pieces out with %. Use another memo number or the same customer.', new.memo_no, other;
  end if;
  return new;
end $$;
create trigger memos_not_held_by_other before insert on public.memos
  for each row execute function public.memo_not_held_by_other();

-- ---------- 4. Functions ----------
drop function public.set_order_hold(uuid, text, date, text);

create function public.set_order_hold(p_order uuid, p_held_by text, p_since date default null, p_note text default null, p_memo text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare who text := btrim(p_held_by); sold numeric; memo text := nullif(upper(btrim(p_memo)), '');
begin
  if public.current_app_role() is null then raise exception 'You do not have permission to do this.' using errcode = '42501'; end if;
  if who is null or who = '' then raise exception 'Enter who has the piece.'; end if;
  if memo is not null and memo !~ '^[A-Z0-9._-]{1,20}$' then raise exception 'Memo: letters, numbers and . _ - only (up to 20).'; end if;
  select sale_price into sold from public.orders where id = p_order for update;
  if not found then raise exception 'That order does not exist.' using errcode = 'P0002'; end if;
  if sold is not null then raise exception 'This piece is already sold. Return it first if it came back.'; end if;
  perform public.assert_hold_memo(memo, who, p_order, null);
  insert into public.order_holds (order_id, held_by, held_since, note, memo_no, created_by)
  values (p_order, who, coalesce(p_since, current_date), nullif(btrim(p_note), ''), memo, (select auth.uid()))
  on conflict (order_id) do update set held_by = excluded.held_by, held_since = excluded.held_since, note = excluded.note, memo_no = excluded.memo_no;
  perform public.write_audit('order.hold_set', 'order', p_order::text, jsonb_build_object('held_by', who, 'memo', memo));
end $$;

create function public.set_trade_hold(p_trade uuid, p_held_by text, p_since date default null, p_note text default null, p_memo text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare who text := btrim(p_held_by); sold numeric; memo text := nullif(upper(btrim(p_memo)), '');
begin
  if public.current_app_role() is null then raise exception 'You do not have permission to do this.' using errcode = '42501'; end if;
  if who is null or who = '' then raise exception 'Enter who has the piece.'; end if;
  if memo is not null and memo !~ '^[A-Z0-9._-]{1,20}$' then raise exception 'Memo: letters, numbers and . _ - only (up to 20).'; end if;
  select sale_price into sold from public.trades where id = p_trade for update;
  if not found then raise exception 'That trading item does not exist.' using errcode = 'P0002'; end if;
  if sold is not null then raise exception 'This piece is already sold. Return it first if it came back.'; end if;
  perform public.assert_hold_memo(memo, who, null, p_trade);
  insert into public.trade_holds (trade_id, held_by, held_since, note, memo_no, created_by)
  values (p_trade, who, coalesce(p_since, current_date), nullif(btrim(p_note), ''), memo, (select auth.uid()))
  on conflict (trade_id) do update set held_by = excluded.held_by, held_since = excluded.held_since, note = excluded.note, memo_no = excluded.memo_no;
  perform public.write_audit('trade.hold_set', 'trade', p_trade::text, jsonb_build_object('held_by', who, 'memo', memo));
end $$;

create function public.clear_trade_hold(p_trade uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if public.current_app_role() is null then raise exception 'You do not have permission to do this.' using errcode = '42501'; end if;
  delete from public.trade_holds where trade_id = p_trade;
  if not found then raise exception 'That piece is not marked as out.' using errcode = 'P0002'; end if;
  perform public.write_audit('trade.hold_cleared', 'trade', p_trade::text, '{}'::jsonb);
end $$;

-- ---------- 5. One list of everything that is out (for the Out page, Profit and Memos) ----------
-- Cost is the dollar cost of an order, or the purchase price of a trade. Null when no cost is on file.
create view public.held_pieces with (security_invoker = true) as
select 'Order'::text as kind, o.id as piece_id, o.sr_no, o.style_no as label,
       h.held_by, h.memo_no, h.held_since, h.note,
       case when c.order_id is not null and c.usd_cost > 0 then c.usd_cost end as cost
from public.order_holds h
join public.orders o on o.id = h.order_id
left join public.order_costs c on c.order_id = o.id
union all
select 'Trade'::text, t.id, t.sr_no, t.item,
       h.held_by, h.memo_no, h.held_since, h.note,
       case when tc.trade_id is not null and tc.purchase_price > 0 then tc.purchase_price end
from public.trade_holds h
join public.trades t on t.id = h.trade_id
left join public.trade_costs tc on tc.trade_id = t.id;

-- ---------- 6. Permissions ----------
revoke all on public.held_pieces from anon, authenticated;
grant select on public.held_pieces to authenticated;
revoke execute on function public.assert_hold_memo(text, text, uuid, uuid), public.memo_not_held_by_other(),
  public.clear_trade_hold_when_sold(), public.drop_trade_hold_with_trade(),
  public.set_order_hold(uuid, text, date, text, text), public.set_trade_hold(uuid, text, date, text, text),
  public.clear_trade_hold(uuid) from public, anon, authenticated;
grant execute on function public.set_order_hold(uuid, text, date, text, text), public.set_trade_hold(uuid, text, date, text, text),
  public.clear_trade_hold(uuid) to authenticated;
