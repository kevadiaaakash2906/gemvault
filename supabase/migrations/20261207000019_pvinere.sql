-- P-Vinere: a second company whose pieces live in the orders table, flagged by company.
-- Memos, payments, holds, returns and invoices therefore work for both. Profit and the cards are kept apart.
alter table public.orders add column company text not null default 'vinere' check (company in ('vinere', 'pvinere'));
alter table public.orders drop constraint orders_sr_no_key;                 -- Sr. No. is now numbered per company
create unique index orders_company_sr_no on public.orders (company, sr_no);

-- New P-Vinere piece (own Sr. No.), or edit of one. Same fields and costs as save_order. Owner and staff only.
create function public.save_p_order(p jsonb, p_cost jsonb default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare oid uuid := nullif(p ->> 'id', '')::uuid; typed text := nullif(btrim(p ->> 'sr_no'), ''); n integer;
begin
  if not public.is_staff_or_owner() then raise exception 'You do not have permission to edit orders.' using errcode = '42501'; end if;
  if oid is not null then
    if not exists (select 1 from public.orders where id = oid and company = 'pvinere') then raise exception 'That is not a P-Vinere piece.'; end if;
    return public.save_order(p, p_cost);
  end if;
  if typed is not null and typed !~ '^[1-9][0-9]{0,5}$' then raise exception 'Sr. No.: a whole number, for example 12.'; end if;
  perform pg_advisory_xact_lock(hashtext('pvinere-sr-no'));
  oid := public.save_order(p - 'sr_no', p_cost);
  if typed is not null then
    n := typed::integer;
    if exists (select 1 from public.orders where company = 'pvinere' and sr_no = n) then
      raise exception 'Sr. No. % is already used by %. The next free number is %.', n,
        (select style_no from public.orders where company = 'pvinere' and sr_no = n),
        (select coalesce(max(sr_no), 0) + 1 from public.orders where company = 'pvinere');
    end if;
  else
    select coalesce(max(sr_no), 0) + 1 into n from public.orders where company = 'pvinere';
  end if;
  update public.orders set company = 'pvinere', sr_no = n where id = oid;
  return oid;
end $$;

-- Stock at cost re-priced at today's rates, for one company (same arithmetic as refresh_unsold_costs, nothing is written).
create function public.live_stock_value_company(p_company text) returns numeric
language plpgsql stable security definer set search_path = '' as $$
declare gr numeric; ur numeric; v numeric;
begin
  if public.current_app_role() is null then return 0; end if;
  select gold_rate, usd_rate into gr, ur from public.business_settings;
  select coalesce(sum(case when o.net_wt is not null and o.multiplier is not null then
      round(round(round(o.net_wt * o.multiplier * gr) + c.diam_amount
        + case when c.labor_amount = c.l_charges and round(o.net_wt * c.l_charges) <> c.l_charges then c.l_charges else round(o.net_wt * c.l_charges) end) / ur, 2)
    else c.usd_cost end), 0) into v
  from public.orders o join public.order_costs c on c.order_id = o.id
  where o.sale_price is null and o.company = p_company;
  return v;
end $$;

-- Profit per sold piece: Vinere only. (Same columns as before; P-Vinere has its own view below.)
create or replace view public.piece_profit with (security_invoker = true) as
select 'Order'::text as kind, o.id as piece_id, o.sr_no, o.style_no as label,
       b.id as buyer_id, b.name as buyer, m.memo_no, o.date_sold, o.sale_price,
       case when c.order_id is not null and c.usd_cost > 0 then c.usd_cost end as cost,
       (c.order_id is not null and c.usd_cost > 0) as cost_known,
       case when c.order_id is not null and c.usd_cost > 0 then o.sale_price - c.usd_cost end as profit
from public.orders o
join public.memos m on m.id = o.memo_id
join public.buyers b on b.id = m.buyer_id
left join public.order_costs c on c.order_id = o.id
where o.sale_price is not null and o.company = 'vinere' and public.current_app_role() is not null
union all
select 'Trade'::text, t.id, t.sr_no, t.item,
       b.id, b.name, m.memo_no, t.date_sold, t.sale_price,
       case when tc.trade_id is not null and tc.purchase_price > 0 then tc.purchase_price end,
       (tc.trade_id is not null and tc.purchase_price > 0),
       case when tc.trade_id is not null and tc.purchase_price > 0 then t.sale_price - tc.purchase_price end
from public.trades t
join public.memos m on m.id = t.memo_id
join public.buyers b on b.id = m.buyer_id
left join public.trade_costs tc on tc.trade_id = t.id
where t.sale_price is not null and public.current_app_role() is not null;

create view public.pv_piece_profit with (security_invoker = true) as
select 'Order'::text as kind, o.id as piece_id, o.sr_no, o.style_no as label,
       b.id as buyer_id, b.name as buyer, m.memo_no, o.date_sold, o.sale_price,
       case when c.order_id is not null and c.usd_cost > 0 then c.usd_cost end as cost,
       (c.order_id is not null and c.usd_cost > 0) as cost_known,
       case when c.order_id is not null and c.usd_cost > 0 then o.sale_price - c.usd_cost end as profit
from public.orders o
join public.memos m on m.id = o.memo_id
join public.buyers b on b.id = m.buyer_id
left join public.order_costs c on c.order_id = o.id
where o.sale_price is not null and o.company = 'pvinere' and public.current_app_role() is not null;

-- The summary cards of the Orders tab and the P-Vinere tab, one row per company.
-- Money on a memo shared with other pieces is split by sale value (like the Trading cards do).
create view public.company_orders_kpi with (security_invoker = true) as
select co.company,
       coalesce(s.revenue, 0) as revenue, coalesce(s.sold_items, 0) as sold_items,
       coalesce(k.cost, 0) as cost, coalesce(k.profit, 0) as profit,
       coalesce(st.stock_items, 0) as stock_items, coalesce(st.stock_value, 0) as stock_value,
       coalesce(m.collected, 0) as collected, coalesce(m.outstanding, 0) as outstanding
from (values ('vinere'::text), ('pvinere'::text)) co(company)
left join (select company, sum(sale_price) as revenue, count(*) as sold_items from public.orders where sale_price is not null group by company) s on s.company = co.company
left join (select o.company, sum(c.usd_cost) as cost, sum(o.sale_price - c.usd_cost) as profit
           from public.orders o join public.order_costs c on c.order_id = o.id
           where o.sale_price is not null and c.usd_cost > 0 group by o.company) k on k.company = co.company
left join (select o.company, count(*) as stock_items, coalesce(sum(c.usd_cost), 0) as stock_value
           from public.orders o left join public.order_costs c on c.order_id = o.id
           where o.sale_price is null group by o.company) st on st.company = co.company
left join (select v.company, round(sum(ms.total_paid * v.val / ms.total_bill), 2) as collected, round(sum(ms.balance * v.val / ms.total_bill), 2) as outstanding
           from (select memo_id, company, sum(sale_price) as val from public.orders where sale_price is not null and memo_id is not null group by memo_id, company) v
           join public.memo_summary ms on ms.id = v.memo_id and ms.total_bill > 0
           group by v.company) m on m.company = co.company;

-- The Out list also says which company a piece belongs to.
create or replace view public.held_pieces with (security_invoker = true) as
select 'Order'::text as kind, o.id as piece_id, o.sr_no, o.style_no as label,
       h.held_by, h.memo_no, h.held_since, h.note,
       case when c.order_id is not null and c.usd_cost > 0 then c.usd_cost end as cost,
       o.company
from public.order_holds h
join public.orders o on o.id = h.order_id
left join public.order_costs c on c.order_id = o.id
union all
select 'Trade'::text, t.id, t.sr_no, t.item,
       h.held_by, h.memo_no, h.held_since, h.note,
       case when tc.trade_id is not null and tc.purchase_price > 0 then tc.purchase_price end,
       'vinere'::text
from public.trade_holds h
join public.trades t on t.id = h.trade_id
left join public.trade_costs tc on tc.trade_id = t.id;

revoke all on public.pv_piece_profit, public.company_orders_kpi from anon, authenticated;
grant select on public.pv_piece_profit, public.company_orders_kpi to authenticated;
revoke execute on function public.save_p_order(jsonb, jsonb), public.live_stock_value_company(text) from public, anon, authenticated;
grant execute on function public.save_p_order(jsonb, jsonb), public.live_stock_value_company(text) to authenticated;
