-- Deleting buyer requests: owners only. Rolled back at the end.
begin;
select t.admin();
truncate public.buyer_accounts, public.buyer_requests;

do $$
declare
  owner_id uuid := '00000000-0000-0000-0000-000000000001';
  staff_id uuid := '00000000-0000-0000-0000-000000000002';
  buyer    uuid := '00000000-0000-0000-0000-000000000005';
  rid uuid; keep uuid;
begin
  perform t.as_user(owner_id);
  perform public.approve_buyer(buyer, false);

  perform t.as_user(buyer);
  rid := public.submit_buyer_request('enquiry', '[{"title":"DR1"}]');
  keep := public.submit_buyer_request('hold', '[{"title":"DR2"}]');
  perform t.denied('a buyer cannot delete a request, even their own', format($q$select public.delete_buyer_request(%L)$q$, rid), 'Only an owner');

  perform t.as_user(staff_id);
  perform t.denied('staff cannot delete a request', format($q$select public.delete_buyer_request(%L)$q$, rid), 'Only an owner');

  perform t.as_anon();
  perform t.denied('anonymous cannot delete a request', format($q$select public.delete_buyer_request(%L)$q$, rid), 'permission denied');

  perform t.as_user(owner_id);
  perform public.delete_buyer_request(rid);
  perform t.ok('the owner deletes one request and the other stays',
    (select count(*) from public.buyer_request_list()) = 1 and (select id from public.buyer_request_list()) = keep);
  perform t.denied('deleting it again says it is gone', format($q$select public.delete_buyer_request(%L)$q$, rid), 'does not exist');

  perform t.as_user(buyer);
  perform t.ok('the buyer no longer sees the deleted request', (select count(*) from public.buyer_requests) = 1);

  perform t.admin();
  perform t.ok('the delete is in the audit log', (select count(*) from public.audit_logs where action = 'buyer_request.deleted' and entity_id = rid::text) = 1);
  raise notice 'ALL DELETE BUYER REQUEST TESTS PASSED';
end $$;
rollback;
