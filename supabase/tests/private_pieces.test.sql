-- Private pieces: kept out of the buyer catalogue, share links and the buyer gallery. Owner only. Rolled back at the end.
begin;
select t.admin();
truncate public.order_holds, public.trade_holds, public.returns, public.payments, public.order_costs, public.trade_costs, public.orders, public.trades,
  public.expenses, public.memos, public.buyers, public.buyer_accounts, public.style_media, public.share_links;

do $$
declare no3 text;
  owner_id uuid := '00000000-0000-0000-0000-000000000001';
  staff_id uuid := '00000000-0000-0000-0000-000000000002';
  buyer    uuid := '00000000-0000-0000-0000-000000000005';
  v1 uuid; v2 uuid; pv uuid; ad uuid; tr uuid; sid uuid; tok text; cat jsonb; n integer;
  titles text[];
begin
  perform t.as_user(staff_id);
  v1 := public.save_order('{"style_no":"PR1","jewelry_type":"Ring","in_ct":"1"}'::jsonb);   -- PR1: one private, one public
  v2 := public.save_order('{"style_no":"PR1","jewelry_type":"Ring","in_ct":"9"}'::jsonb);
  pv := public.save_p_order('{"style_no":"PR2","jewelry_type":"Earring"}'::jsonb);         -- P-Vinere, all private
  ad := public.save_adornet_order('{"style_no":"PR3","jewelry_type":"Necklace"}'::jsonb);  -- ADORNET, public
  tr := public.save_trade('{"item":"PR-TRADE"}'::jsonb);                                    -- trading, private
  select id into sid from public.styles where style_key = 'PR2';
  select buyer_no into no3 from public.styles where style_key = 'PR3';   -- a supplier's piece: buyers see our number
  perform public.add_style_media(sid, 'video', sid::text || '/v.mp4');
  tok := public.create_share_link('Private test', false, null);

  perform t.denied('staff cannot make pieces private', format($q$select public.set_catalogue_hidden('order', array[%L]::uuid[], true)$q$, v1), 'Only an owner');
  perform t.as_user(owner_id);
  perform public.approve_buyer(buyer, false);
  perform t.denied('an unknown kind is refused', format($q$select public.set_catalogue_hidden('style', array[%L]::uuid[], true)$q$, v1), 'Unknown');
  perform t.denied('an empty list is refused', $q$select public.set_catalogue_hidden('order', array[]::uuid[], true)$q$, 'at least one');
  n := public.set_catalogue_hidden('order', array[v2, pv], true);
  perform t.ok('the owner makes two order pieces private (Vinere and P-Vinere)', n = 2);
  perform t.ok('making them private again changes nothing', public.set_catalogue_hidden('order', array[v2, pv], true) = 0);
  perform public.set_catalogue_hidden('trade', array[tr], true);

  perform t.as_user(buyer);
  cat := public.buyer_catalogue() -> 'items';
  select array_agg(e ->> 'title' order by e ->> 'title') into titles from jsonb_array_elements(cat) e;
  perform t.ok('only PR1 and PR3 are listed', titles = array['PR1', no3]);
  perform t.ok('PR1 counts and describes only its public piece',
    (select (e ->> 'in_stock')::integer = 1 and (e ->> 'ct_max')::numeric = 1 from jsonb_array_elements(cat) e where e ->> 'title' = 'PR1'));
  perform t.ok('the buyer gallery leaves out the private design', not (public.style_gallery() ? 'PR2'));

  perform t.as_anon();
  perform t.ok('a share link leaves out the private pieces too',
    (select array_agg(e ->> 'title' order by e ->> 'title') from jsonb_array_elements(public.public_catalogue(tok) -> 'items') e) = array['PR1', no3]);
  perform t.ok('the share-link gallery leaves out the private design', not (public.style_gallery(tok) ? 'PR2'));
  perform t.denied('anonymous cannot make pieces private', format($q$select public.set_catalogue_hidden('order', array[%L]::uuid[], true)$q$, v1), 'permission denied');

  perform t.as_user(staff_id);
  perform t.ok('the team still sees the private design''s photos and videos', public.style_gallery() ? 'PR2');
  perform t.ok('the team still sees private pieces in the books', (select count(*) from public.orders where catalogue_hidden) = 2);
  perform public.save_order(jsonb_build_object('id', v2, 'style_no', 'PR1', 'jewelry_type', 'Ring', 'in_ct', '8'));
  perform t.ok('editing a private piece keeps it private', (select catalogue_hidden from public.orders where id = v2));

  perform t.as_user(owner_id);
  perform public.set_catalogue_hidden('order', array[pv], false);
  perform t.as_user(buyer);
  perform t.ok('shown again: PR2 is back in the catalogue',
    exists (select 1 from jsonb_array_elements(public.buyer_catalogue() -> 'items') e where e ->> 'title' = 'PR2') and public.style_gallery() ? 'PR2');

  perform t.admin();
  perform t.ok('changes are in the audit log', (select count(*) from public.audit_logs where action in ('catalogue.hidden', 'catalogue.shown')) = 4);
  raise notice 'ALL PRIVATE PIECE TESTS PASSED';
end $$;
rollback;
