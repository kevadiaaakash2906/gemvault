-- Lets an owner delete a buyer request for good (for example a test, spam, or a duplicate).
-- Staff can still mark requests done or declined, but cannot delete them. The audit log keeps a note of who deleted what.

create function public.delete_buyer_request(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.buyer_requests;
begin
  if not public.is_owner() then raise exception 'Only an owner can delete buyer requests.' using errcode = '42501'; end if;
  delete from public.buyer_requests where id = p_id returning * into r;
  if not found then raise exception 'That request does not exist.' using errcode = 'P0002'; end if;
  perform public.write_audit('buyer_request.deleted', 'buyer_request', p_id::text,
    jsonb_build_object('kind', r.kind, 'status', r.status, 'user_id', r.user_id, 'designs', jsonb_array_length(r.items)));
end $$;

revoke execute on function public.delete_buyer_request(uuid) from public, anon, authenticated;
grant execute on function public.delete_buyer_request(uuid) to authenticated;
