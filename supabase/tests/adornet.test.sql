-- ADORNET Jewels pieces. Clean slate inside a transaction that is rolled back.
begin;
select t.admin();
truncate public.order_holds, public.trade_holds, public.returns, public.payments, public.order_costs, public.trade_costs, public.orders, public.trades,
  public.expenses, public.memos, public.buyers, public.buyer_accounts;

do $$
declare
  staff_id uuid := '00000000-0000-0000-0000-000000000002';
  seller_id uuid := '00000000-0000-0000-0000-000000000003';
  a uuid; b uuid; c uuid; v uuid; mid uuid;
begin
  perform t.as_user(staff_id);
  a := public.save_adornet_order('{"style_no":"AD1","jewelry_type":"Ring","diamond_shape":"Round","in_ct":"1.25","purchase_price":"800"}'::jsonb);
  perform t.ok('a new piece belongs to ADORNET, numbered 1, with its carat weight', (select company = 'adornet' and sr_no = 1 and in_ct = 1.25 and jewelry_type = 'Ring' from public.orders where id = a));
  perform t.ok('the purchase price is stored as its cost', (select usd_cost = 800 from public.order_costs where order_id = a));
  b := public.save_adornet_order('{"style_no":"AD2"}'::jsonb);
  c := public.save_adornet_order('{"style_no":"AD3","sr_no":"10"}'::jsonb);
  perform t.ok('numbers: next is 2, a typed free number (10) is used', (select sr_no = 2 from public.orders where id = b) and (select sr_no = 10 from public.orders where id = c));
  perform t.ok('no price typed, no cost row', (select count(*) from public.order_costs where order_id = b) = 0);
  perform t.denied('a used number is refused', $q$select public.save_adornet_order('{"style_no":"X","sr_no":"10"}'::jsonb)$q$, 'already used');
  perform t.denied('a bad purchase price is refused', $q$select public.save_adornet_order('{"style_no":"X","purchase_price":"abc"}'::jsonb)$q$, 'Purchase price');
  perform t.ok('refused attempts created nothing', (select count(*) from public.orders where company = 'adornet') = 3);

  perform public.save_adornet_order(format('{"id":"%s","style_no":"AD1-EDIT","sr_no":"99","in_ct":"2","purchase_price":"900"}', a)::jsonb);
  perform t.ok('editing keeps the number and updates the rest', (select sr_no = 1 and style_no = 'AD1-EDIT' and in_ct = 2 from public.orders where id = a) and (select usd_cost = 900 from public.order_costs where order_id = a));
  perform public.save_adornet_order(format('{"id":"%s","style_no":"AD1-EDIT","purchase_price":""}', a)::jsonb);
  perform t.ok('an empty purchase price clears the cost', (select count(*) from public.order_costs where order_id = a) = 0);
  v := public.save_order('{"style_no":"V1"}'::jsonb);
  perform t.ok('a Vinere order stays Vinere', (select company = 'vinere' from public.orders where id = v));
  perform t.denied('a Vinere piece cannot be edited here', format($q$select public.save_adornet_order(%L::jsonb)$q$, format('{"id":"%s","style_no":"V1"}', v)), 'not an ADORNET');

  perform public.save_adornet_order(format('{"id":"%s","style_no":"AD2","sold_to":"ALPHA","memo_no":"A1","sale_price":"1000","date_sold":"2026-11-01"}', b)::jsonb);
  select id into mid from public.memos where memo_no = 'A1';
  perform public.record_payment(mid, 400, '2026-11-05');
  perform t.ok('a sale goes on a real memo and shows its payment status', (select total_bill = 1000 and total_paid = 400 from public.memo_summary where id = mid)
    and (select payment_status = 'Partial' from public.order_overview where id = b));
  perform t.ok('ADORNET cards: revenue 1000, 1 sold, 2 in stock, collected 400, owed 600',
    (select revenue = 1000 and sold_items = 1 and stock_items = 2 and collected = 400 and outstanding = 600 from public.company_orders_kpi where company = 'adornet'));
  perform t.ok('ADORNET pieces are not in the Vinere profit report', (select count(*) from public.piece_profit where label in ('AD1-EDIT', 'AD2', 'AD3')) = 0);

  perform t.as_user(seller_id);
  perform t.denied('a seller cannot add ADORNET pieces', $q$select public.save_adornet_order('{"style_no":"S"}'::jsonb)$q$, 'permission');
  perform public.set_order_hold(c, 'ZED', null, null, 'Z1');
  perform t.ok('a seller can put a piece out, and the Out list shows its company', (select company = 'adornet' and memo_no = 'Z1' from public.held_pieces where piece_id = c));
  perform t.as_anon();
  perform t.denied('anonymous cannot add', $q$select public.save_adornet_order('{"style_no":"S"}'::jsonb)$q$, 'permission denied');
  perform t.admin();
  raise notice 'ALL ADORNET TESTS PASSED';
end $$;
rollback;
