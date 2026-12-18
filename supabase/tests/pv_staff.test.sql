-- P-Vinere staff: sees and changes only P-Vinere pieces. Clean slate inside a transaction that is rolled back.
begin;
select t.admin();
truncate public.order_holds, public.trade_holds, public.returns, public.payments, public.order_costs, public.trade_costs, public.orders, public.trades,
  public.expenses, public.memos, public.buyers, public.buyer_accounts, public.money_transfers;
update public.business_settings set gold_rate = 17000, usd_rate = 94;
update auth.users set encrypted_password = extensions.crypt('owner-pw', extensions.gen_salt('bf')) where id = '00000000-0000-0000-0000-000000000001';
insert into auth.users (id, email) values ('00000000-0000-0000-0000-000000000006', 'pv@x.com');
insert into public.user_roles (user_id, role) values ('00000000-0000-0000-0000-000000000006', 'pv_staff');

do $$
declare
  owner_id uuid := '00000000-0000-0000-0000-000000000001';
  staff_id uuid := '00000000-0000-0000-0000-000000000002';
  seller_id uuid := '00000000-0000-0000-0000-000000000003';
  pv_id uuid := '00000000-0000-0000-0000-000000000006';
  v1 uuid; vb uuid; v2 uuid; v3 uuid; pa uuid; pb uuid; pn uuid; pu uuid; tr1 uuid; tr2 uuid; m1 uuid; mp uuid; alpha uuid; n int;
