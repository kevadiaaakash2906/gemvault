-- The Owner / Staff / Seller rules: sellers see the ledger and costs, staff can record expenses and delete records.
--
-- REBUILT: the original file was never committed. This version was rebuilt on 2026-12-17 from the
-- live database, so it holds the objects as they are today rather than as first written.
-- The role helpers can_view_ledger(), can_view_costs() and can_edit_trades() are in 20261027000005_kpi.sql.

-- ---------- 1. Who can read what ----------
drop policy settings_select on public.business_settings;
create policy settings_select on public.business_settings for select to authenticated using (public.is_staff_or_owner());
drop policy settings_update on public.business_settings;
create policy settings_update on public.business_settings for update to authenticated
  using (public.is_staff_or_owner()) with check (public.is_staff_or_owner());

drop policy buyers_select on public.buyers;
create policy buyers_select on public.buyers for select to authenticated using (public.can_view_ledger());
drop policy memos_select on public.memos;
create policy memos_select on public.memos for select to authenticated using (public.can_view_ledger());
drop policy orders_select on public.orders;
create policy orders_select on public.orders for select to authenticated using (public.can_view_ledger());
drop policy payments_select on public.payments;
create policy payments_select on public.payments for select to authenticated using (public.can_view_ledger());
drop policy trades_select on public.trades;
create policy trades_select on public.trades for select to authenticated using (public.can_view_ledger());

drop policy expenses_select on public.expenses;
create policy expenses_select on public.expenses for select to authenticated using (public.can_view_costs());
drop policy order_costs_select on public.order_costs;
create policy order_costs_select on public.order_costs for select to authenticated using (public.can_view_costs());
drop policy trade_costs_select on public.trade_costs;
create policy trade_costs_select on public.trade_costs for select to authenticated using (public.can_view_costs());

-- ---------- 2. Monthly profit counts expenses for everyone who may see costs ----------
create or replace view public.monthly_profit with (security_invoker = true) as
 WITH sales AS (
         SELECT (date_trunc('month'::text, (piece_profit.date_sold)::timestamp without time zone))::date AS month,
            count(*) AS pieces_sold,
            sum(piece_profit.sale_price) AS sales,
            COALESCE(sum(piece_profit.sale_price) FILTER (WHERE piece_profit.cost_known), (0)::numeric) AS costed_sales,
            COALESCE(sum(piece_profit.profit) FILTER (WHERE (piece_profit.kind = 'Order'::text)), (0)::numeric) AS order_profit,
            COALESCE(sum(piece_profit.profit) FILTER (WHERE (piece_profit.kind = 'Trade'::text)), (0)::numeric) AS trade_profit,
            count(*) FILTER (WHERE (NOT piece_profit.cost_known)) AS no_cost_pieces,
            COALESCE(sum(piece_profit.sale_price) FILTER (WHERE (NOT piece_profit.cost_known)), (0)::numeric) AS no_cost_sales
           FROM public.piece_profit
          GROUP BY ((date_trunc('month'::text, (piece_profit.date_sold)::timestamp without time zone))::date)
        ), spend AS (
         SELECT (date_trunc('month'::text, (expenses.expense_date)::timestamp without time zone))::date AS month,
            sum(expenses.amount) AS expenses
           FROM public.expenses
          WHERE public.can_view_costs()
          GROUP BY ((date_trunc('month'::text, (expenses.expense_date)::timestamp without time zone))::date)
        )
 SELECT COALESCE(s.month, e.month) AS month,
    COALESCE(s.pieces_sold, (0)::bigint) AS pieces_sold,
    COALESCE(s.sales, (0)::numeric) AS sales,
    COALESCE(s.costed_sales, (0)::numeric) AS costed_sales,
    COALESCE(s.order_profit, (0)::numeric) AS order_profit,
    COALESCE(s.trade_profit, (0)::numeric) AS trade_profit,
    COALESCE(e.expenses, (0)::numeric) AS expenses,
    ((COALESCE(s.order_profit, (0)::numeric) + COALESCE(s.trade_profit, (0)::numeric)) - COALESCE(e.expenses, (0)::numeric)) AS net_profit,
    COALESCE(s.no_cost_pieces, (0)::bigint) AS no_cost_pieces,
    COALESCE(s.no_cost_sales, (0)::numeric) AS no_cost_sales
   FROM (sales s
     FULL JOIN spend e ON ((e.month = s.month)));

