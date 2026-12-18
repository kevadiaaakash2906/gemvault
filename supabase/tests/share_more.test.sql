-- Deleting links, bulk prices and the extra catalogue details. Clean slate inside a transaction that is rolled back.
begin;
select t.admin();
truncate public.order_holds, public.trade_holds, public.returns, public.payments, public.order_costs, public.trade_costs, public.orders, public.trades,
  public.expenses, public.memos, public.buyers, public.buyer_accounts, public.share_links;

do $$
declare
  staff_id uuid := '00000000-0000-0000-0000-000000000002';
  seller_id uuid := '00000000-0000-0000-0000-000000000003';
  s1 uuid; s2 uuid; lid uuid; lid2 uuid; tok text; n integer;
begin
  perform t.as_user(staff_id);
  perform public.save_order('{"style_no":"MX1","jewelry_type":"Ring","gross_wt":"7.026","net_wt":"5.996","dia_qty":"60","colour_stone":"0.5","in_ct":"1.5"}'::jsonb);
  perform public.save_order('{"style_no":"MX1","gross_wt":"8","net_wt":"6.5","dia_qty":"40","in_ct":"1"}'::jsonb);
  perform public.save_order('{"style_no":"MX2"}'::jsonb);
  select id into s1 from public.styles where style_key = 'MX1';
  select id into s2 from public.styles where style_key = 'MX2';
  tok := public.create_share_link('T', false, null);
  select id into lid from public.share_links where token = tok;

  -- ===== Extra details =====
  perform t.as_anon();
  perform t.ok('weights are ranges across the pieces of a style',
    (select (e -> 'specs' -> 'gross' ->> 0)::numeric = 7.026 and (e -> 'specs' -> 'gross' ->> 1)::numeric = 8
        and (e -> 'specs' -> 'net' ->> 0)::numeric = 5.996 and (e -> 'specs' -> 'net' ->> 1)::numeric = 6.5
        and (e -> 'specs' -> 'dia' ->> 0)::numeric = 40 and (e -> 'specs' -> 'dia' ->> 1)::numeric = 60
        and (e -> 'specs' -> 'colour' ->> 0)::numeric = 0.5
     from jsonb_array_elements(public.public_catalogue(tok) -> 'items') e where e ->> 'title' = 'MX1'));
  perform t.ok('a style with no details has empty ranges', (select jsonb_typeof(e -> 'specs' -> 'gross' -> 0) = 'null'
     from jsonb_array_elements(public.public_catalogue(tok) -> 'items') e where e ->> 'title' = 'MX2'));
  perform t.ok('the date added is returned', (select e ->> 'added' = current_date::text
     from jsonb_array_elements(public.public_catalogue(tok) -> 'items') e where e ->> 'title' = 'MX1'));
  perform t.ok('still nothing about costs or multipliers', position('cost' in public.public_catalogue(tok)::text) = 0 and position('multiplier' in public.public_catalogue(tok)::text) = 0);

  -- ===== Deleting links =====
  perform t.as_user(staff_id);
  perform t.denied('an active link cannot be deleted', format($q$select public.delete_share_link(%L)$q$, lid), 'Switch the link off');
  perform public.revoke_share_link(lid);
  perform t.as_user(seller_id);
  perform t.denied('a seller cannot delete a link', format($q$select public.delete_share_link(%L)$q$, lid), 'permission');
  perform t.as_anon();
  perform t.denied('anonymous cannot delete a link', format($q$select public.delete_share_link(%L)$q$, lid), 'permission denied');
  perform t.as_user(staff_id);
  perform public.delete_share_link(lid);
  perform t.ok('a revoked link can be deleted', (select count(*) from public.share_links) = 0);
  perform t.denied('and not twice', format($q$select public.delete_share_link(%L)$q$, lid), 'does not exist');
  perform public.create_share_link('Old', false, 1);
  select id into lid2 from public.share_links;
  perform t.admin();
  update public.share_links set expires_at = now() - interval '1 hour' where id = lid2;
  perform t.as_user(staff_id);
  perform public.delete_share_link(lid2);
  perform t.ok('an expired link can be deleted too', (select count(*) from public.share_links) = 0);

  -- ===== Bulk prices =====
  n := public.set_style_prices(format('[{"style_id":"%s","price":"100"},{"style_id":"%s","price":250.5}]', s1, s2)::jsonb);
  perform t.ok('two prices saved at once', n = 2 and (select count(*) from public.style_prices) = 2 and (select list_price = 250.5 from public.style_prices where style_id = s2));
  n := public.set_style_prices(format('[{"style_id":"%s","price":""}]', s1)::jsonb);
  perform t.ok('an empty price removes it', n = 1 and (select count(*) from public.style_prices) = 1);
  perform t.denied('zero is refused', format($q$select public.set_style_prices(%L::jsonb)$q$, format('[{"style_id":"%s","price":"0"}]', s1)), 'above zero');
  perform t.denied('three decimals are refused', format($q$select public.set_style_prices(%L::jsonb)$q$, format('[{"style_id":"%s","price":"1.555"}]', s1)), '2 decimals');
  perform t.denied('an unknown style is refused', $q$select public.set_style_prices('[{"style_id":"00000000-0000-0000-0000-00000000dead","price":"5"}]'::jsonb)$q$, 'does not exist');
  perform t.denied('an empty list is refused', $q$select public.set_style_prices('[]'::jsonb)$q$, 'Nothing to save');
  perform t.denied('all or nothing: one bad price stops the whole save',
    format($q$select public.set_style_prices(%L::jsonb)$q$, format('[{"style_id":"%s","price":"999"},{"style_id":"%s","price":"-1"}]', s1, s2)), 'above zero');
  perform t.ok('the refused save changed nothing', (select count(*) from public.style_prices) = 1 and (select list_price = 250.5 from public.style_prices where style_id = s2));
  perform t.as_user(seller_id);
  perform t.denied('a seller cannot set prices', format($q$select public.set_style_prices(%L::jsonb)$q$, format('[{"style_id":"%s","price":"5"}]', s1)), 'permission');
  perform t.as_anon();
  perform t.denied('anonymous cannot set prices', format($q$select public.set_style_prices(%L::jsonb)$q$, format('[{"style_id":"%s","price":"5"}]', s1)), 'permission denied');

  perform t.admin();
  perform t.ok('deletes and bulk saves are in the audit log',
    (select count(*) from public.audit_logs where action = 'share.deleted') = 2 and (select count(*) from public.audit_logs where action = 'style.prices_bulk_set') = 2);
  raise notice 'ALL SHARE MORE TESTS PASSED';
end $$;
rollback;
