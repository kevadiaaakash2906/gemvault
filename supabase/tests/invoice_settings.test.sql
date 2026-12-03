-- Invoice settings: everyone with a role can read, only owner and staff can change. Rolled back at the end.
begin;
select t.admin();
do $$
declare
  owner_id uuid := '00000000-0000-0000-0000-000000000001';
  staff_id uuid := '00000000-0000-0000-0000-000000000002';
  seller_id uuid := '00000000-0000-0000-0000-000000000003';
begin
  perform t.as_user(seller_id);
  perform t.ok('a seller can read the invoice settings', (select count(*) from public.invoice_settings) = 1);
  perform t.denied('a seller cannot change them', $q$select public.save_invoice_settings('{"seller_name":"X"}'::jsonb)$q$, 'permission');
  perform t.denied('a seller cannot write the table directly', $q$update public.invoice_settings set tax_rate = 5$q$, 'permission denied');

  perform t.as_user(staff_id);
  perform public.save_invoice_settings('{"seller_name":"VINERE LLC","address":"1 Main St\nMiami, FL","email":"a@b.com","tax_rate":"8.5","terms_days":"30","notes":"Thanks","terms":"Wire"}'::jsonb);
  perform t.ok('staff can save the invoice settings', (select seller_name = 'VINERE LLC' and tax_rate = 8.5 and terms_days = 30 and terms = 'Wire' from public.invoice_settings));
  perform t.denied('an empty business name is refused', $q$select public.save_invoice_settings('{"seller_name":" "}'::jsonb)$q$, 'check constraint');
  perform t.denied('tax above 100 is refused', $q$select public.save_invoice_settings('{"seller_name":"X","tax_rate":"150"}'::jsonb)$q$, 'check constraint');
  perform t.denied('more than 365 days is refused', $q$select public.save_invoice_settings('{"seller_name":"X","terms_days":"400"}'::jsonb)$q$, 'check constraint');
  perform t.ok('refused attempts changed nothing', (select seller_name = 'VINERE LLC' and tax_rate = 8.5 from public.invoice_settings));

  perform t.as_user(owner_id);
  perform public.save_invoice_settings('{"seller_name":"VINERE INC","tax_rate":"","terms_days":""}'::jsonb);
  perform t.ok('the owner can save, and empty tax and days fall back to 0 and 14', (select seller_name = 'VINERE INC' and tax_rate = 0 and terms_days = 14 and address is null from public.invoice_settings));

  perform t.as_user('00000000-0000-0000-0000-0000000000ff');
  perform t.ok('someone with no role sees nothing', (select count(*) from public.invoice_settings) = 0);
  perform t.denied('and cannot save', $q$select public.save_invoice_settings('{"seller_name":"X"}'::jsonb)$q$, 'permission');
  perform t.as_anon();
  perform t.denied('anonymous cannot read', $q$select * from public.invoice_settings$q$, 'permission denied');
  perform t.denied('anonymous cannot save', $q$select public.save_invoice_settings('{"seller_name":"X"}'::jsonb)$q$, 'permission denied');

  perform t.admin();
  perform t.ok('each save is in the audit log', (select count(*) from public.audit_logs where action = 'invoice_settings.updated') = 2);
  raise notice 'ALL INVOICE SETTINGS TESTS PASSED';
end $$;
rollback;
