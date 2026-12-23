-- Made-to-order designs in the buyer catalogue and share links. Rolled back at the end.
begin;
select t.admin();
truncate public.order_holds, public.trade_holds, public.returns, public.payments, public.order_costs, public.trade_costs, public.orders, public.trades,
  public.expenses, public.memos, public.buyers, public.buyer_accounts, public.share_links;

do $$
declare
  owner_id uuid := '00000000-0000-0000-0000-000000000001';
  staff_id uuid := '00000000-0000-0000-0000-000000000002';
  buyer    uuid := '00000000-0000-0000-0000-000000000005';
  a uuid; b uuid; c uuid; d uuid; ord uuid; tok text; cat jsonb; e jsonb; nos jsonb;
begin
  perform t.as_user(staff_id);
  a := public.save_style('{"style_no":"MTO1","jewelry_type":"Ring"}'::jsonb);
  b := public.save_style('{"style_no":"MTO2","jewelry_type":"Ring"}'::jsonb);
  c := public.save_style('{"style_no":"MTO3","jewelry_type":"Ring"}'::jsonb);
  d := public.save_style('{"style_no":"MTO4","jewelry_type":"Ring"}'::jsonb);
  perform public.set_style_photo(a, a || '/p.jpg', a || '/t.jpg');
  perform public.set_style_photo(c, c || '/p.jpg', c || '/t.jpg');
  perform public.set_style_photo(d, d || '/p.jpg', d || '/t.jpg');
  perform public.set_made_to_order(a, true, 1.7, 2.43, '14K white gold');
  perform public.set_made_to_order(b, true, 3, null, null);
  perform public.set_made_to_order(c, true, 5, 5, null);
  perform public.set_made_to_order(d, true, 6, 6, null);
  perform public.save_order('{"style_no":"MTO3","jewelry_type":"Ring","in_ct":"4"}'::jsonb);
  ord := public.save_order('{"style_no":"MTO4","jewelry_type":"Ring","in_ct":"6"}'::jsonb);
  select jsonb_object_agg(style_no, buyer_no) into nos from public.styles where style_no like 'MTO%';   -- buyers know designs by our number
  tok := public.create_share_link('Made to order test', false, null);
  perform t.denied('a range the wrong way round is refused', format('select public.set_made_to_order(%L, true, 5, 2, null)', a), 'must not be smaller');

  perform t.as_user(owner_id);
  perform public.set_catalogue_hidden('order', array[ord], true);
  perform public.approve_buyer(buyer, false);

  perform t.as_user(buyer);
  cat := public.buyer_catalogue() -> 'items';
  select x into e from jsonb_array_elements(cat) x where x ->> 'title' = nos ->> 'MTO1';
  perform t.ok('a made-to-order design is listed, with no stock', (e ->> 'made_to_order')::boolean and (e ->> 'in_stock')::integer = 0);
  perform t.ok('with its carat range, type and gold, and no date',
    (e ->> 'ct_min')::numeric = 1.7 and (e ->> 'ct_max')::numeric = 2.43 and e ->> 'type' = 'Ring' and e ->> 'metal' = '14K white gold' and e ->> 'added' is null);
  perform t.ok('one without a photo is not listed yet', not exists (select 1 from jsonb_array_elements(cat) x where x ->> 'title' = nos ->> 'MTO2'));
  select x into e from jsonb_array_elements(cat) x where x ->> 'title' = nos ->> 'MTO3';
  perform t.ok('one with stock shows the stock and the real piece', (e ->> 'in_stock')::integer = 1 and (e ->> 'ct_max')::numeric = 4 and (e ->> 'made_to_order')::boolean);
  perform t.ok('one whose pieces are all private stays private', not exists (select 1 from jsonb_array_elements(cat) x where x ->> 'title' = nos ->> 'MTO4'));
  perform t.denied('a buyer cannot change it', format('select public.set_made_to_order(%L, false)', a), 'permission');
  perform t.ok('a buyer cannot read the table', (select count(*) = 0 from public.made_to_order));

  perform t.as_anon();
  perform t.ok('a share link lists it too', exists (select 1 from jsonb_array_elements(public.public_catalogue(tok) -> 'items') x where x ->> 'title' = nos ->> 'MTO1'));
  perform t.denied('anonymous cannot read the table', $q$select * from public.made_to_order$q$, 'permission denied');
  perform t.denied('anonymous cannot change it', format('select public.set_made_to_order(%L, false)', a), 'permission denied');

  perform t.as_user(staff_id);
  perform public.set_made_to_order(a, false);
  perform t.as_user(buyer);
  perform t.ok('switched off, it leaves the catalogue', not exists (select 1 from jsonb_array_elements(public.buyer_catalogue() -> 'items') x where x ->> 'title' = nos ->> 'MTO1'));
  raise notice 'ALL MADE TO ORDER TESTS PASSED';
end $$;
rollback;
