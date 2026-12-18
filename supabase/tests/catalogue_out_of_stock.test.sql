-- Out-of-stock designs in the buyer catalogue and share links. Rolled back at the end.
begin;
select t.admin();
truncate public.order_holds, public.trade_holds, public.returns, public.payments, public.order_costs, public.trade_costs, public.orders, public.trades,
  public.expenses, public.memos, public.buyers, public.buyer_accounts, public.share_links;

do $$
declare
  owner_id uuid := '00000000-0000-0000-0000-000000000001';
  staff_id uuid := '00000000-0000-0000-0000-000000000002';
  buyer    uuid := '00000000-0000-0000-0000-000000000005';
  held uuid; tok text; cat jsonb; os1 jsonb; os2 jsonb;
begin
  perform t.as_user(staff_id);
  -- OS1: both pieces gone (one sold, one out with a customer).
  perform public.save_order('{"style_no":"OS1","jewelry_type":"Bracelet","diamond_shape":"Round","in_ct":"4","gross_wt":"12","sold_to":"ALPHA","memo_no":"OS-1","sale_price":"900","date_sold":"2026-11-01"}'::jsonb);
  held := public.save_order('{"style_no":"OS1","jewelry_type":"Bracelet","diamond_shape":"Oval","in_ct":"5","gross_wt":"13"}'::jsonb);
  perform public.set_order_hold(held, 'BETA', null, null, 'OS-2');
  -- OS2: one available, one sold with different details.
  perform public.save_order('{"style_no":"OS2","jewelry_type":"Ring","diamond_shape":"Round","in_ct":"1","gross_wt":"3"}'::jsonb);
  perform public.save_order('{"style_no":"OS2","jewelry_type":"Ring","diamond_shape":"Pear","in_ct":"9","gross_wt":"30","sold_to":"ALPHA","memo_no":"OS-3","sale_price":"500","date_sold":"2026-11-02"}'::jsonb);
  -- A sold trading item stays out of the catalogue.
  perform public.save_trade('{"item":"OS-TRADE","sold_to":"ALPHA","memo_no":"OS-4","sale_price":"50","date_sold":"2026-11-03"}'::jsonb);
  tok := public.create_share_link('Out of stock test', false, null);

  perform t.as_user(owner_id);
  perform public.approve_buyer(buyer, false);

  perform t.as_user(buyer);
  cat := public.buyer_catalogue() -> 'items';
  select e into os1 from jsonb_array_elements(cat) e where e ->> 'title' = 'OS1';
  select e into os2 from jsonb_array_elements(cat) e where e ->> 'title' = 'OS2';
  perform t.ok('a sold-out design is listed with 0 in stock', os1 is not null and (os1 ->> 'in_stock')::integer = 0);
  perform t.ok('a sold-out design is described by all its pieces',
    os1 ->> 'type' = 'Bracelet' and os1 -> 'shapes' @> '["Round","Oval"]'::jsonb and (os1 ->> 'ct_min')::numeric = 4 and (os1 ->> 'ct_max')::numeric = 5);
  perform t.ok('a design with stock counts and describes only the available pieces',
    (os2 ->> 'in_stock')::integer = 1 and os2 -> 'shapes' = '["Round"]'::jsonb and (os2 ->> 'ct_max')::numeric = 1
    and (os2 -> 'specs' -> 'gross' ->> 1)::numeric = 3);
  perform t.ok('a sold trading item is not listed', not exists (select 1 from jsonb_array_elements(cat) e where e ->> 'title' = 'OS-TRADE'));
  perform t.ok('nothing about who bought or holds a piece',
    position('ALPHA' in cat::text) = 0 and position('BETA' in cat::text) = 0 and position('OS-1' in cat::text) = 0 and position('OS-2' in cat::text) = 0);
  perform t.denied('a buyer cannot call the shared list directly', $q$select public.catalogue_items(true)$q$, 'permission denied');

  perform t.as_anon();
  perform t.ok('a share link lists the sold-out design too',
    (select (e ->> 'in_stock')::integer = 0 from jsonb_array_elements(public.public_catalogue(tok) -> 'items') e where e ->> 'title' = 'OS1'));
  perform t.denied('anonymous cannot call the shared list directly', $q$select public.catalogue_items(true)$q$, 'permission denied');
  raise notice 'ALL CATALOGUE OUT OF STOCK TESTS PASSED';
end $$;
rollback;
