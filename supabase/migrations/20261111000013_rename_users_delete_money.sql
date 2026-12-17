-- The owner can rename people (the money ledger follows the new name) and delete a transfer from the ledger.
--
-- REBUILT: the original file was never committed. This version was rebuilt on 2026-12-17 from the
-- live database, so it holds the objects as they are today rather than as first written.

-- People no longer set their own display name; the owner does it with rename_user() below.
-- (20261022000001_core_auth_roles.sql allowed updating full_name and phone; phone stays allowed.)
revoke update (full_name) on public.profiles from authenticated;

create or replace function public.rename_user(target uuid, new_name text) returns void
language plpgsql security definer set search_path = '' as $$
declare old_name text; mail text; nm text := nullif(btrim(coalesce(new_name, '')), '');
begin
  if not public.is_owner() then raise exception 'Only an owner can rename people.' using errcode = '42501'; end if;
  if nm is not null and char_length(nm) > 60 then raise exception 'The name is too long (60 characters at most).'; end if;
  select full_name, email into old_name, mail from public.profiles where id = target;
  if not found then raise exception 'That user does not exist.' using errcode = 'P0002'; end if;
  if nm is not null and exists (select 1 from public.profiles where id <> target and lower(btrim(coalesce(full_name, ''))) = lower(nm)) then
    raise exception 'Someone else already has the name "%". Use a different name.', nm;
  end if;
  update public.profiles set full_name = nm where id = target;
  -- the money ledger keeps the names as they were when each transfer was made; keep them in step with the new name
  update public.money_transfers set from_name = coalesce(nm, mail) where from_user = target;
  update public.money_transfers set to_name = coalesce(nm, mail) where to_user = target;
  perform public.write_audit('user.renamed', 'user', target::text, jsonb_build_object('from', old_name, 'to', nm));
end $$;

create or replace function public.delete_money(p_id uuid, p_password text) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.money_transfers%rowtype;
begin
  if not public.is_owner() then raise exception 'Only the owner can delete a transfer from the ledger.' using errcode = '42501'; end if;
  perform public.assert_my_password(p_password);
  select * into r from public.money_transfers where id = p_id for update;
  if not found then raise exception 'That transfer does not exist.' using errcode = 'P0002'; end if;
  delete from public.money_transfers where id = p_id;
  perform public.write_audit('money.deleted', 'money', p_id::text, to_jsonb(r));
end $$;

revoke execute on function public.rename_user(uuid, text), public.delete_money(uuid, text) from public, anon, authenticated;
grant execute on function public.rename_user(uuid, text), public.delete_money(uuid, text) to authenticated;
