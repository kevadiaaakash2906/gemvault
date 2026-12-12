-- ADORNET Jewels.in: a third company in the orders table. Memos, payments, holds, returns and invoices work as for the others.
-- Carat Weight is the IN CT column; Purchase Price (US$) is stored as the piece's dollar cost (order_costs.usd_cost).
do $$
declare c text;
begin
  for c in select conname from pg_constraint
           where conrelid = 'public.orders'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%company%' loop
    execute format('alter table public.orders drop constraint %I', c);
  end loop;
end $$;
alter table public.orders add constraint orders_company_check check (company in ('vinere', 'pvinere', 'adornet'));

create function public.save_adornet_order(p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  oid uuid := nullif(p ->> 'id', '')::uuid;
  typed text := nullif(btrim(p ->> 'sr_no'), '');
  price text := nullif(btrim(p ->> 'purchase_price'), '');
  base jsonb := p - 'sr_no' - 'purchase_price';
  n integer;
begin
  if not public.is_staff_or_owner() then raise exception 'You do not have permission to edit orders.' using errcode = '42501'; end if;
  if price is not null and price !~ '^[0-9]{1,12}(\.[0-9]{1,2})?$' then raise exception 'Purchase price: a number like 1200 or 1200.50.'; end if;
  if oid is not null then
    if not exists (select 1 from public.orders where id = oid and company = 'adornet') then raise exception 'That is not an ADORNET piece.'; end if;
    oid := public.save_order(base);
  else
    if typed is not null and typed !~ '^[1-9][0-9]{0,5}$' then raise exception 'Sr. No.: a whole number, for example 12.'; end if;
    perform pg_advisory_xact_lock(hashtext('adornet-sr-no'));
    oid := public.save_order(base);
    if typed is not null then
      n := typed::integer;
      if exists (select 1 from public.orders where company = 'adornet' and sr_no = n) then
        raise exception 'Sr. No. % is already used by %. The next free number is %.', n,
          (select style_no from public.orders where company = 'adornet' and sr_no = n),
          (select coalesce(max(sr_no), 0) + 1 from public.orders where company = 'adornet');
      end if;
    else
      select coalesce(max(sr_no), 0) + 1 into n from public.orders where company = 'adornet';
    end if;
    update public.orders set company = 'adornet', sr_no = n where id = oid;
  end if;
  if price is not null then
    insert into public.order_costs (order_id, usd_cost) values (oid, price::numeric)
    on conflict (order_id) do update set usd_cost = excluded.usd_cost, updated_at = now();
  else
    delete from public.order_costs where order_id = oid;
  end if;
  return oid;
end $$;

-- The summary cards now have a row for each of the three companies.
create or replace view public.company_orders_kpi with (security_invoker = true) as
select co.company,
       coalesce(s.revenue, 0) as revenue, coalesce(s.sold_items, 0) as sold_items,
       coalesce(k.cost, 0) as cost, coalesce(k.profit, 0) as profit,
       coalesce(st.stock_items, 0) as stock_items, coalesce(st.stock_value, 0) as stock_value,
       coalesce(m.collected, 0) as collected, coalesce(m.outstanding, 0) as outstanding
from (values ('vinere'::text), ('pvinere'::text), ('adornet'::text)) co(company)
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

revoke execute on function public.save_adornet_order(jsonb) from public, anon, authenticated;
grant execute on function public.save_adornet_order(jsonb) to authenticated;
