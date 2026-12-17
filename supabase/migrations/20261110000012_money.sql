-- Money ledger: a seller records money sent to a staff member; it is logged once the staff member accepts it.
--
-- REBUILT: the original file was never committed. This version was rebuilt on 2026-12-17 from the
-- live database, so it holds the objects as they are today rather than as first written.

-- ---------- 1. Transfers ----------
create table public.money_transfers (
  id uuid primary key default gen_random_uuid(),
  seq bigint generated always as identity,
  from_user uuid not null references auth.users (id) on delete restrict,
  from_name text not null,
  to_user uuid not null references auth.users (id) on delete restrict,
  to_name text not null,
  amount numeric(14,2) not null check (amount > 0 and amount <= 10000000),
  sent_on date not null default current_date,
  note text check (char_length(note) <= 200),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected', 'cancelled', 'reversed')),
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  resolved_by uuid references auth.users (id) on delete set null,
  resolved_at timestamptz,
  resolved_note text check (char_length(resolved_note) <= 300),
  check (from_user <> to_user)
);
create index money_transfers_from_idx on public.money_transfers (from_user, status);
create index money_transfers_to_idx on public.money_transfers (to_user, status);
create index money_transfers_created_idx on public.money_transfers (created_at desc);
alter table public.money_transfers enable row level security;
revoke all on public.money_transfers from anon, authenticated;
grant select on public.money_transfers to authenticated;
-- Each person sees the transfers they sent or received; the owner sees all of them.
create policy money_transfers_select on public.money_transfers for select to authenticated
  using (public.current_app_role() is not null
         and (from_user = (select auth.uid()) or to_user = (select auth.uid()) or public.is_owner()));

-- ---------- 2. Who money can be sent to ----------
create or replace function public.money_recipients() returns table (user_id uuid, name text)
language sql stable security definer set search_path = '' as $$
  select ur.user_id, coalesce(nullif(btrim(p.full_name), ''), p.email)
  from public.user_roles ur join public.profiles p on p.id = ur.user_id
  where ur.role = 'staff' and p.is_active and public.current_app_role() is not null
  order by 2
$$;

