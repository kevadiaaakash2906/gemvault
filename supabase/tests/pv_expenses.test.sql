-- P-Vinere staff expense log. Clean slate inside a transaction that is rolled back.
begin;
select t.admin();
truncate public.expenses;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-000000000006', 'pv@x.com');
insert into public.user_roles (user_id, role) values ('00000000-0000-0000-0000-000000000006', 'pv_staff');

do $$
declare
  owner_id uuid := '00000000-0000-0000-0000-000000000001';
  staff_id uuid := '00000000-0000-0000-0000-000000000002';
  seller_id uuid := '00000000-0000-0000-0000-000000000003';
  pv_id uuid := '00000000-0000-0000-0000-000000000006';
  nobody uuid := '00000000-0000-0000-0000-0000000000ff';
  e1 uuid; e2 uuid;
begin
  perform t.as_user(pv_id);
  e1 := public.add_pv_expense('{"expense_date":"2026-12-01","description":"Courier to Mumbai","amount":"150.50","notes":"DTDC"}'::jsonb);
  e2 := public.add_pv_expense('{"expense_date":"2026-12-02","description":"Delivery charges","amount":"80"}'::jsonb);
  perform t.ok('P-Vinere staff can log expenses and read them back', (select count(*) from public.pv_expenses) = 2
    and (select amount_inr = 150.50 and sr_no = 1 and notes = 'DTDC' from public.pv_expenses where id = e1));
  perform t.denied('zero is refused', $q$select public.add_pv_expense('{"expense_date":"2026-12-01","description":"x","amount":"0"}'::jsonb)$q$, 'check constraint');
  perform t.denied('a negative amount is refused', $q$select public.add_pv_expense('{"expense_date":"2026-12-01","description":"x","amount":"-5"}'::jsonb)$q$, 'check constraint');
  perform t.denied('an empty description is refused', $q$select public.add_pv_expense('{"expense_date":"2026-12-01","description":" ","amount":"5"}'::jsonb)$q$, 'check constraint');
  perform t.denied('cannot write the table directly', $q$insert into public.pv_expenses (expense_date, description, amount_inr) values (current_date, 'x', 1)$q$, 'permission denied');
  perform t.denied('cannot edit directly', $q$update public.pv_expenses set amount_inr = 1$q$, 'permission denied');
  perform public.delete_pv_expense(e2);
  perform t.ok('can delete one', (select count(*) from public.pv_expenses) = 1);
  perform t.denied('cannot delete one that is gone', format($q$select public.delete_pv_expense(%L)$q$, e2), 'does not exist');

  -- nobody else sees or touches them
  perform t.as_user(owner_id);
  perform t.ok('the owner sees none', (select count(*) from public.pv_expenses) = 0);
  perform t.denied('the owner cannot add', $q$select public.add_pv_expense('{"expense_date":"2026-12-01","description":"x","amount":"5"}'::jsonb)$q$, 'Only P-Vinere');
  perform t.denied('the owner cannot delete', format($q$select public.delete_pv_expense(%L)$q$, e1), 'Only P-Vinere');
  perform t.ok('they are in no calculation: main expenses and monthly profit stay empty',
    (select count(*) from public.expenses) = 0 and (select coalesce(sum(expenses), 0) from public.monthly_profit) = 0);
  perform t.as_user(staff_id);
  perform t.ok('staff see none', (select count(*) from public.pv_expenses) = 0);
  perform t.denied('staff cannot add', $q$select public.add_pv_expense('{"expense_date":"2026-12-01","description":"x","amount":"5"}'::jsonb)$q$, 'Only P-Vinere');
  perform t.as_user(seller_id);
  perform t.ok('sellers see none', (select count(*) from public.pv_expenses) = 0);
  perform t.denied('sellers cannot add', $q$select public.add_pv_expense('{"expense_date":"2026-12-01","description":"x","amount":"5"}'::jsonb)$q$, 'Only P-Vinere');
  perform t.as_user(nobody);
  perform t.ok('someone with no role sees none', (select count(*) from public.pv_expenses) = 0);
  perform t.denied('and cannot add', $q$select public.add_pv_expense('{"expense_date":"2026-12-01","description":"x","amount":"5"}'::jsonb)$q$, 'Only P-Vinere');
  perform t.as_anon();
  perform t.denied('anonymous cannot read', $q$select * from public.pv_expenses$q$, 'permission denied');
  perform t.denied('anonymous cannot add', $q$select public.add_pv_expense('{"expense_date":"2026-12-01","description":"x","amount":"5"}'::jsonb)$q$, 'permission denied');

  perform t.admin();
  perform t.ok('adds and deletes are in the audit log', (select count(*) from public.audit_logs where action = 'pv_expense.created') = 2
    and exists (select 1 from public.audit_logs where action = 'pv_expense.deleted' and details ->> 'description' = 'Delivery charges'));
  raise notice 'ALL PV EXPENSE TESTS PASSED';
end $$;
rollback;
