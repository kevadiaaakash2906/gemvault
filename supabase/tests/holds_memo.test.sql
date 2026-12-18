-- Pieces out with a customer sit on a real memo, can be finalized into a sale, and can be returned later.
begin;
select t.admin();
truncate public.order_holds, public.trade_holds, public.returns, public.payments, public.order_costs, public.trade_costs, public.orders, public.trades,
  public.expenses, public.memos, public.buyers, public.buyer_accounts;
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
  perform t.ok('the Out list carries the memo id', (select memo_id = (select id from public.memo_summary where memo_no = 'H1') from public.held_pieces where piece_id = a));
  perform public.set_order_hold(b, '  cali ', null, null, 'H1');
  perform t.ok('the same customer can put more pieces on it, under the buyer''s own spelling',
    (select count(*) from public.order_holds where memo_no = 'H1' and held_by = 'CALI') = 2 and (select count(*) from public.memos where memo_no = 'H1') = 1);
  perform t.denied('another customer cannot use that memo number', format($q$select public.set_order_hold(%L, 'ZED', null, null, 'H1')$q$, c), 'already used for pieces out');
  perform t.denied('a bad memo number is refused', format($q$select public.set_order_hold(%L, 'ZED', null, null, 'bad memo!')$q$, c), 'letters, numbers');
  perform public.set_trade_hold(tr, 'CALI', null, 'trade note', 'H1');
  perform t.ok('a trading item can go out on the same memo', (select memo_no = 'H1' from public.trade_holds where trade_id = tr));
  perform t.denied('another customer cannot take it for a trade', format($q$select public.set_trade_hold(%L, 'ZED', null, null, 'H1')$q$, tr2), 'already used for pieces out');
  perform t.denied('a sold order cannot be put out', format($q$select public.set_order_hold(%L, 'X', null, null, 'Q1')$q$, sold1), 'already sold');
  perform t.denied('a sold trade cannot be put out', format($q$select public.set_trade_hold(%L, 'X', null, null, 'Q1')$q$, sold_tr), 'already sold');
  perform t.as_user(owner_id);
  perform t.denied('a sale to another buyer cannot use that memo number',
    $q$select public.save_order('{"style_no":"HX","sold_to":"ZED","memo_no":"H1","sale_price":"10"}'::jsonb)$q$, 'already used for pieces out');

  -- ===== The buyer keeps a piece: it is sold on the memo =====
  perform t.as_user(seller_id);
  perform t.denied('the sale price must be above zero', format($q$select public.finalize_hold('order', %L, 0)$q$, a), 'above zero');
  perform t.denied('the sale price has 2 decimals at most', format($q$select public.finalize_hold('order', %L, 10.555)$q$, a), '2 decimals');
  perform t.denied('only orders and trades', format($q$select public.finalize_hold('ring', %L, 10)$q$, a), 'Unknown');
  perform public.finalize_hold('order', a, 500, date '2026-10-01');
  perform t.ok('the order is sold on memo H1 to CALI', (select sale_price = 500 and memo_id is not null and date_sold = date '2026-10-01' from public.orders where id = a));
  perform t.ok('its out marker is gone, the other piece is still out', (select count(*) from public.order_holds where order_id = a) = 0 and (select count(*) from public.order_holds where order_id = b) = 1);
  perform t.ok('the memo is now a bill of 500, unpaid, with one piece', (select total_bill = 500 and pieces = 1 and payment_status = 'Unpaid' from public.memo_summary where memo_no = 'H1'));
  perform t.denied('a piece that is not out cannot be finalized', format($q$select public.finalize_hold('order', %L, 10)$q$, a), 'not marked');
  perform public.finalize_hold('trade', tr, 80);
  perform t.ok('the trade is on the same bill (580, two pieces)', (select total_bill = 580 and pieces = 2 from public.memo_summary where memo_no = 'H1'));

  -- ===== A finalized piece can be returned later =====
  perform t.as_user(owner_id);
  perform public.return_piece('order', a, 'Buyer returned it', 'owner-pw');
  perform t.ok('after the return the bill drops to 80 and the piece is unsold', (select total_bill = 80 from public.memo_summary where memo_no = 'H1')
    and (select sale_price is null from public.orders where id = a));

  -- ===== Memos follow their pieces =====
  perform t.as_user(seller_id);
  perform public.set_order_hold(c, 'ZED', null, null, 'Z1');
  select id into mid from public.memos where memo_no = 'Z1';
  perform t.as_user(owner_id);
  perform t.denied('a memo with pieces out cannot be deleted', format($q$select public.delete_memo(%L, 'owner-pw')$q$, mid), 'out with a customer');
  perform t.as_user(seller_id);
  perform public.clear_order_hold(c);
  perform t.ok('bringing the last piece back removes the empty memo', (select count(*) from public.memos where memo_no = 'Z1') = 0);
  perform public.set_order_hold(c, 'AMY', null, null, 'Z1');
  perform t.ok('so that memo number is free for another customer', (select held_by = 'AMY' from public.order_holds where order_id = c));
  perform public.set_order_hold(c, 'AMY', null, null, 'Z2');
  perform t.ok('moving a piece to another memo removes the empty old one', (select count(*) from public.memos where memo_no = 'Z1') = 0 and (select count(*) from public.memos where memo_no = 'Z2') = 1);
  perform public.clear_order_hold(c);
  perform public.set_trade_hold(tr2, 'DEL', null, null, 'D1');
  perform t.as_user(owner_id);
  perform public.delete_record('trade', tr2);
  perform t.ok('deleting an unsold trade removes its hold and its empty memo', (select count(*) from public.trade_holds where trade_id = tr2) = 0
    and (select count(*) from public.memos where memo_no = 'D1') = 0);
  perform t.ok('memo H1 stays, because it still has a sold piece and one out', (select count(*) from public.memos where memo_no = 'H1') = 1);

  -- ===== The Out list =====
  perform t.as_user(seller_id);
  perform t.ok('held_pieces shows the one piece still out', (select count(*) from public.held_pieces) = 1 and (select memo_no = 'H1' from public.held_pieces));

  -- ===== No role, anonymous =====
  perform t.as_user(nobody);
  perform t.denied('no role: cannot put a piece out', format($q$select public.set_order_hold(%L, 'X', null, null, 'Q1')$q$, c), 'permission');
  perform t.denied('no role: cannot finalize', format($q$select public.finalize_hold('order', %L, 10)$q$, b), 'permission');
  perform t.as_anon();
  perform t.denied('anonymous cannot finalize', format($q$select public.finalize_hold('order', %L, 10)$q$, b), 'permission denied');

  perform t.admin();
  perform t.ok('finalized sales are in the audit log', (select count(*) from public.audit_logs where action = 'hold.finalized') = 2);
  raise notice 'ALL HOLD MEMO TESTS PASSED';
end $$;
rollback;