begin
  perform t.as_user(owner_id);
  v1 := public.save_order('{"style_no":"V1","sold_to":"ALPHA","memo_no":"M1","sale_price":"1000","date_sold":"2026-09-01"}'::jsonb);
  tr1 := public.save_trade('{"item":"T1","sold_to":"ALPHA","memo_no":"M1","sale_price":"500","date_sold":"2026-09-02"}'::jsonb, '{"vendor":"V","purchase_price":"300"}'::jsonb);
  pa := public.save_p_order('{"style_no":"PA","sold_to":"ALPHA","memo_no":"M1","sale_price":"400","date_sold":"2026-09-03"}'::jsonb);
  pb := public.save_p_order('{"style_no":"PB","sold_to":"PBUY","memo_no":"P1","sale_price":"200","date_sold":"2026-09-04"}'::jsonb);
  vb := public.save_order('{"style_no":"VB","sold_to":"BETA","memo_no":"M2","sale_price":"100","date_sold":"2026-09-05"}'::jsonb);
  v2 := public.save_order('{"style_no":"V2"}'::jsonb);
  v3 := public.save_order('{"style_no":"V3"}'::jsonb);
  tr2 := public.save_trade('{"item":"T2"}'::jsonb);
  perform public.save_expense('{"expense_date":"2026-09-06","category":"Travel","description":"E","amount":"10"}'::jsonb);
  select id into m1 from public.memos where memo_no = 'M1';
  select id into mp from public.memos where memo_no = 'P1';
  select id into alpha from public.buyers where name = 'ALPHA';
  perform public.record_payment(m1, 300, '2026-09-10');
  perform public.record_payment(mp, 100, '2026-09-10');
  perform public.set_order_hold(v3, 'ZED', null, null, 'Z9');
  perform public.return_piece('order', vb, 'test', 'owner-pw');
  perform t.as_user(seller_id);
  perform public.send_money(staff_id, 5);
  perform t.admin();
  insert into public.order_costs (order_id, usd_cost) values (v1, 600), (pa, 150), (pb, 100);

  -- ===== What they can read =====
  perform t.as_user(pv_id);
  perform t.ok('sees only the P-Vinere pieces (2 of 6 orders)', (select count(*) from public.orders) = 2 and (select count(*) from public.order_overview) = 2);
  perform t.ok('sees only P-Vinere costs', (select count(*) from public.order_costs) = 2);
  perform t.ok('sees no trades, trade costs, expenses, payments, returns or money',
    (select count(*) from public.trades) = 0 and (select count(*) from public.trade_costs) = 0 and (select count(*) from public.expenses) = 0
    and (select count(*) from public.payments) = 0 and (select count(*) from public.returns) = 0 and (select count(*) from public.money_transfers) = 0);
  perform t.ok('sees the memos that hold P-Vinere pieces, not the others', (select count(*) from public.memos) = 2 and (select count(*) from public.memos where memo_no = 'M2') = 0);
  perform t.ok('sees only the buyers of those memos', (select count(*) from public.buyers) = 2 and (select count(*) from public.buyers where name = 'BETA') = 0);
  perform t.ok('on a shared memo sees only the value of the P-Vinere piece, and no payments',
    (select total_bill = 400 and pieces = 1 and total_paid = 0 from public.memo_summary where memo_no = 'M1'));
  perform t.ok('the Out list shows nothing of the main company', (select count(*) from public.held_pieces) = 0);
  perform t.ok('the main profit report is empty, P-Vinere profit shows 250',
    (select count(*) from public.piece_profit) = 0 and (select profit = 250 from public.pv_piece_profit where piece_id = pa));
  perform t.ok('the main company cards are empty, the P-Vinere cards work',
    (select revenue = 0 from public.company_orders_kpi where company = 'vinere') and (select revenue = 600 from public.company_orders_kpi where company = 'pvinere')
    and public.live_stock_value_company('vinere') = 0);
  perform t.ok('can read the rates', (select count(*) from public.business_settings) = 1);
  update public.business_settings set gold_rate = 1;
  get diagnostics n = row_count;
  perform t.ok('cannot change the rates', n = 0);

  -- ===== What they cannot do =====
  perform t.denied('cannot add main orders', $q$select public.save_order('{"style_no":"X"}'::jsonb)$q$, 'permission');
  perform t.denied('cannot add trades', $q$select public.save_trade('{"item":"X"}'::jsonb)$q$, 'permission');
  perform t.denied('cannot save expenses', $q$select public.save_expense('{"expense_date":"2026-09-06","category":"T","description":"E","amount":"1"}'::jsonb)$q$, '');
  perform t.denied('cannot record payments', format($q$select public.record_payment(%L, 1, '2026-10-02')$q$, m1), 'permission');
  perform t.denied('cannot record a combined payment', format($q$select public.record_buyer_payment(%L, date '2026-10-10', %L::jsonb)$q$, alpha, format('[{"memo_id":"%s","amount":10}]', m1)), 'permission');
  perform t.denied('cannot return pieces', format($q$select public.return_piece('order', %L, 'x', 'pw')$q$, pa), '');
  perform t.denied('cannot delete records', format($q$select public.delete_record('order', %L)$q$, v2), '');
  perform t.denied('cannot change roles', format($q$select public.set_user_role(%L, 'owner')$q$, pv_id), 'only an owner');
  perform t.denied('cannot edit a main piece through P-Vinere', format($q$select public.save_p_order(%L::jsonb)$q$, format('{"id":"%s","style_no":"V2"}', v2)), 'not a P-Vinere');
  perform t.denied('cannot put a main piece out', format($q$select public.set_order_hold(%L, 'ZED', null, null, 'Z2')$q$, v2), 'permission');
  perform t.denied('cannot finalize a main piece', format($q$select public.finalize_hold('order', %L, 10)$q$, v3), 'permission');
  perform t.denied('cannot put a trading item out', format($q$select public.set_trade_hold(%L, 'ZED', null, null, 'Z3')$q$, tr2), 'permission');

  -- ===== What they can do =====
  pn := public.save_p_order('{"style_no":"PN","sold_to":"PBUY","memo_no":"P1","sale_price":"50","date_sold":"2026-10-01"}'::jsonb,
    '{"gold_rate":"17000","diam_amount":"1000","l_charges":"900","flat_labor":false}'::jsonb);
  perform t.ok('can add a P-Vinere piece with its cost, numbered 3', (select company = 'pvinere' and sr_no = 3 from public.orders where id = pn)
    and (select count(*) from public.order_costs where order_id = pn) = 1);
  perform t.ok('the permission switch is off again', coalesce(current_setting('app.pv_ok', true), '') = '');
  perform public.save_p_order(format('{"id":"%s","style_no":"PN2","sold_to":"PBUY","memo_no":"P1","sale_price":"50","date_sold":"2026-10-01"}', pn)::jsonb);
  perform t.ok('can edit a P-Vinere piece', (select style_no = 'PN2' from public.orders where id = pn));
  pu := public.save_p_order('{"style_no":"PU"}'::jsonb);
  perform public.set_order_hold(pu, 'ZED', null, null, 'Z1');
  perform t.ok('can put a P-Vinere piece out', (select count(*) from public.held_pieces) = 1 and (select company = 'pvinere' from public.held_pieces));
  perform public.finalize_hold('order', pu, 70, date '2026-10-02');
  perform t.ok('can finalize it into a sale', (select sale_price = 70 from public.orders where id = pu));

  perform t.admin();
  raise notice 'ALL PV STAFF TESTS PASSED';
end $$;
rollback;
