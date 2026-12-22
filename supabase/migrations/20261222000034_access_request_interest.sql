-- What a new buyer had tapped on the website ("Fan Earrings") when they asked for access, for the Buyer access page.
-- It is saved with the login when they sign up. The person could edit it later, so it is shown as text and never trusted for anything.
create function public.access_request_interests() returns table (user_id uuid, interest text)
language sql stable security definer set search_path = '' as $$
  select u.id, left(btrim(u.raw_user_meta_data ->> 'interest'), 80)
  from auth.users u
  where public.is_owner() and btrim(coalesce(u.raw_user_meta_data ->> 'interest', '')) <> ''
$$;

revoke execute on function public.access_request_interests() from public, anon, authenticated;
grant execute on function public.access_request_interests() to authenticated;