-- ---------- 3. A seller records the sale on an existing order ----------
create or replace function public.save_order_sale(p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  oid uuid := nullif(p ->> 'id', '')::uuid;
  sold_to text := nullif(btrim(p ->> 'sold_to'), '');
  memo_no text := nullif(btrim(p ->> 'memo_no'), '');
  price numeric := nullif(p ->> 'sale_price', '')::numeric;
  mid uuid; old_memo uuid; label text;
begin
  if not public.can_view_ledger() then raise exception 'You do not have permission to record sales.' using errcode = '42501'; end if;
  if oid is null then raise exception 'Choose an order first.'; end if;
  if sold_to is null or memo_no is null or price is null then
    raise exception 'Fill in Sold To, Memo and Sale Price together.';
  end if;
  select memo_id, style_no into old_memo, label from public.orders where id = oid for update;
  if not found then raise exception 'That order does not exist.' using errcode = 'P0002'; end if;
  mid := public.get_or_create_memo(memo_no, sold_to);
  update public.orders set memo_id = mid, sale_price = price,
    date_sold = coalesce(nullif(p ->> 'date_sold', '')::date, current_date)
  where id = oid;
  perform public.assert_memo_not_overpaid(old_memo);
  perform public.assert_memo_not_overpaid(mid);
  perform public.write_audit('order.sale_saved', 'order', oid::text, jsonb_build_object('style_no', label, 'sold_to', sold_to, 'memo_no', memo_no, 'sale_price', price));
  return oid;
end $$;

-- ---------- 4. Staff can record expenses and delete unsold records ----------
create or replace function public.save_expense(p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare eid uuid := nullif(p ->> 'id', '')::uuid;
begin
  if not public.is_staff_or_owner() then raise exception 'You do not have permission to record expenses.' using errcode = '42501'; end if;
  if eid is null then
    insert into public.expenses (expense_date, category, description, amount, seller, notes, created_by)
    values ((p ->> 'expense_date')::date, btrim(p ->> 'category'), btrim(p ->> 'description'), (p ->> 'amount')::numeric,
      nullif(btrim(p ->> 'seller'), ''), nullif(btrim(p ->> 'notes'), ''), (select auth.uid())) returning id into eid;
    perform public.write_audit('expense.created', 'expense', eid::text, jsonb_build_object('amount', p ->> 'amount'));
  else
    update public.expenses set expense_date = (p ->> 'expense_date')::date, category = btrim(p ->> 'category'),
      description = btrim(p ->> 'description'), amount = (p ->> 'amount')::numeric,
      seller = nullif(btrim(p ->> 'seller'), ''), notes = nullif(btrim(p ->> 'notes'), '') where id = eid;
    if not found then raise exception 'That expense does not exist.' using errcode = 'P0002'; end if;
    perform public.write_audit('expense.updated', 'expense', eid::text, jsonb_build_object('amount', p ->> 'amount'));
  end if;
  return eid;
end $$;

create or replace function public.delete_record(p_kind text, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare snap jsonb;
begin
  if not public.is_staff_or_owner() then raise exception 'You do not have permission to delete records.' using errcode = '42501'; end if;
  if p_kind = 'order' then
    select to_jsonb(o) into snap from public.orders o where id = p_id for update;
    if snap is null then raise exception 'That order does not exist.' using errcode = 'P0002'; end if;
    if snap ->> 'sale_price' is not null then raise exception 'A sold order cannot be deleted. Remove the sale first.'; end if;
    delete from public.orders where id = p_id;
  elsif p_kind = 'trade' then
    select to_jsonb(t) into snap from public.trades t where id = p_id for update;
    if snap is null then raise exception 'That trade does not exist.' using errcode = 'P0002'; end if;
    if snap ->> 'sale_price' is not null then raise exception 'A sold trade cannot be deleted. Remove the sale first.'; end if;
    delete from public.trades where id = p_id;
  elsif p_kind = 'expense' then
    select to_jsonb(e) into snap from public.expenses e where id = p_id for update;
    if snap is null then raise exception 'That expense does not exist.' using errcode = 'P0002'; end if;
    delete from public.expenses where id = p_id;
  else
    raise exception 'Unknown record type.';
  end if;
  perform public.write_audit(p_kind || '.deleted', p_kind, p_id::text, snap);
end $$;

revoke execute on function public.save_order_sale(jsonb) from public, anon, authenticated;
grant execute on function public.save_order_sale(jsonb) to authenticated;
