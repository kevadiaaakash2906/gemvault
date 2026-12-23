-- Buyers see our own number, never a supplier's style number. Rolled back at the end.
begin;
select t.admin();
truncate public.order_holds, public.trade_holds, public.returns, public.payments, public.order_costs, public.trade_costs, public.orders, public.trades,
  public.expenses, public.memos, public.buyers, public.buyer_accounts, public.share_links, public.buyer_requests;

do $$
declare
  owner_id uuid := '00000000-0000-0000-0000-000000000001';
  staff_id uuid := '00000000-0000-0000-0000-000000000002';
  buyer    uuid := '00000000-0000-0000-0000-000000000005';
  a uuid; b uuid; own text; tok text; seen text; row record; g jsonb;
begin
  perform t.as_user(staff_id);
  a := public.save_style('{"style_no":"RG99001W","jewelry_type":"Ring"}'::jsonb);
  perform public.set_style_photo(a, a || '/p.jpg', a || '/t.jpg');
  perform public.add_style_media(a, 'photo', a || '/2.jpg', a || '/2t.jpg');
  perform public.set_made_to_order(a, true, 2, 2, null);
  perform public.save_order('{"style_no":"BBR99002W-PE700","jewelry_type":"Bracelet"}'::jsonb);
  perform public.save_order('{"style_no":"BBR0142","jewelry_type":"Bracelet"}'::jsonb);
  perform public.save_order('{"style_no":"CLBR-0425 A","jewelry_type":"Bracelet"}'::jsonb);
  tok := public.create_share_link('Numbers', false, null);
  perform t.as_user(owner_id);
  perform public.save_adornet_order('{"style_no":"ODD-CODE","jewelry_type":"Ring"}'::jsonb);
  perform public.approve_buyer(buyer, false);
  select buyer_no into own from public.styles where id = a;
  perform t.ok('a supplier code gets our number', own ~ '^VJ-[0-9]+$');
  perform t.ok('our own styles keep theirs', (select count(*) = 2 from public.styles where style_no in ('BBR0142', 'CLBR-0425 A') and buyer_no is null));
  perform t.ok('anything ordered through the supplier gets one', (select count(*) = 2 from public.styles where style_no in ('ODD-CODE', 'BBR99002W-PE700') and buyer_no is not null));

  perform t.as_user(buyer);
  seen := public.buyer_catalogue()::text || public.style_gallery()::text;
  perform t.ok('the catalogue shows our number and not the code', seen like '%' || own || '%' and seen !~ 'RG99001|BBR99002|ODD-CODE');
  perform t.ok('extra photos are found by our number', public.style_gallery() ? own);
  perform t.ok('own styles are listed as before', seen like '%CLBR-0425 A%' and seen like '%BBR0142%');
  perform t.denied('a buyer cannot turn a code into our number', $q$select public.buyer_label('RG99001W')$q$, 'permission denied');
  perform t.ok('a buyer cannot read styles', (select count(*) = 0 from public.styles));
  perform public.submit_buyer_request('enquiry', jsonb_build_array(jsonb_build_object('title', own, 'kind', 'Order', 'qty', 2)));
  perform t.ok('their request keeps our number', (select items::text not like '%RG99001%' from public.buyer_requests));

  perform t.as_anon();
  seen := public.public_catalogue(tok)::text || public.style_gallery(tok)::text;
  perform t.ok('a share link does not show the code', seen like '%' || own || '%' and seen !~ 'RG99001|BBR99002|ODD-CODE');

  perform t.as_user(staff_id);
  select * into row from public.buyer_request_list('new');
  perform t.ok('staff see both numbers on a request', row.items -> 0 ->> 'title' = own and row.items -> 0 ->> 'style_no' = 'RG99001W' and row.items -> 0 ->> 'qty' = '2');
  g := public.style_gallery();
  perform t.ok('the staff inventory still finds photos by style number', g ? 'RG99001W');
  raise notice 'ALL BUYER NUMBER TESTS PASSED';
end $$;
rollback;
