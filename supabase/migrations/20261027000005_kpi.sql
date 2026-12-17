-- Summary cards on Orders, Trading, Expenses and the Overview.
--
-- REBUILT: the original file was never committed. This version was rebuilt on 2026-12-17 from the
-- live database, so it holds the objects as they are today rather than as first written.
-- The three role helpers below come from the Owner / Staff / Seller rules (see 20261027000007_roles.sql);
-- they are defined here because the summary cards already use them.

-- ---------- Role helpers ----------
create or replace function public.can_view_ledger() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(public.current_app_role() in ('owner', 'staff', 'seller'), false)
$$;

create or replace function public.can_view_costs() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(public.current_app_role() in ('owner', 'staff', 'seller'), false)
$$;

create or replace function public.can_edit_trades() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(public.current_app_role() in ('owner', 'staff', 'seller'), false)
$$;

revoke execute on function public.can_view_ledger(), public.can_view_costs(), public.can_edit_trades() from public, anon, authenticated;
grant execute on function public.can_view_ledger(), public.can_view_costs(), public.can_edit_trades() to authenticated;

-- ---------- How each memo's payments split between orders and trades ----------
create view public.memo_split with (security_invoker = true) as
 SELECT m.id AS memo_id,
    x.orders_bill,
    x.trades_bill,
        CASE
            WHEN ((x.orders_bill + x.trades_bill) > (0)::numeric) THEN ((ms.total_paid * x.orders_bill) / (x.orders_bill + x.trades_bill))
            ELSE (0)::numeric
        END AS orders_paid,
        CASE
            WHEN ((x.orders_bill + x.trades_bill) > (0)::numeric) THEN ((ms.total_paid * x.trades_bill) / (x.orders_bill + x.trades_bill))
            ELSE (0)::numeric
        END AS trades_paid
   FROM ((public.memos m
     JOIN public.memo_summary ms ON ((ms.id = m.id)))
     CROSS JOIN LATERAL ( SELECT COALESCE(( SELECT sum(o.sale_price) AS sum
                   FROM public.orders o
                  WHERE (o.memo_id = m.id)), (0)::numeric) AS orders_bill,
            COALESCE(( SELECT sum(t.sale_price) AS sum
                   FROM public.trades t
                  WHERE (t.memo_id = m.id)), (0)::numeric) AS trades_bill) x);

-- ---------- Orders ----------
create view public.orders_kpi with (security_invoker = true) as
 SELECT ( SELECT count(*) AS count
           FROM public.orders
          WHERE (orders.sale_price IS NOT NULL)) AS sold_items,
    ( SELECT count(*) AS count
           FROM public.orders
          WHERE (orders.sale_price IS NULL)) AS stock_items,
    ( SELECT COALESCE(sum(orders.sale_price), (0)::numeric) AS "coalesce"
           FROM public.orders) AS revenue,
    ( SELECT COALESCE(sum(memo_split.orders_paid), (0)::numeric) AS "coalesce"
           FROM public.memo_split) AS collected,
    ( SELECT COALESCE(sum((memo_split.orders_bill - memo_split.orders_paid)), (0)::numeric) AS "coalesce"
           FROM public.memo_split) AS outstanding,
    ( SELECT sum(piece_profit.cost) AS sum
           FROM public.piece_profit
          WHERE (piece_profit.kind = 'Order'::text)) AS cost,
    ( SELECT sum(piece_profit.profit) AS sum
           FROM public.piece_profit
          WHERE (piece_profit.kind = 'Order'::text)) AS profit,
    ( SELECT sum(c.usd_cost) AS sum
           FROM (public.orders o
             JOIN public.order_costs c ON ((c.order_id = o.id)))
          WHERE ((o.sale_price IS NULL) AND public.can_view_costs())) AS stock_value;

-- ---------- Trading ----------
create view public.trades_kpi with (security_invoker = true) as
 SELECT ( SELECT count(*) AS count
           FROM public.trades) AS total_trades,
    ( SELECT count(*) AS count
           FROM public.trades
          WHERE (trades.sale_price IS NOT NULL)) AS sold_items,
    ( SELECT COALESCE(sum(trades.sale_price), (0)::numeric) AS "coalesce"
           FROM public.trades) AS sales,
    ( SELECT COALESCE(sum(memo_split.trades_paid), (0)::numeric) AS "coalesce"
           FROM public.memo_split) AS collected,
    ( SELECT COALESCE(sum((memo_split.trades_bill - memo_split.trades_paid)), (0)::numeric) AS "coalesce"
           FROM public.memo_split) AS outstanding,
    ( SELECT sum(trade_costs.purchase_price) AS sum
           FROM public.trade_costs
          WHERE public.can_view_costs()) AS invested,
    ( SELECT sum(piece_profit.profit) AS sum
           FROM public.piece_profit
          WHERE (piece_profit.kind = 'Trade'::text)) AS net_pl;

-- ---------- Expenses ----------
create view public.expenses_kpi with (security_invoker = true) as
 SELECT COALESCE(sum(amount), (0)::numeric) AS total,
    count(*) AS entries,
    ( SELECT expenses_1.category
           FROM public.expenses expenses_1
          GROUP BY expenses_1.category
          ORDER BY (sum(expenses_1.amount)) DESC, expenses_1.category
         LIMIT 1) AS top_category,
    COALESCE(avg(amount), (0)::numeric) AS avg_amount
   FROM public.expenses;

-- ---------- Overview: latest payments ----------
create view public.recent_payments with (security_invoker = true) as
 SELECT p.id,
    p.amount,
    p.paid_on,
    p.created_at,
    m.memo_no,
    b.name AS buyer
   FROM ((public.payments p
     JOIN public.memos m ON ((m.id = p.memo_id)))
     JOIN public.buyers b ON ((b.id = m.buyer_id)))
  WHERE (p.voided_at IS NULL);

revoke all on public.memo_split, public.orders_kpi, public.trades_kpi, public.expenses_kpi, public.recent_payments from anon, authenticated;
grant select on public.memo_split, public.orders_kpi, public.trades_kpi, public.expenses_kpi, public.recent_payments to authenticated;
