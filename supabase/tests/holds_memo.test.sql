-- Memo numbers on pieces out with a customer, Trading holds, and the Out list. Clean slate inside a transaction that is rolled back.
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
  a uuid; b uuid; c uuid; d uuid; e uuid; sold1 uuid; tr uuid; tr2 uuid; sold_tr uuid; k1 uuid;
begin
  perform t.as_user(owner_id);
  a := public.save_order('{"style_no":"HA"}'::jsonb);
  b := public.save_order('{"style_no":"HB"}'::jsonb);
  c := public.save_order('{"style_no":"HC"}'::jsonb);
  d := public.save_order('{"style_no":"HD"}'::jsonb);
  sold1 := public.save_order('{"style_no":"HS","sold_to":"OLD","memo_no":"S1","sale_price":"50","date_sold":"2026-09-01"}'::jsonb);
  tr := public.save_trade('{"item":"HT1"}'::jsonb);
  tr2 := public.save_trade('{"item":"HT2"}'::jsonb);
  sold_tr := public.save_trade('{"item":"HTS","sold_to":"OLD","memo_no":"S2","sale_price":"60","date_sold":"2026-09-01"}'::jsonb);

  -- ===== Putting pieces out with a memo number =====
  perform t.as_user(seller_id);
  perform public.set_order_hold(a, 'CALI', null, 'On approval', ' h1 ');
  perform t.ok('a seller can put a piece out with a memo number (stored in capitals)', (select memo_no = 'H1' and held_by = 'CALI' from public.order_holds where order_id = a));
  perform public.set_order_hold(b, '  cali ', null, null, 'H1');
  perform t.ok('the same customer can have more pieces on the same memo number (any letter case)', (select count(*) from public.order_holds where memo_no = 'H1') = 2);
  perform t.denied('another customer cannot use that memo number', format($q$select public.set_order_hold(%L, 'ZED', null, null, 'H1')$q$, c), 'already belongs to');
  perform t.denied('a bad memo number is refused', format($q$select public.set_order_hold(%L, 'ZED', null, null, 'bad memo!')$q$, c), 'letters, numbers');
  perform t.ok('a hold needs no memo number', (public.set_order_hold(c, 'ZED') is null) and (select memo_no is null from public.order_holds where order_id = c));
  perform public.clear_order_hold(c);

  -- ===== Trading =====
  perform public.set_trade_hold(tr, 'CALI', null, 'trade note', 'H1');
  perform t.ok('a seller can put a trading item out with the same customer and memo', (select memo_no = 'H1' and note = 'trade note' from public.trade_holds where trade_id = tr));
  perform t.denied('another customer cannot take that memo number for a trade', format($q$select public.set_trade_hold(%L, 'ZED', null, null, 'H1')$q$, tr2), 'already belongs to');
  perform t.denied('a sold order cannot be put out', format($q$select public.set_order_hold(%L, 'X')$q$, sold1), 'already sold');
  perform t.denied('a sold trade cannot be put out', format($q$select public.set_trade_hold(%L, 'X')$q$, sold_tr), 'already sold');
  perform t.denied('an unknown trade is refused', $q$select public.set_trade_hold('00000000-0000-0000-0000-00000000dead', 'X')$q$, 'does not exist');

  -- ===== A sale cannot take a memo number that is out with someone else =====
  perform t.as_user(owner_id);
  perform t.denied('a sale to another buyer cannot use a memo number that pieces are out on',
    $q$select public.save_order('{"style_no":"HX","sold_to":"ZED","memo_no":"H1","sale_price":"10"}'::jsonb)$q$, 'pieces out with');
  perform t.ok('the refused sale created no memo', (select count(*) from public.memos where memo_no = 'H1') = 0);
  perform public.save_order(format('{"id":"%s","style_no":"HA","sold_to":"CALI","memo_no":"H1","sale_price":"500","date_sold":"2026-10-01"}', a)::jsonb);
  perform t.ok('the same customer can buy a piece on that memo, and its marker goes away by itself', (select count(*) from public.order_holds where order_id = a) = 0
    and (select count(*) from public.order_holds where order_id = b) = 1
    and (select buyer from public.memo_summary where memo_no = 'H1') = 'CALI');
  perform t.as_user(seller_id);
  perform t.denied('once the memo exists, another customer cannot put a piece out on it', format($q$select public.set_order_hold(%L, 'ZED', null, null, 'H1')$q$, c), 'already belongs to CALI');

  -- ===== The number is free again =====
  perform public.set_order_hold(c, 'ZED', null, null, 'Z1');
  perform public.clear_order_hold(c);
  perform public.set_order_hold(c, 'AMY', null, null, 'Z1');
  perform t.ok('a memo number is free again once its pieces are brought back', (select held_by = 'AMY' from public.order_holds where order_id = c));
  perform public.clear_order_hold(c);

  perform t.as_user(owner_id);
  e := public.save_order('{"style_no":"HE","sold_to":"ALPHA","memo_no":"K1","sale_price":"100","date_sold":"2026-09-01"}'::jsonb);
  perform t.as_user(seller_id);
  perform t.denied('while a memo exists, its number belongs to its buyer', format($q$select public.set_order_hold(%L, 'BETA', null, null, 'K1')$q$, d), 'already belongs to ALPHA');
  perform t.as_user(owner_id);
  perform public.return_piece('order', e, 'test', 'owner-pw');
  select id into k1 from public.memos where memo_no = 'K1';
  perform public.delete_memo(k1, 'owner-pw');
  perform t.as_user(seller_id);
  perform public.set_order_hold(d, 'BETA', null, null, 'K1');
  perform t.ok('after the memo is deleted its number can be used again', (select held_by = 'BETA' and memo_no = 'K1' from public.order_holds where order_id = d));

  -- ===== Trading hold clears when sold =====
  perform public.set_trade_hold(tr2, 'ZED', null, null, 'T9');
  perform t.as_user(owner_id);
  perform public.save_trade(format('{"id":"%s","item":"HT2","sold_to":"ZED","memo_no":"T9","sale_price":"20","date_sold":"2026-10-02"}', tr2)::jsonb);
  perform t.ok('a sold trading item is no longer out', (select count(*) from public.trade_holds where trade_id = tr2) = 0);

  -- ===== The Out list and cost tied up =====
  perform t.admin();
  insert into public.order_costs (order_id, usd_cost) values (b, 120);
  insert into public.trade_costs (trade_id, vendor, purchase_price) values (tr, 'V', 80);
  perform t.as_user(owner_id);
  perform t.ok('held_pieces lists 3 pieces: 2 orders and 1 trade', (select count(*) from public.held_pieces) = 3 and (select count(*) from public.held_pieces where kind = 'Trade') = 1);
  perform t.ok('cost tied up is 200, and one piece has no cost on file', (select sum(cost) from public.held_pieces) = 200 and (select count(*) from public.held_pieces where cost is null) = 1);
  perform t.as_user(seller_id);
  perform t.ok('a seller sees the same list', (select count(*) from public.held_pieces) = 3);
  perform t.as_user(nobody);
  perform t.ok('someone with no role sees nothing', (select count(*) from public.held_pieces) = 0);

  -- ===== Deleting and clearing =====
  perform t.as_user(owner_id);
  perform public.delete_record('trade', tr);
  perform t.ok('deleting an unsold trade removes its hold', (select count(*) from public.trade_holds where trade_id = tr) = 0);
  perform t.as_user(seller_id);
  perform t.denied('bringing back a trade that is not out is refused', format($q$select public.clear_trade_hold(%L)$q$, tr2), 'not marked');

  -- ===== No role, anonymous =====
  perform t.as_user(nobody);
  perform t.denied('someone with no role cannot put a trade out', format($q$select public.set_trade_hold(%L, 'X')$q$, tr2), 'permission');
  perform t.denied('someone with no role cannot put an order out', format($q$select public.set_order_hold(%L, 'X', null, null, 'Q1')$q$, c), 'permission');
  perform t.as_anon();
  perform t.denied('anonymous cannot put a trade out', format($q$select public.set_trade_hold(%L, 'X')$q$, tr2), 'permission denied');
  perform t.denied('anonymous cannot read the Out list', $q$select * from public.held_pieces$q$, 'permission denied');

  perform t.admin();
  perform t.ok('trade holds are in the audit log', (select count(*) from public.audit_logs where action = 'trade.hold_set') >= 2);
  raise notice 'ALL HOLD MEMO TESTS PASSED';
end $$;
rollback;
