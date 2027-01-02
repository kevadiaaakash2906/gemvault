-- Faster Overview and Profit: P-Vinere and ADORNET sales are added up here, so the website reads a few totals instead of every sold piece.
-- Run BEFORE putting the new website files online. Changes none of your data. All amounts are in US dollars (USD).

-- One row per company and month sold. month is null for sales with no sale date.
create view public.company_monthly_profit with (security_invoker = true) as
select company, date_trunc('month', date_sold::timestamp)::date as month,
       count(*) as pieces_sold,
       sum(sale_price) as sales,
       coalesce(sum(sale_price) filter (where cost_known), 0) as costed_sales,
       coalesce(sum(profit), 0) as profit,
       count(*) filter (where not cost_known) as no_cost_pieces,
       coalesce(sum(sale_price) filter (where not cost_known), 0) as no_cost_sales
from public.company_piece_profit
group by 1, 2;

-- One row per company and buyer.
create view public.company_buyer_profit with (security_invoker = true) as
select company, buyer_id, buyer,
       count(*) as pieces_sold,
       sum(sale_price) as sales,
       coalesce(sum(sale_price) filter (where cost_known), 0) as costed_sales,
       coalesce(sum(profit), 0) as profit,
       count(*) filter (where not cost_known) as no_cost_pieces
from public.company_piece_profit
group by 1, 2, 3;

revoke all on public.company_monthly_profit, public.company_buyer_profit from anon, authenticated;
grant select on public.company_monthly_profit, public.company_buyer_profit to authenticated;

-- Lookups by buyer, and by style number the way styles.style_key is written.
create index memos_buyer_idx on public.memos (buyer_id);
create index returns_buyer_idx on public.returns (buyer_id);
create index orders_style_key_idx on public.orders (upper(btrim(style_no)));

-- The only function without a fixed search_path (Supabase security advisor).
alter function public.guard_unsell() set search_path = '';
