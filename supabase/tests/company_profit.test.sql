-- The Profit tab's P-Vinere and ADORNET pieces. Clean slate inside a transaction that is rolled back.
begin;
select t.admin();
truncate public.order_holds, public.trade_holds, public.returns, public.payments, public.order_costs, public.trade_costs, public.orders, public.trades,
  public.expenses, public.memos, public.buyers, public.buyer_accounts;

do $$
declare
  owner_id uuid := '00000000-0000-0000-0000-000000000001';
  v uuid; p uuid; a uuid; a2 uuid;
begin
  perform t.as_user(owner_id);
  v := public.save_order('{"style_no":"V1","sold_to":"ALPHA","memo_no":"M1","sale_price":"1000","date_sold":"2026-09-01"}'::jsonb);
  p := public.save_p_order('{"style_no":"P1","sold_to":"ALPHA","memo_no":"M1","sale_price":"500","date_sold":"2026-09-02"}'::jsonb);
  a := public.save_adornet_order('{"style_no":"A1","sold_to":"BETA","memo_no":"M2","sale_price":"900","date_sold":"2026-10-01","purchase_price":"700"}'::jsonb);
  a2 := public.save_adornet_order('{"style_no":"A2"}'::jsonb);
  perform t.admin();
  insert into public.order_costs (order_id, usd_cost) values (v, 600), (p, 200);
  perform t.as_user(owner_id);

  perform t.ok('only sold P-Vinere and ADORNET pieces are listed (2)', (select count(*) from public.company_piece_profit) = 2);
  perform t.ok('P-Vinere profit 300 with its buyer and memo',
    (select company = 'pvinere' and profit = 300 and cost_known and buyer = 'ALPHA' and memo_no = 'M1' from public.company_piece_profit where piece_id = p));
  perform t.ok('ADORNET profit = sale - purchase price (200)', (select company = 'adornet' and profit = 200 from public.company_piece_profit where piece_id = a));
  perform t.ok('Vinere stays in piece_profit only', (select count(*) from public.company_piece_profit where piece_id = v) = 0
    and (select count(*) from public.piece_profit) = 1);
  perform t.as_anon();
  perform t.denied('anonymous cannot read it', $q$select * from public.company_piece_profit$q$, 'permission denied');
  perform t.admin();
  raise notice 'ALL COMPANY PROFIT TESTS PASSED';
end $$;
rollback;
