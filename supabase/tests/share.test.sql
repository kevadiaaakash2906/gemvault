-- Shared catalogue links and style prices. Clean slate inside a transaction that is rolled back.
begin;
select t.admin();
truncate public.order_holds, public.trade_holds, public.returns, public.payments, public.order_costs, public.trade_costs, public.orders, public.trades,
  public.expenses, public.memos, public.buyers, public.buyer_accounts, public.share_links;

do $$
declare
  staff_id uuid := '00000000-0000-0000-0000-000000000002';
  seller_id uuid := '00000000-0000-0000-0000-000000000003';
  o3 uuid; sid uuid; lid uuid; tok text; tok2 text; tok3 text;
begin
  perform t.as_user(staff_id);
  perform public.save_order('{"style_no":"SH1","jewelry_type":"Ring","diamond_shape":"Round","in_ct":"1.5"}'::jsonb);
  perform public.save_order('{"style_no":"SH1","jewelry_type":"Ring","diamond_shape":"Oval","in_ct":"2"}'::jsonb);
  o3 := public.save_order('{"style_no":"SH1"}'::jsonb);
  perform public.save_order('{"style_no":"SH1","sold_to":"ALPHA","memo_no":"S1","sale_price":"100","date_sold":"2026-11-01"}'::jsonb);
  perform public.save_order('{"style_no":"SH2"}'::jsonb);
  perform public.save_trade('{"item":"SH-TRADE"}'::jsonb);
  perform public.set_order_hold(o3, 'ZED', null, null, 'Z1');
  select id into sid from public.styles where style_key = 'SH1';

  -- ===== Prices =====
  perform t.denied('a price of zero is refused', format($q$select public.set_style_price(%L, 0)$q$, sid), 'above zero');
  perform t.denied('three decimals are refused', format($q$select public.set_style_price(%L, 10.555)$q$, sid), '2 decimals');
  perform t.denied('an unknown style is refused', $q$select public.set_style_price('00000000-0000-0000-0000-00000000dead', 10)$q$, 'does not exist');
  perform public.set_style_price(sid, 1200.50);
  perform t.ok('staff can set a price', (select list_price = 1200.50 from public.style_prices where style_id = sid));
  perform t.as_user(seller_id);
  perform t.denied('a seller cannot set a price', format($q$select public.set_style_price(%L, 5)$q$, sid), 'permission');
  perform t.ok('a seller can read prices', (select count(*) from public.style_prices) = 1);

  -- ===== Links: who can make them =====
  perform t.denied('a seller cannot create a link', $q$select public.create_share_link('X', false, null)$q$, 'permission');
  perform t.ok('a seller sees no links', (select count(*) from public.share_links) = 0);
  perform t.as_anon();
  perform t.denied('anonymous cannot create a link', $q$select public.create_share_link('X', false, null)$q$, 'permission denied');
  perform t.denied('anonymous cannot read the links table', $q$select * from public.share_links$q$, 'permission denied');
  perform t.denied('anonymous cannot read prices', $q$select * from public.style_prices$q$, 'permission denied');
  perform t.denied('anonymous cannot read orders', $q$select * from public.orders$q$, 'permission denied');

  perform t.as_user(staff_id);
  perform t.denied('a link needs a name', $q$select public.create_share_link(' ', false, null)$q$, 'Enter a name');
  perform t.denied('days must be 1 to 365', $q$select public.create_share_link('X', false, 400)$q$, 'Days');
  tok := public.create_share_link('Miami buyers', false, null);
  tok2 := public.create_share_link('Priced', true, 30);
  tok3 := public.create_share_link('Old', false, 1);
  perform t.ok('tokens are long random strings', length(tok) = 36 and tok <> tok2);
  perform t.ok('staff see their links', (select count(*) from public.share_links) = 3);

  -- ===== What an anonymous visitor gets =====
  perform t.as_anon();
  perform t.ok('a bad or unknown token returns nothing', public.public_catalogue('nope') is null and public.public_catalogue(repeat('a', 36)) is null);
  perform t.ok('three designs: SH1, SH2 and the trading item', jsonb_array_length(public.public_catalogue(tok) -> 'items') = 3);
  perform t.ok('SH1 shows 2 in stock (one sold, one out with a customer)',
    (select (e ->> 'in_stock')::integer = 2 from jsonb_array_elements(public.public_catalogue(tok) -> 'items') e where e ->> 'title' = 'SH1'));
  perform t.ok('SH1 shows its type, both shapes and carat range',
    (select e ->> 'type' = 'Ring' and e -> 'shapes' @> '["Round","Oval"]'::jsonb and (e ->> 'ct_min')::numeric = 1.5 and (e ->> 'ct_max')::numeric = 2
       from jsonb_array_elements(public.public_catalogue(tok) -> 'items') e where e ->> 'title' = 'SH1'));
  perform t.ok('without "show prices" no price is returned',
    (select e -> 'price' = 'null'::jsonb from jsonb_array_elements(public.public_catalogue(tok) -> 'items') e where e ->> 'title' = 'SH1'));
  perform t.ok('with "show prices" the list price is returned',
    (select (e ->> 'price')::numeric = 1200.50 from jsonb_array_elements(public.public_catalogue(tok2) -> 'items') e where e ->> 'title' = 'SH1'));
  perform t.ok('nothing about costs, buyers or memos is in the answer',
    position('cost' in public.public_catalogue(tok2)::text) = 0 and position('ALPHA' in public.public_catalogue(tok2)::text) = 0
    and position('Z1' in public.public_catalogue(tok2)::text) = 0);

  -- ===== Photos =====
  perform t.admin();
  update public.styles set photo_path = 'sh1/photo.jpg' where id = sid;
  perform t.as_anon();
  perform t.ok('without the link''s token no photo opens, even while a link is active', not public.share_photo_ok('sh1/photo.jpg'));
  perform set_config('request.headers', json_build_object('x-share-token', repeat('a', 36))::text, true);
  perform t.ok('a made-up token opens nothing', not public.share_photo_ok('sh1/photo.jpg'));
  perform set_config('request.headers', json_build_object('x-share-token', tok2)::text, true);
  perform t.ok('a style photo can be read with an active link', public.share_photo_ok('sh1/photo.jpg'));
  perform t.ok('any other file cannot', not public.share_photo_ok('other/secret.pdf'));

  perform t.admin();
  update public.orders set catalogue_hidden = true where style_no = 'SH1';
  perform t.as_anon();
  perform t.ok('a private design''s photo stays closed', not public.share_photo_ok('sh1/photo.jpg'));
  perform t.admin();
  update public.orders set catalogue_hidden = false where style_no = 'SH1';

  -- ===== Expiry and revoking =====
  update public.share_links set expires_at = now() - interval '1 hour' where token = tok3;
  perform t.as_anon();
  perform t.ok('an expired link returns nothing', public.public_catalogue(tok3) is null);
  perform set_config('request.headers', json_build_object('x-share-token', tok3)::text, true);
  perform t.ok('an expired link opens no photos, though another link is active', not public.share_photo_ok('sh1/photo.jpg'));
  perform set_config('request.headers', json_build_object('x-share-token', tok2)::text, true);
  perform t.as_user(staff_id);
  select id into lid from public.share_links where token = tok;
  perform public.revoke_share_link(lid);
  perform t.denied('a link cannot be revoked twice', format($q$select public.revoke_share_link(%L)$q$, lid), 'already revoked');
  perform t.as_user(seller_id);
  perform t.denied('a seller cannot revoke', format($q$select public.revoke_share_link(%L)$q$, lid), 'permission');
  perform t.as_anon();
  perform t.ok('a revoked link returns nothing, the other still works', public.public_catalogue(tok) is null and public.public_catalogue(tok2) is not null);
  perform t.as_user(staff_id);
  perform public.revoke_share_link((select id from public.share_links where token = tok2));
  perform t.as_anon();
  perform t.ok('with no active link, photos are closed again', not public.share_photo_ok('sh1/photo.jpg'));

  perform t.as_user(staff_id);
  perform public.set_style_price(sid, null);
  perform t.ok('an empty price removes it', (select count(*) from public.style_prices) = 0);
  perform t.admin();
  perform t.ok('links and prices are in the audit log',
    (select count(*) from public.audit_logs where action in ('share.created', 'share.revoked', 'style.price_set')) >= 7);
  raise notice 'ALL SHARE TESTS PASSED';
end $$;
rollback;