-- ---------- 3. Send, accept, reject, cancel, reverse ----------
create or replace function public.send_money(p_to uuid, p_amount numeric, p_sent_on date default null, p_note text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  my_name text; to_nm text; v_on date := coalesce(p_sent_on, current_date); v_note text := nullif(btrim(coalesce(p_note, '')), ''); v_id uuid;
begin
  if public.current_app_role() is distinct from 'seller' then raise exception 'Only a seller can send money.' using errcode = '42501'; end if;
  select coalesce(nullif(btrim(p.full_name), ''), p.email) into my_name from public.profiles p where p.id = me;
  select coalesce(nullif(btrim(p.full_name), ''), p.email) into to_nm
    from public.user_roles ur join public.profiles p on p.id = ur.user_id
    where ur.user_id = p_to and ur.role = 'staff' and p.is_active;
  if to_nm is null then raise exception 'Choose an active staff member to send the money to.'; end if;
  if p_amount is null or p_amount <= 0 then raise exception 'The amount must be more than zero.'; end if;
  if p_amount > 10000000 then raise exception 'That amount is too large. Check it.'; end if;
  if p_amount <> round(p_amount, 2) then raise exception 'Enter the amount with at most 2 decimals.'; end if;
  if v_on > current_date then raise exception 'The date cannot be in the future.'; end if;
  if v_on < current_date - 366 then raise exception 'The date is more than a year ago. Check it.'; end if;
  if v_note is not null and char_length(v_note) > 200 then raise exception 'The note is too long (200 characters at most).'; end if;
  -- the same transfer sent twice within a minute is almost certainly a double tap
  if exists (select 1 from public.money_transfers where from_user = me and to_user = p_to and amount = p_amount and sent_on = v_on
             and status = 'pending' and created_at > now() - interval '1 minute') then
    raise exception 'The same transfer was just sent. Refresh the page to see it.';
  end if;
  insert into public.money_transfers (from_user, from_name, to_user, to_name, amount, sent_on, note)
  values (me, my_name, p_to, to_nm, p_amount, v_on, v_note) returning id into v_id;
  perform public.write_audit('money.sent', 'money', v_id::text, jsonb_build_object('amount', p_amount, 'to', to_nm, 'sent_on', v_on));
  return v_id;
end $$;

create or replace function public.accept_money(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.money_transfers%rowtype;
begin
  if public.current_app_role() is null then raise exception 'You do not have access.' using errcode = '42501'; end if;
  select * into r from public.money_transfers where id = p_id for update;
  if not found then raise exception 'That transfer does not exist.' using errcode = 'P0002'; end if;
  if r.to_user is distinct from (select auth.uid()) then raise exception 'Only % can accept this transfer.', r.to_name using errcode = '42501'; end if;
  if r.status <> 'pending' then raise exception 'This transfer is already %.', r.status; end if;
  update public.money_transfers set status = 'accepted', accepted_at = now(), resolved_by = (select auth.uid()), resolved_at = now() where id = p_id;
  perform public.write_audit('money.accepted', 'money', p_id::text, jsonb_build_object('amount', r.amount, 'from', r.from_name, 'to', r.to_name));
end $$;

create or replace function public.reject_money(p_id uuid, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.money_transfers%rowtype; why text := btrim(coalesce(p_reason, ''));
begin
  if public.current_app_role() is null then raise exception 'You do not have access.' using errcode = '42501'; end if;
  if char_length(why) < 3 then raise exception 'Give a short reason (for example: not received).'; end if;
  if char_length(why) > 300 then raise exception 'The reason is too long (300 characters at most).'; end if;
  select * into r from public.money_transfers where id = p_id for update;
  if not found then raise exception 'That transfer does not exist.' using errcode = 'P0002'; end if;
  if r.to_user is distinct from (select auth.uid()) then raise exception 'Only % can reject this transfer.', r.to_name using errcode = '42501'; end if;
  if r.status <> 'pending' then raise exception 'This transfer is already %.', r.status; end if;
  update public.money_transfers set status = 'rejected', resolved_by = (select auth.uid()), resolved_at = now(), resolved_note = why where id = p_id;
  perform public.write_audit('money.rejected', 'money', p_id::text, jsonb_build_object('amount', r.amount, 'reason', why));
end $$;

create or replace function public.cancel_money(p_id uuid, p_reason text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.money_transfers%rowtype; me uuid := (select auth.uid()); why text := nullif(btrim(coalesce(p_reason, '')), '');
begin
  if public.current_app_role() is null then raise exception 'You do not have access.' using errcode = '42501'; end if;
  select * into r from public.money_transfers where id = p_id for update;
  if not found then raise exception 'That transfer does not exist.' using errcode = 'P0002'; end if;
  if r.from_user is distinct from me and not public.is_owner() then raise exception 'Only the sender or the owner can cancel this transfer.' using errcode = '42501'; end if;
  if r.from_user is distinct from me and (why is null or char_length(why) < 3) then raise exception 'Give a short reason.'; end if;
  if why is not null and char_length(why) > 300 then raise exception 'The reason is too long (300 characters at most).'; end if;
  if r.status <> 'pending' then raise exception 'This transfer is already %, so it cannot be cancelled.', r.status; end if;
  update public.money_transfers set status = 'cancelled', resolved_by = me, resolved_at = now(), resolved_note = why where id = p_id;
  perform public.write_audit('money.cancelled', 'money', p_id::text, jsonb_build_object('amount', r.amount, 'reason', why));
end $$;

create or replace function public.reverse_money(p_id uuid, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.money_transfers%rowtype; why text := btrim(coalesce(p_reason, ''));
begin
  if not public.is_owner() then raise exception 'Only the owner can reverse a logged transfer.' using errcode = '42501'; end if;
  if char_length(why) < 3 then raise exception 'Give a short reason.'; end if;
  if char_length(why) > 300 then raise exception 'The reason is too long (300 characters at most).'; end if;
  select * into r from public.money_transfers where id = p_id for update;
  if not found then raise exception 'That transfer does not exist.' using errcode = 'P0002'; end if;
  if r.status <> 'accepted' then raise exception 'Only a logged (accepted) transfer can be reversed. This one is %.', r.status; end if;
  update public.money_transfers set status = 'reversed', resolved_by = (select auth.uid()), resolved_at = now(), resolved_note = why where id = p_id;
  perform public.write_audit('money.reversed', 'money', p_id::text, jsonb_build_object('amount', r.amount, 'reason', why));
end $$;

-- ---------- 4. Totals ----------
create view public.money_balances with (security_invoker = true) as
 SELECT from_user,
    from_name,
    to_user,
    to_name,
    COALESCE(sum(amount) FILTER (WHERE (status = 'accepted'::text)), (0)::numeric) AS logged_total,
    count(*) FILTER (WHERE (status = 'accepted'::text)) AS logged_count,
    COALESCE(sum(amount) FILTER (WHERE (status = 'pending'::text)), (0)::numeric) AS pending_total,
    count(*) FILTER (WHERE (status = 'pending'::text)) AS pending_count,
    max(accepted_at) AS last_logged_at
   FROM public.money_transfers
  GROUP BY from_user, from_name, to_user, to_name;

create view public.money_summary with (security_invoker = true) as
 SELECT COALESCE(sum(amount) FILTER (WHERE (status = 'accepted'::text)), (0)::numeric) AS logged_total,
    count(*) FILTER (WHERE (status = 'accepted'::text)) AS logged_count,
    COALESCE(sum(amount) FILTER (WHERE (status = 'pending'::text)), (0)::numeric) AS pending_total,
    count(*) FILTER (WHERE (status = 'pending'::text)) AS pending_count
   FROM public.money_transfers;

revoke all on public.money_balances, public.money_summary from anon, authenticated;
grant select on public.money_balances, public.money_summary to authenticated;

revoke execute on function public.money_recipients(), public.send_money(uuid, numeric, date, text), public.accept_money(uuid),
  public.reject_money(uuid, text), public.cancel_money(uuid, text), public.reverse_money(uuid, text) from public, anon, authenticated;
grant execute on function public.money_recipients(), public.send_money(uuid, numeric, date, text), public.accept_money(uuid),
  public.reject_money(uuid, text), public.cancel_money(uuid, text), public.reverse_money(uuid, text) to authenticated;
