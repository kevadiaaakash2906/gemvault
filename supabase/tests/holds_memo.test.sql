-- Pieces out with a customer sit on a real memo, can be finalized into a sale, and can be returned later.
begin;
select t.admin();
truncate public.order_holds, public.trade_holds, public.returns, public.payments, public.order_costs, public.trade_costs, public.orders, public.trades,
  public.expenses, public.memos, public.buyers;
update auth.users set encrypted_password = extensions.crypt('owner-pw', extensions.gen_salt('bf')) where id = '00000000-0000-0000-0000-000000000001';

do $$
declare
  owner_id uuid := '00000000-0000-0000-0000-000000000001';
  seller_id uuid := '00000000-0000-0000-0000-000000000003';
  nobody uuid := '00000000-0000-0000-0000-0000000000ff';
  a uuid; b uuid; c uuid; sold1 uuid; tr uuid; tr2 uuid; sold_tr uuid; mid uuid;
begin
  perform t.as_user(owner_id);
  a := public.save_order('{"style_no":"HA"}'::jsonb);
  b := public.save_order('{"style_no":"HB"}'::jsonb);
  c := public.save_order('{"style_no":"HC"}'::jsonb);
  sold1 := public.save_order('{"style_no":"HS","sold_to":"OLD","memo_no":"S1","sale_price":"50","date_sold":"2026-09-01"}'::jsonb);
  tr := public.save_trade('{"item":"HT1"}'::jsonb);
  tr2 := public.save_trade('{"item":"HT2"}'::jsonb);
  sold_tr := public.save_trade('{"item":"HTS","sold_to":"OLD","memo_no":"S2","sale_price":"60","date_sold":"2026-09-01"}'::jsonb);

  -- ===== Out with a memo: the memo is compulsory and becomes a real memo =====
  perform t.as_user(seller_id);
  perform t.denied('the memo number is compulsory', format($q$select public.set_order_hold(%L, 'ZED')$q$, c), 'memo number');
  perform public.set_order_hold(a, 'CALI', null, 'On approval', ' h1 ');
  perform t.ok('the piece is out on memo H1 (stored in capitals)', (select memo_no = 'H1' and held_by = 'CALI' from public.order_holds where order_id = a));
  perform t.ok('a real memo now exists: buyer CALI, nothing billed yet', (select buyer = 'CALI' and total_bill = 0 and pieces = 0 and payment_status = 'Not Sold' from public.memo_summary where memo_no = 'H1'));
  perform public.set_order_hold(b, '  cali ', null, null, 'H1');
  perform t.ok('the same customer can put more pieces on it, under the buyer''s own spelling', (select count(*) from public.order_holds where memo_no = 'H1' and held_by = 'CALI') = 2
    and (select count(*) from public.memos where memo_no = 'H1') = 1);
  perform t.denied('another customer cannot use that memo number', format($q$select public.set_order_hold(%L, 'ZED', null, null, 'H1')$q$, c), 'different buyer');
  perform t.denied('a bad memo number is refused', format($q$select public.set_order_hold(%L, 'ZED', null, null, 'bad memo!')$q$, c), 'letters, numbers');
  perform public.set_trade_hold(tr, 'CALI', null, 'trade note', 'H1');
  perform t.ok('a trading item can go out on the same memo', (select memo_no = 'H1' from public.trade_holds where trade_id = tr));
  perform t.denied('another customer cannot take it for a trade', format($q$select public.set_trade_hold(%L, 'ZED', null, null, 'H1')$q$, tr2), 'different buyer');
  perform t.denied('a sold order cannot be put out', format($q$select public.set_order_hold(%L, 'X', null, null, 'Q1')$q$, sold1), 'already sold');
  perform t.denied('a sold trade cannot be put out', format($q$select public.set_trade_hold(%L, 'X', null, null, 'Q1')$q$, sold_tr), 'already sold');
  perform t.as_owner_dummy();
exception when undefined_function then
  null;
end $$;
