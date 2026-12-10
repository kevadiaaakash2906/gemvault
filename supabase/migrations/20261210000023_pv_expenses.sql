-- P-Vinere staff log their own expenses (for example delivery charges, in rupees).
-- Only P-Vinere staff can read or add them. They are not part of any total, profit or report.
create sequence public.pv_expenses_sr_seq;

create table public.pv_expenses (
  id uuid primary key default gen_random_uuid(),
  sr_no integer not null unique default nextval('public.pv_expenses_sr_seq'),
  expense_date date not null,
  description text not null check (char_length(btrim(description)) between 1 and 200),
  amount_inr numeric(14,2) not null check (amount_inr > 0),
  notes text check (char_length(notes) <= 300),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.pv_expenses enable row level security;
revoke all on public.pv_expenses from anon, authenticated;
grant select on public.pv_expenses to authenticated;
create policy pv_expenses_select on public.pv_expenses for select to authenticated
  using ((select public.is_pv_staff()));

create function public.add_pv_expense(p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare eid uuid;
begin
  if not public.is_pv_staff() then
    raise exception 'Only P-Vinere staff can log these expenses.' using errcode = '42501';
  end if;
  insert into public.pv_expenses (expense_date, description, amount_inr, notes, created_by)
  values ((p ->> 'expense_date')::date, btrim(p ->> 'description'), (p ->> 'amount')::numeric,
          nullif(btrim(p ->> 'notes'), ''), (select auth.uid()))
  returning id into eid;
  perform public.write_audit('pv_expense.created', 'pv_expense', eid::text, jsonb_build_object('amount_inr', p ->> 'amount'));
  return eid;
end $$;

create function public.delete_pv_expense(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare snap jsonb;
begin
  if not public.is_pv_staff() then
    raise exception 'Only P-Vinere staff can delete these expenses.' using errcode = '42501';
  end if;
  select to_jsonb(e) into snap from public.pv_expenses e where id = p_id for update;
  if snap is null then raise exception 'That expense does not exist.' using errcode = 'P0002'; end if;
  delete from public.pv_expenses where id = p_id;
  perform public.write_audit('pv_expense.deleted', 'pv_expense', p_id::text, snap);
end $$;

revoke execute on function public.add_pv_expense(jsonb), public.delete_pv_expense(uuid) from public, anon, authenticated;
grant execute on function public.add_pv_expense(jsonb), public.delete_pv_expense(uuid) to authenticated;
