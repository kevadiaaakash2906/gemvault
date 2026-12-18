-- P-Vinere pieces: own numbering, mixed memos, separate profit and cards. Clean slate inside a transaction that is rolled back.
begin;
select t.admin();
truncate public.order_holds, public.trade_holds, public.returns, public.payments, public.order_costs, public.trade_costs, public.orders, public.trades,
  public.expenses, public.memos, public.buyers, public.buyer_accounts;
update public.business_settings set gold_rate = 17000, usd_rate = 94;

do $$
declare
  owner_id uuid := '00000000-0000-0000-0000-000000000001';
  seller_id uuid := '00000000-0000-0000-0000-000000000003';
  o1 uuid; o2 uuid; p1 uuid; p2 uuid; p3 uuid; p4 uuid; t1 uuid; mid uuid;
begin
  perform t.as_user(owner_id);
  o1 := public.save_order('{"style_no":"V1","sold_to":"ALPHA","memo_no":"M1","sale_price":"1000","date_sold":"2026-09-01"}'::jsonb);
  p1 := public.save_p_order('{"style_no":"P1","sold_to":"ALPHA","memo_no":"M1","sale_price":"500","date_sold":"2026-09-02"}'::jsonb);
  t1 := public.save_trade('{"item":"T1","sold_to":"ALPHA","memo_no":"M1","sale_price":"500","date_sold":"2026-09-03"}'::jsonb, '{"vendor":"V","purchase_price":"300"}'::jsonb);
  perform t.ok('company flags are right', (select company from public.orders where id = o1) = 'vinere' and (select company from public.orders where id = p1) = 'pvinere');
  perform t.ok('each company is numbered from 1', (select sr_no from public.orders where id = o1) = 1 and (select sr_no from public.orders where id = p1) = 1);
  p2 := public.save_p_order('{"style_no":"P2","net_wt":"5.996","multiplier":"0.595"}'::jsonb, '{"gold_rate":"17000","diam_amount":"33475","l_charges":"900","flat_labor":false}'::jsonb);
  perform t.ok('the next P-Vinere number is 2', (select sr_no from public.orders where id = p2) = 2);
  o2 := public.save_order('{"style_no":"V2"}'::jsonb);
  p3 := public.save_p_order('{"style_no":"P3","sr_no":"7"}'::jsonb);
  p4 := public.save_p_order('{"style_no":"P4"}'::jsonb);
  perform t.ok('a typed free number is used (7) and the next is 8', (select sr_no from public.orders where id = p3) = 7 and (select sr_no from public.orders where id = p4) = 8);
  perform t.denied('a used P-Vinere number is refused', $q$select public.save_p_order('{"style_no":"X","sr_no":"7"}'::jsonb)$q$, 'already used');
  perform t.denied('a bad number is refused', $q$select public.save_p_order('{"style_no":"X","sr_no":"abc"}'::jsonb)$q$, 'whole number');
  perform t.ok('refused attempts created nothing', (select count(*) from public.orders where company = 'pvinere') = 4);
  perform public.save_p_order(format('{"id":"%s","style_no":"P3-EDIT","sr_no":"99"}', p3)::jsonb);
  perform t.ok('editing keeps the number', (select sr_no = 7 and style_no = 'P3-EDIT' from public.orders where id = p3));
  perform t.denied('a Vinere piece cannot be edited here', format($q$select public.save_p_order(%L::jsonb)$q$, format('{"id":"%s","style_no":"V1"}', o1)), 'not a P-Vinere');

  perform t.admin();
  insert into public.order_costs (order_id, usd_cost) values (o1, 600), (p1, 200);
  perform t.as_user(owner_id);
  select id into mid from public.memos where memo_no = 'M1';
  perform public.record_payment(mid, 1000, '2026-09-10');
  perform t.ok('one memo holds Vinere, P-Vinere and Trading pieces (bill 2000, 3 pieces)', (select total_bill = 2000 and pieces = 3 from public.memo_summary where id = mid));

  perform t.ok('Vinere cards: revenue 1000, cost 600, profit 400, collected 500, owed 500, 1 in stock',
    (select revenue = 1000 and sold_items = 1 and cost = 600 and profit = 400 and collected = 500 and outstanding = 500 and stock_items = 1 and stock_value = 0
       from public.company_orders_kpi where company = 'vinere'));
  perform t.ok('P-Vinere cards: revenue 500, cost 200, profit 300, collected 250, owed 250, 3 in stock worth 1058.73',
    (select revenue = 500 and sold_items = 1 and cost = 200 and profit = 300 and collected = 250 and outstanding = 250 and stock_items = 3 and stock_value = 1058.73
       from public.company_orders_kpi where company = 'pvinere'));
  perform t.ok('the memo money adds up across the three (250 goes to Trading)',
    (select collected from public.company_orders_kpi where company = 'vinere') + (select collected from public.company_orders_kpi where company = 'pvinere') + 250 = 1000);

  perform t.ok('the Vinere profit report leaves P-Vinere out', (select count(*) from public.piece_profit where kind = 'Order') = 1 and (select count(*) from public.piece_profit where label = 'P1') = 0);
  perform t.ok('monthly profit: order profit 400 (not 700), trade profit 200', (select sum(order_profit) = 400 and sum(trade_profit) = 200 from public.monthly_profit));
  perform t.ok('P-Vinere has its own profit (300)', (select profit = 300 and cost_known from public.pv_piece_profit where label = 'P1'));

  perform t.admin();
  update public.business_settings set gold_rate = 18000;
  perform t.as_user(owner_id);
  perform t.ok('stock re-priced at today''s rate, per company', public.live_stock_value_company('pvinere') = 1096.68 and public.live_stock_value_company('vinere') = 0);

  perform t.as_user(seller_id);
  perform t.denied('a seller cannot add P-Vinere pieces', $q$select public.save_p_order('{"style_no":"S"}'::jsonb)$q$, 'permission');
  perform public.set_order_hold(p3, 'ZED', null, null, 'Z1');
  perform t.ok('a seller can put a P-Vinere piece out, and the Out list shows its company', (select company = 'pvinere' and memo_no = 'Z1' from public.held_pieces where piece_id = p3));
  perform t.ok('a seller sees the P-Vinere cards', (select revenue = 500 from public.company_orders_kpi where company = 'pvinere'));
  perform t.as_anon();
  perform t.denied('anonymous cannot read the cards', $q$select * from public.company_orders_kpi$q$, 'permission denied');
  perform t.denied('anonymous cannot read P-Vinere profit', $q$select * from public.pv_piece_profit$q$, 'permission denied');
  perform t.admin();
  raise notice 'ALL PVINERE TESTS PASSED';
end $$;
rollback;
