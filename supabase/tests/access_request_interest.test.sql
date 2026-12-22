-- What a new buyer asked about: only the owner can read it. Rolled back at the end.
begin;
select t.admin();
update auth.users set raw_user_meta_data = '{"interest":"  Fan Earrings "}'::jsonb where id = '00000000-0000-0000-0000-000000000005';
do $$ begin
  perform t.as_user('00000000-0000-0000-0000-000000000001');
  perform t.ok('the owner sees it, trimmed', (select interest = 'Fan Earrings' from public.access_request_interests() where user_id = '00000000-0000-0000-0000-000000000005'));
  perform t.ok('people who asked about nothing are left out', (select count(*) = 1 from public.access_request_interests()));
  perform t.as_user('00000000-0000-0000-0000-000000000002');
  perform t.ok('staff see nothing', (select count(*) = 0 from public.access_request_interests()));
  perform t.as_user('00000000-0000-0000-0000-000000000005');
  perform t.ok('the buyer sees nothing', (select count(*) = 0 from public.access_request_interests()));
  raise notice 'ALL ACCESS REQUEST INTEREST TESTS PASSED';
end $$;
rollback;
