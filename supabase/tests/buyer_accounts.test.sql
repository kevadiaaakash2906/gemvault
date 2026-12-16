-- Buyer accounts: approval by the owner, catalogue access, and nothing else. Rolled back at the end.
begin;
select t.admin();
truncate public.order_holds, public.trade_holds, public.returns, public.payments, public.order_costs, public.trade_costs, public.orders, public.trades,
  public.expenses, public.memos, public.buyers, public.buyer_accounts;

do $$
declare
  owner_id uuid := '00000000-0000-0000-0000-000000000001';
  staff_id uuid := '00000000-0000-0000-0000-000000000002';
  buyer uuid := '00000000-0000-0000-0000-000000000005';   -- signed up, has no role
  sid uuid;
begin
  perform t.as_user(staff_id);
  perform public.save_order('{"style_no":"BA1","jewelry_type":"Ring","diamond_shape":"Round","in_ct":"1.5"}'::jsonb);
  perform public.save_order('{"style_no":"BA1"}'::jsonb);
  perform public.save_order('{"style_no":"BA1","sold_to":"ALPHA","memo_no":"B1","sale_price":"100","date_sold":"2026-11-01"}'::jsonb);
  select id into sid from public.styles where style_key = 'BA1';
  perform public.set_style_price(sid, 900);

  perform t.as_user(buyer);
  perform t.ok('not approved: no catalogue', public.buyer_catalogue() is null and not public.is_approved_buyer());
  perform t.denied('cannot approve themselves', format($q$select public.approve_buyer(%L, true)$q$, buyer), 'Only an owner');
  perform t.as_user(staff_id);
  perform t.denied('staff cannot approve', format($q$select public.approve_buyer(%L, true)$q$, buyer), 'Only an owner');

  perform t.as_user(owner_id);
  perform t.denied('an unknown user is refused', $q$select public.approve_buyer('00000000-0000-0000-0000-00000000dead', false)$q$, 'does not exist');
  perform t.denied('a team member cannot be a buyer', format($q$select public.approve_buyer(%L, false)$q$, staff_id), 'team');
  perform public.approve_buyer(buyer, false);

  perform t.as_user(buyer);
  perform t.ok('approved: sees BA1 with 2 in stock (one is sold)',
    (select (e ->> 'in_stock')::integer = 2 from jsonb_array_elements(public.buyer_catalogue() -> 'items') e where e ->> 'title' = 'BA1'));
  perform t.ok('no price unless allowed', (select e -> 'price' = 'null'::jsonb from jsonb_array_elements(public.buyer_catalogue() -> 'items') e where e ->> 'title' = 'BA1'));
  perform t.ok('sees nothing of the ledger',
    (select count(*) from public.orders) = 0 and (select count(*) from public.memos) = 0 and (select count(*) from public.payments) = 0
    and (select count(*) from public.buyers) = 0 and (select count(*) from public.order_costs) = 0);
  perform t.denied('cannot create share links', $q$select public.create_share_link('X', false, null)$q$, 'permission');
  perform t.denied('cannot see the account list of others', $q$select public.revoke_buyer('00000000-0000-0000-0000-000000000002')$q$, 'Only an owner');

  perform t.admin();
  update public.styles set photo_path = 'ba1/p.jpg' where id = sid;
  perform t.as_user(buyer);
  perform t.ok('an approved buyer can read style photos, and only those', public.share_photo_ok('ba1/p.jpg') and not public.share_photo_ok('other/x.pdf'));

  perform t.as_user(owner_id);
  perform public.approve_buyer(buyer, true);
  perform t.as_user(buyer);
  perform t.ok('with prices on, the list price shows', (select (e ->> 'price')::numeric = 900 from jsonb_array_elements(public.buyer_catalogue() -> 'items') e where e ->> 'title' = 'BA1'));

  perform t.as_user(owner_id);
  perform public.revoke_buyer(buyer);
  perform t.denied('revoking twice is refused', format($q$select public.revoke_buyer(%L)$q$, buyer), 'not approved');
  perform t.as_user(buyer);
  perform t.ok('revoked: no catalogue and no photos', public.buyer_catalogue() is null and not public.share_photo_ok('ba1/p.jpg'));

  perform t.as_anon();
  perform t.denied('anonymous cannot read the buyer catalogue', $q$select public.buyer_catalogue()$q$, 'permission denied');
  perform t.denied('anonymous cannot approve', format($q$select public.approve_buyer(%L, false)$q$, buyer), 'permission denied');

  perform t.admin();
  perform t.ok('approvals and revocations are in the audit log', (select count(*) from public.audit_logs where action in ('buyer_access.approved', 'buyer_access.revoked')) = 3);
  raise notice 'ALL BUYER ACCOUNT TESTS PASSED';
end $$;
rollback;
