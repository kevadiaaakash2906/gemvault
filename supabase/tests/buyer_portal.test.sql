-- Buyer portal: requests from buyers, a buyer's own account, and extra style photos and videos. Rolled back at the end.
begin;
select t.admin();
truncate public.order_holds, public.trade_holds, public.returns, public.payments, public.order_costs, public.trade_costs, public.orders, public.trades,
  public.expenses, public.memos, public.buyers, public.buyer_accounts, public.buyer_requests, public.style_media, public.share_links;

do $$
declare
  owner_id uuid := '00000000-0000-0000-0000-000000000001';
  staff_id uuid := '00000000-0000-0000-0000-000000000002';
  seller   uuid := '00000000-0000-0000-0000-000000000003';
  buyer    uuid := '00000000-0000-0000-0000-000000000005';   -- signed up, has no role
  other    uuid := '00000000-0000-0000-0000-0000000000b2';   -- a second approved buyer
  sid uuid; mid uuid; rid uuid; rid2 uuid; alpha uuid; beta uuid; memo uuid; held uuid; mediaid uuid; vid uuid;
  tok text; acct jsonb; paths text[];
begin
  insert into auth.users (id, email) values (other, 'other@x.com');

  perform t.as_user(staff_id);
  perform public.save_order('{"style_no":"BP1","jewelry_type":"Ring","diamond_shape":"Round","in_ct":"1"}'::jsonb);
  perform public.save_order('{"style_no":"BP1","sold_to":"ALPHA","memo_no":"BP-1","sale_price":"500","date_sold":"2026-11-01"}'::jsonb);
  perform public.save_order('{"style_no":"BP2","sold_to":"BETA","memo_no":"BP-2","sale_price":"900","date_sold":"2026-11-02"}'::jsonb);
  held := public.save_order('{"style_no":"BP3"}'::jsonb);
  perform public.set_order_hold(held, 'ALPHA', null, null, 'BP-3');
  select id into alpha from public.buyers where name = 'ALPHA';
  select id into beta from public.buyers where name = 'BETA';
  select id into memo from public.memos where memo_no = 'BP-1';
  perform public.record_payment(memo, 200, '2026-11-05');
  select id into sid from public.styles where style_key = 'BP1';

  -- ---------- Requests ----------
  perform t.as_user(buyer);
  perform t.denied('a buyer who is not approved cannot send a request',
    $q$select public.submit_buyer_request('enquiry', '[{"title":"BP1","kind":"Order","qty":1}]')$q$, 'approved buyers');

  perform t.as_user(owner_id);
  perform public.approve_buyer(buyer, false);
  perform public.approve_buyer(other, false);

  perform t.as_user(buyer);
  perform t.denied('an unknown request kind is refused', $q$select public.submit_buyer_request('steal', '[{"title":"BP1"}]')$q$, 'Choose what');
  perform t.denied('an empty list is refused', $q$select public.submit_buyer_request('hold', '[]')$q$, 'at least one');
  perform t.denied('junk lines are dropped, leaving nothing', $q$select public.submit_buyer_request('hold', '[1, "x", {"title":"  "}]')$q$, 'at least one');
  perform t.denied('a very long note is refused', format($q$select public.submit_buyer_request('hold', '[{"title":"BP1"}]', %L)$q$, repeat('x', 1001)), 'too long');
  rid := public.submit_buyer_request('hold', '[{"title":" BP1 ","kind":"Order","qty":"3"},{"title":"bp1","qty":1},{"title":"T-9","kind":"Trading","qty":500}]', ' For Friday ');
  perform t.ok('a request keeps one line per design, with tidy quantities',
    (select jsonb_array_length(items) = 2 and note = 'For Friday' and status = 'new' from public.buyer_requests where id = rid)
    and (select (e ->> 'qty')::integer = 3 from public.buyer_requests r, jsonb_array_elements(r.items) e where r.id = rid and e ->> 'title' = 'BP1')
    and (select (e ->> 'qty')::integer = 99 from public.buyer_requests r, jsonb_array_elements(r.items) e where r.id = rid and e ->> 'title' = 'T-9'));
  perform t.ok('a buyer sees their own request', (select count(*) from public.buyer_requests) = 1);
  perform t.denied('a buyer cannot change a request directly', format($q$update public.buyer_requests set status = 'done' where id = %L$q$, rid), 'permission denied');
  perform t.denied('a buyer cannot mark a request done', format($q$select public.set_buyer_request_status(%L, 'done')$q$, rid), 'permission');
  perform t.denied('a buyer cannot list everyone''s requests', $q$select * from public.buyer_request_list()$q$, 'permission');

  perform t.as_user(other);
  rid2 := public.submit_buyer_request('enquiry', '[{"title":"BP2"}]');
  perform t.ok('another buyer sees only their own request', (select count(*) from public.buyer_requests) = 1
    and (select id from public.buyer_requests) = rid2);

  perform t.as_user(seller);
  perform t.ok('a seller does not see buyer requests', (select count(*) from public.buyer_requests) = 0);
  perform t.denied('a seller cannot send a request', $q$select public.submit_buyer_request('hold', '[{"title":"BP1"}]')$q$, 'approved buyers');

  perform t.as_user(staff_id);
  perform t.ok('staff see every request, with who sent it',
    (select count(*) from public.buyer_request_list()) = 2
    and (select email = 'new@x.com' from public.buyer_request_list() where id = rid));
  perform t.denied('staff cannot send a request as a buyer', $q$select public.submit_buyer_request('hold', '[{"title":"BP1"}]')$q$, 'approved buyers');
  perform t.denied('an unknown status is refused', format($q$select public.set_buyer_request_status(%L, 'lost')$q$, rid), 'Unknown status');
  perform public.set_buyer_request_status(rid, 'done', 'Held until Friday');
  perform t.ok('staff mark a request done, with a reply',
    (select status = 'done' and staff_note = 'Held until Friday' and handled_by = staff_id and handled_at is not null from public.buyer_requests where id = rid)
    and (select count(*) from public.buyer_request_list('new')) = 1);
  perform public.set_buyer_request_status(rid, 'new');
  perform t.ok('reopening clears who handled it', (select handled_by is null and handled_at is null from public.buyer_requests where id = rid));

  perform t.as_user(buyer);
  for i in 1..19 loop perform public.submit_buyer_request('enquiry', '[{"title":"BP1"}]'); end loop;
  perform t.denied('at most 20 requests a day', $q$select public.submit_buyer_request('enquiry', '[{"title":"BP1"}]')$q$, 'many requests');

  perform t.as_anon();
  perform t.denied('anonymous cannot send a request', $q$select public.submit_buyer_request('hold', '[{"title":"BP1"}]')$q$, 'permission denied');
  perform t.denied('anonymous cannot read requests', $q$select count(*) from public.buyer_requests$q$, 'permission denied');

  -- ---------- My account ----------
  perform t.as_user(buyer);
  perform t.ok('not linked yet: the account says so', public.my_account() = '{"linked": false}'::jsonb);
  perform t.denied('a buyer cannot link themselves', format($q$select public.link_buyer_account(%L, %L)$q$, buyer, alpha), 'Only an owner');
  perform t.as_user(staff_id);
  perform t.denied('staff cannot link buyer accounts', format($q$select public.link_buyer_account(%L, %L)$q$, buyer, alpha), 'Only an owner');
  perform t.as_user(owner_id);
  perform t.denied('only an approved buyer can be linked', format($q$select public.link_buyer_account(%L, %L)$q$, seller, alpha), 'Approve');
  perform t.denied('an unknown ledger buyer is refused', format($q$select public.link_buyer_account(%L, %L)$q$, buyer, gen_random_uuid()), 'does not exist');
  perform public.link_buyer_account(buyer, alpha);
  perform public.link_buyer_account(other, beta);

  perform t.as_user(buyer);
  acct := public.my_account();
  perform t.ok('a linked buyer sees their own memo, pieces and payment',
    (acct ->> 'linked')::boolean and acct ->> 'buyer' = 'ALPHA'
    and jsonb_array_length(acct -> 'memos') = 1 and acct -> 'memos' -> 0 ->> 'memo_no' = 'BP-1'
    and (acct -> 'memos' -> 0 ->> 'total')::numeric = 500 and (acct -> 'memos' -> 0 ->> 'balance')::numeric = 300
    and acct -> 'memos' -> 0 -> 'items' -> 0 ->> 'label' = 'BP1'
    and (acct ->> 'billed')::numeric = 500 and (acct ->> 'paid')::numeric = 200 and (acct ->> 'balance')::numeric = 300
    and jsonb_array_length(acct -> 'payments') = 1 and (acct -> 'payments' -> 0 ->> 'amount')::numeric = 200);
  perform t.ok('pieces out with them are listed', jsonb_array_length(acct -> 'out') = 1 and acct -> 'out' -> 0 ->> 'label' = 'BP3');
  perform t.ok('no other buyer and no costs appear', position('BETA' in acct::text) = 0 and position('BP-2' in acct::text) = 0
    and position('cost' in acct::text) = 0);
  perform t.ok('the account page does not open the ledger itself',
    (select count(*) from public.memos) = 0 and (select count(*) from public.payments) = 0 and (select count(*) from public.buyers) = 0);

  perform t.as_user(other);
  perform t.ok('each buyer sees only their own account', public.my_account() ->> 'buyer' = 'BETA'
    and (public.my_account() ->> 'balance')::numeric = 900);
  perform t.as_user(seller);
  perform t.ok('someone who is not a buyer gets nothing', public.my_account() is null);
  perform t.as_user(owner_id);
  perform public.revoke_buyer(other);
  perform t.as_user(other);
  perform t.ok('after access is removed, the account is gone', public.my_account() is null);
  perform t.as_anon();
  perform t.denied('anonymous cannot read an account', $q$select public.my_account()$q$, 'permission denied');

  -- ---------- Extra photos and videos ----------
  perform t.as_user(staff_id);
  perform t.denied('files must belong to the style', format($q$select public.add_style_media(%L, 'photo', 'other/p.jpg', 'other/t.jpg')$q$, sid), 'belong');
  perform t.denied('a photo needs a small picture', format($q$select public.add_style_media(%L, 'photo', %L)$q$, sid, sid::text || '/p.jpg'), 'small picture');
  perform t.denied('unknown kinds are refused', format($q$select public.add_style_media(%L, 'pdf', %L)$q$, sid, sid::text || '/p.pdf'), 'Unknown');
  mediaid := public.add_style_media(sid, 'photo', sid::text || '/a.jpg', sid::text || '/a-t.jpg');
  vid := public.add_style_media(sid, 'video', sid::text || '/v.mp4');
  perform t.ok('staff add a photo and a video, in order',
    (select array_agg(kind order by position) = array['photo', 'video'] from public.style_media where style_id = sid));

  perform t.as_user(seller);
  perform t.denied('a seller cannot add photos', format($q$select public.add_style_media(%L, 'video', %L)$q$, sid, sid::text || '/x.mp4'), 'permission');
  perform t.ok('a seller gets no gallery and no rows', public.style_gallery() is null and (select count(*) from public.style_media) = 0);

  perform t.as_user(buyer);
  perform t.ok('an approved buyer gets the gallery for the style',
    jsonb_array_length(public.style_gallery() -> 'BP1') = 2 and public.style_gallery() -> 'BP1' -> 1 ->> 'kind' = 'video');
  perform t.ok('an approved buyer may watch the new files', public.share_photo_ok(sid::text || '/v.mp4') and public.share_photo_ok(sid::text || '/a-t.jpg')
    and not public.share_photo_ok(sid::text || '/nope.mp4'));
  perform t.denied('a buyer cannot add photos', format($q$select public.add_style_media(%L, 'video', %L)$q$, sid, sid::text || '/x.mp4'), 'permission');

  perform t.as_anon();
  perform t.ok('anonymous without a link gets nothing', public.style_gallery() is null and public.style_gallery('not-a-token') is null
    and not public.share_photo_ok(sid::text || '/v.mp4'));
  perform t.as_user(staff_id);
  tok := public.create_share_link('Gallery test', false, null);
  perform t.as_anon();
  perform t.ok('anonymous with an active link gets the gallery', jsonb_array_length(public.style_gallery(tok) -> 'BP1') = 2);

  perform t.as_user(staff_id);
  for i in 3..12 loop perform public.add_style_media(sid, 'video', sid::text || '/v' || i || '.mp4'); end loop;
  perform t.denied('at most 12 extra files per style', format($q$select public.add_style_media(%L, 'video', %L)$q$, sid, sid::text || '/v13.mp4'), 'up to 12');
  paths := public.delete_style_media(mediaid);
  perform t.ok('removing a photo returns both its files', paths = array[sid::text || '/a.jpg', sid::text || '/a-t.jpg']);
  perform t.denied('removing twice is refused', format($q$select public.delete_style_media(%L)$q$, mediaid), 'does not exist');

  perform t.as_user(owner_id);
  perform public.save_style('{"style_no":"LONELY"}'::jsonb);
  select id into mid from public.styles where style_key = 'LONELY';
  perform public.add_style_media(mid, 'video', mid::text || '/l.mp4');
  paths := public.delete_style(mid);
  perform t.ok('deleting a style returns its extra files too', mid::text || '/l.mp4' = any(paths)
    and not exists (select 1 from public.style_media where style_id = mid));

  perform t.admin();
  perform t.ok('the video bucket is private and only takes videos',
    (select not public and 'video/mp4' = any(allowed_mime_types) and not ('image/jpeg' = any(allowed_mime_types)) from storage.buckets where id = 'style-videos'));
  perform t.ok('requests, links and files are in the audit log',
    (select count(*) from public.audit_logs where action = 'buyer_request.created') = 21
    and (select count(*) from public.audit_logs where action = 'buyer_access.linked') = 2
    and (select count(*) from public.audit_logs where action = 'style.media_added') = 13);
  raise notice 'ALL BUYER PORTAL TESTS PASSED';
end $$;
rollback;
