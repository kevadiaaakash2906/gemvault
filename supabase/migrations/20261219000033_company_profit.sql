-- The Profit tab also shows the sold pieces of P-Vinere and ADORNET Jewels.
-- piece_profit, monthly_profit and buyer_profit stay Vinere + Trading only (the Orders cards and home page use them);
-- this view holds the other two companies, and the Profit page adds them in beside Vinere, company by company.
create view public.company_piece_profit with (security_invoker = true) as
select o.company, 'Order'::text as kind, o.id as piece_id, o.sr_no, o.style_no as label,
       b.id as buyer_id, b.name as buyer, m.memo_no, o.date_sold, o.sale_price,
       case when c.order_id is not null and c.usd_cost > 0 then c.usd_cost end as cost,
       (c.order_id is not null and c.usd_cost > 0) as cost_known,
       case when c.order_id is not null and c.usd_cost > 0 then o.sale_price - c.usd_cost end as profit
from public.orders o
join public.memos m on m.id = o.memo_id
join public.buyers b on b.id = m.buyer_id
left join public.order_costs c on c.order_id = o.id
where o.sale_price is not null and o.company in ('pvinere', 'adornet') and public.current_app_role() is not null;

revoke all on public.company_piece_profit from anon, authenticated;
grant select on public.company_piece_profit to authenticated;
