-- Adds the memo's id to the "out with a customer" list, so the Memo column can link to the memo page.
-- Same view as before, with one extra column at the end. Nothing else changes.
create or replace view public.held_pieces with (security_invoker = true) as
select 'Order'::text as kind, o.id as piece_id, o.sr_no, o.style_no as label,
       h.held_by, h.memo_no, h.held_since, h.note,
       case when c.order_id is not null and c.usd_cost > 0 then c.usd_cost end as cost,
       o.company,
       mm.id as memo_id
from public.order_holds h
join public.orders o on o.id = h.order_id
left join public.order_costs c on c.order_id = o.id
left join public.memos mm on mm.memo_no = h.memo_no
union all
select 'Trade'::text, t.id, t.sr_no, t.item,
       h.held_by, h.memo_no, h.held_since, h.note,
       case when tc.trade_id is not null and tc.purchase_price > 0 then tc.purchase_price end,
       'vinere'::text,
       mm.id
from public.trade_holds h
join public.trades t on t.id = h.trade_id
left join public.trade_costs tc on tc.trade_id = t.id
left join public.memos mm on mm.memo_no = h.memo_no;
