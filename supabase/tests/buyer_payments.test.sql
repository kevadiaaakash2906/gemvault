-- One payment spread over several memos of a buyer. Clean slate inside a transaction that is rolled back.
begin;
select t.admin();
truncate public.order_holds, public.trade_holds, public.returns, public.payments, public.order_costs, public.trade_costs, public.orders, public.trades,
  public.expenses, public.memos, public.buyers, public.buyer_accounts;

do $$
declare
  owner_id uuid := '00000000-0000-0000-0000-000000000001';
  staff_id uuid := '00000000-0000-0000-0000-000000000002';
  seller_id uuid := '00000000-0000-0000-0000-000000000003';
  alpha uuid; beta uuid; m1 uuid; m2 uuid; m3 uuid; mb uuid; n int;
begin
  perform t.as_user(owner_id);
  perform public.save_order('{"style_no":"P1","sold_to":"ALPHA","memo_no":"M1","sale_price":"1000","date_sold":"2026-09-01"}'::jsonb);
  perform public.save_order('{"style_no":"P2","sold_to":"ALPHA","memo_no":"M2","sale_price":"500","date_sold":"2026-09-02"}'::jsonb);
  perform public.save_order('{"style_no":"P3","sold_to":"ALPHA","memo_no":"M3","sale_price":"300","date_sold":"2026-09-03"}'::jsonb);
  perform public.save_order('{"style_no":"P4","sold_to":"BETA","memo_no":"B1","sale_price":"200","date_sold":"2026-09-04"}'::jsonb);
  select id into alpha from public.buyers where name = 'ALPHA';
  select id into beta from public.buyers where name = 'BETA';
  select id into m1 from public.memos where memo_no = 'M1';
  select id into m2 from public.memos where memo_no = 'M2';
  select id into m3 from public.memos where memo_no = 'M3';
  select id into mb from public.memos where memo_no = 'B1';
  perform public.record_payment(m3, 300, '2026-09-05');   -- M3 paid in full
  perform public.record_payment(m2, 200, '2026-09-05');   -- M2 part paid

  -- ===== One payment over two memos =====
  perform t.as_user(staff_id);
  n := public.record_buyer_payment(alpha, date '2026-10-10', format('[{"memo_id":"%s","amount":600},{"memo_id":"%s","amount":300}]', m1, m2)::jsonb, 'bk1');
  perform t.ok('two payments were recorded', n = 2);
  perform t.ok('M1 is now part paid (600 of 1000)', (select total_paid = 600 and balance = 400 and payment_status = 'Partial' from public.memo_summary where id = m1));
  perform t.ok('M2 is now fully paid', (select total_paid = 500 and payment_status = 'Paid' from public.memo_summary where id = m2));
  perform t.ok('M3 was not touched', (select total_paid = 300 and payment_status = 'Paid' from public.memo_summary where id = m3));
  n := public.record_buyer_payment(alpha, date '2026-10-10', format('[{"memo_id":"%s","amount":600},{"memo_id":"%s","amount":300}]', m1, m2)::jsonb, 'bk1');
  perform t.ok('the same payment sent twice counts once', n = 0 and (select count(*) from public.payments) = 4);

  -- ===== Refusals =====
  perform t.denied('cannot pay more than a memo balance', format($q$select public.record_buyer_payment(%L, date '2026-10-10', %L::jsonb)$q$, alpha, format('[{"memo_id":"%s","amount":1}]', m2)), 'more than the balance');
  perform t.denied('a memo of another buyer is refused', format($q$select public.record_buyer_payment(%L, date '2026-10-10', %L::jsonb)$q$, alpha, format('[{"memo_id":"%s","amount":10}]', mb)), 'does not belong');
  perform t.denied('a memo listed twice is refused', format($q$select public.record_buyer_payment(%L, date '2026-10-10', %L::jsonb)$q$, alpha, format('[{"memo_id":"%s","amount":10},{"memo_id":"%s","amount":10}]', m1, m1)), 'twice');
  perform t.denied('an empty list is refused', format($q$select public.record_buyer_payment(%L, date '2026-10-10', '[]'::jsonb)$q$, alpha), 'at least one');
  perform t.denied('a zero amount is refused', format($q$select public.record_buyer_payment(%L, date '2026-10-10', %L::jsonb)$q$, alpha, format('[{"memo_id":"%s","amount":0}]', m1)), 'above zero');
  perform t.denied('three decimals are refused', format($q$select public.record_buyer_payment(%L, date '2026-10-10', %L::jsonb)$q$, alpha, format('[{"memo_id":"%s","amount":10.555}]', m1)), '2 decimals');
  perform t.denied('an unknown buyer is refused', format($q$select public.record_buyer_payment('00000000-0000-0000-0000-00000000dead', date '2026-10-10', %L::jsonb)$q$, format('[{"memo_id":"%s","amount":10}]', m1)), 'does not exist');
  perform t.denied('all or nothing: one bad memo stops the whole payment', format($q$select public.record_buyer_payment(%L, date '2026-10-10', %L::jsonb)$q$, alpha, format('[{"memo_id":"%s","amount":100},{"memo_id":"%s","amount":50}]', m1, m2)), 'more than the balance');
  perform t.ok('the refused payment changed nothing', (select total_paid = 600 from public.memo_summary where id = m1) and (select count(*) from public.payments) = 4);

  -- ===== Owner can do it, seller and anonymous cannot =====
  perform t.as_user(owner_id);
  n := public.record_buyer_payment(alpha, date '2026-10-11', format('[{"memo_id":"%s","amount":400}]', m1)::jsonb);
  perform t.ok('the owner can record one too, and M1 is paid', n = 1 and (select payment_status = 'Paid' from public.memo_summary where id = m1));
  perform t.as_user(seller_id);
  perform t.denied('a seller cannot record payments', format($q$select public.record_buyer_payment(%L, date '2026-10-10', %L::jsonb)$q$, beta, format('[{"memo_id":"%s","amount":10}]', mb)), 'permission');
  perform t.as_anon();
  perform t.denied('anonymous cannot record payments', format($q$select public.record_buyer_payment(%L, date '2026-10-10', %L::jsonb)$q$, beta, format('[{"memo_id":"%s","amount":10}]', mb)), 'permission denied');

  perform t.admin();
  perform t.ok('each combined payment is in the audit log', (select count(*) from public.audit_logs where action = 'payment.bulk_recorded') = 2);
  raise notice 'ALL BUYER PAYMENT TESTS PASSED';
end $$;
rollback;
