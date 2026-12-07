-- P-Vinere staff: sees and changes only P-Vinere pieces. Run after 20261208000020_pv_staff_role.sql.

create function public.is_pv_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.user_roles ur join public.profiles p on p.id = ur.user_id
                 where ur.user_id = (select auth.uid()) and p.is_active and ur.role = 'pv_staff')
$$;

-- Inside save_p_order only, a P-Vinere staff member counts as staff (a switch that lasts for that one call).
create or replace function public.current_app_role() returns public.app_role
language sql stable security definer set search_path = '' as $$
  select case when ur.role = 'pv_staff' and coalesce(current_setting('app.pv_ok', true), '') = '1' then 'staff'::public.app_role else ur.role end
  from public.user_roles ur join public.profiles p on p.id = ur.user_id
  where ur.user_id = (select auth.uid()) and p.is_active
$$;

create function public.pv_order_ok(p_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.orders where id = p_id and company = 'pvinere')
$$;

-- A memo is visible when it holds a P-Vinere piece (sold, or out on that memo number).
create function public.pv_can_see_memo(p_id uuid, p_no text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.orders o where o.memo_id = p_id and o.company = 'pvinere')
      or exists (select 1 from public.order_holds h join public.orders o on o.id = h.order_id where h.memo_no = p_no and o.company = 'pvinere')
$$;

create function public.pv_can_see_buyer(p_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.memos m where m.buyer_id = p_id and public.pv_can_see_memo(m.id, m.memo_no))
$$;

-- P-Vinere staff may add and edit P-Vinere pieces (same rules as owner and staff).
create or replace function public.save_p_order(p jsonb, p_cost jsonb default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare oid uuid := nullif(p ->> 'id', '')::uuid; typed text := nullif(btrim(p ->> 'sr_no'), ''); n integer; pvs boolean := public.is_pv_staff();
begin
  if not (public.is_staff_or_owner() or pvs) then raise exception 'You do not have permission to edit orders.' using errcode = '42501'; end if;
  if oid is not null then
    if not exists (select 1 from public.orders where id = oid and company = 'pvinere') then raise exception 'That is not a P-Vinere piece.'; end if;
    if pvs then perform set_config('app.pv_ok', '1', true); end if;
    oid := public.save_order(p, p_cost);
    if pvs then perform set_config('app.pv_ok', '', true); end if;
    return oid;
  end if;
  if typed is not null and typed !~ '^[1-9][0-9]{0,5}$' then raise exception 'Sr. No.: a whole number, for example 12.'; end if;
  perform pg_advisory_xact_lock(hashtext('pvinere-sr-no'));
  if pvs then perform set_config('app.pv_ok', '1', true); end if;
  oid := public.save_order(p - 'sr_no', p_cost);
  if typed is not null then
    n := typed::integer;
    if exists (select 1 from public.orders where company = 'pvinere' and sr_no = n) then
      raise exception 'Sr. No. % is already used by %. The next free number is %.', n,
        (select style_no from public.orders where company = 'pvinere' and sr_no = n),
        (select coalesce(max(sr_no), 0) + 1 from public.orders where company = 'pvinere');
    end if;
  else
    select coalesce(max(sr_no), 0) + 1 into n from public.orders where company = 'pvinere';
  end if;
  update public.orders set company = 'pvinere', sr_no = n where id = oid;
  if pvs then perform set_config('app.pv_ok', '', true); end if;
  return oid;
end $$;

-- Stock value per company; P-Vinere staff get nothing for the main company.
create or replace function public.live_stock_value_company(p_company text) returns numeric
language plpgsql stable security definer set search_path = '' as $$
declare gr numeric; ur numeric; v numeric;
begin
  if public.current_app_role() is null then return 0; end if;
  if public.is_pv_staff() and p_company <> 'pvinere' then return 0; end if;
  select gold_rate, usd_rate into gr, ur from public.business_settings;
  select coalesce(sum(case when o.net_wt is not null and o.multiplier is not null then
      round(round(round(o.net_wt * o.multiplier * gr) + c.diam_amount
        + case when c.labor_amount = c.l_charges and round(o.net_wt * c.l_charges) <> c.l_charges then c.l_charges else round(o.net_wt * c.l_charges) end) / ur, 2)
    else c.usd_cost end), 0) into v
  from public.orders o join public.order_costs c on c.order_id = o.id
  where o.sale_price is null and o.company = p_company;
  return v;
end $$;

-- ---------- Write guards: a P-Vinere staff member cannot change anything outside P-Vinere pieces ----------
create function public.pv_write_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if public.is_pv_staff() and coalesce(current_setting('app.pv_ok', true), '') <> '1' then
    raise exception 'You do not have permission to change this.' using errcode = '42501';
  end if;
  if TG_OP = 'DELETE' then return old; end if;
  return new;
end $$;

create function public.pv_orders_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare bad boolean := false; oid uuid;
begin
  if public.is_pv_staff() and coalesce(current_setting('app.pv_ok', true), '') <> '1' then
    if TG_TABLE_NAME = 'orders' then
      if TG_OP in ('UPDATE', 'DELETE') and old.company <> 'pvinere' then bad := true; end if;
      if TG_OP in ('INSERT', 'UPDATE') and new.company <> 'pvinere' then bad := true; end if;
    else
      oid := case when TG_OP = 'DELETE' then old.order_id else new.order_id end;
      if not exists (select 1 from public.orders where id = oid and company = 'pvinere') then bad := true; end if;
    end if;
    if bad then raise exception 'You do not have permission to change this.' using errcode = '42501'; end if;
  end if;
  if TG_OP = 'DELETE' then return old; end if;
  return new;
end $$;

create trigger pv_guard before insert or update or delete on public.orders for each row execute function public.pv_orders_guard();
create trigger pv_guard before insert or update or delete on public.order_costs for each row execute function public.pv_orders_guard();
create trigger pv_guard before insert or update or delete on public.order_holds for each row execute function public.pv_orders_guard();
create trigger pv_guard before update on public.business_settings for each row execute function public.pv_write_guard();

-- ---------- Tables a P-Vinere staff member must never read or write ----------
do $$
declare tbl text;
begin
  foreach tbl in array array['trades', 'trade_costs', 'trade_holds', 'expenses', 'payments', 'returns', 'money_transfers', 'invoice_settings'] loop
    if not (select relrowsecurity from pg_class where oid = ('public.' || tbl)::regclass) then
      execute format('alter table public.%I enable row level security', tbl);
      execute format('create policy pv_compat_select on public.%I for select to authenticated using (public.current_app_role() is not null)', tbl);
    end if;
    execute format('create policy pv_deny on public.%I as restrictive for select to authenticated using (not (select public.is_pv_staff()))', tbl);
    execute format('create trigger pv_guard before insert or update or delete on public.%I for each row execute function public.pv_write_guard()', tbl);
  end loop;
end $$;

-- ---------- Tables where they see only their own company ----------
create policy pv_orders_read on public.orders for select to authenticated using ((select public.is_pv_staff()) and company = 'pvinere');
create policy pv_orders_only on public.orders as restrictive for select to authenticated using (not (select public.is_pv_staff()) or company = 'pvinere');

create policy pv_costs_read on public.order_costs for select to authenticated using ((select public.is_pv_staff()) and public.pv_order_ok(order_id));
create policy pv_costs_only on public.order_costs as restrictive for select to authenticated using (not (select public.is_pv_staff()) or public.pv_order_ok(order_id));

create policy pv_holds_read on public.order_holds for select to authenticated using ((select public.is_pv_staff()) and public.pv_order_ok(order_id));
create policy pv_holds_only on public.order_holds as restrictive for select to authenticated using (not (select public.is_pv_staff()) or public.pv_order_ok(order_id));

create policy pv_memos_read on public.memos for select to authenticated using ((select public.is_pv_staff()) and public.pv_can_see_memo(id, memo_no));
create policy pv_memos_only on public.memos as restrictive for select to authenticated using (not (select public.is_pv_staff()) or public.pv_can_see_memo(id, memo_no));

create policy pv_buyers_read on public.buyers for select to authenticated using ((select public.is_pv_staff()) and public.pv_can_see_buyer(id));
create policy pv_buyers_only on public.buyers as restrictive for select to authenticated using (not (select public.is_pv_staff()) or public.pv_can_see_buyer(id));

-- Shared, not transactions: the style catalogue and its photos, and the rates the cost form needs.
create policy pv_styles_read on public.styles for select to authenticated using ((select public.is_pv_staff()));
create policy pv_rates_read on public.business_settings for select to authenticated using ((select public.is_pv_staff()));
create policy pv_style_photos_read on storage.objects for select to authenticated using (bucket_id = 'style-photos' and (select public.is_pv_staff()));

-- ---------- Permissions ----------
revoke execute on function public.is_pv_staff(), public.pv_order_ok(uuid), public.pv_can_see_memo(uuid, text), public.pv_can_see_buyer(uuid),
  public.pv_write_guard(), public.pv_orders_guard() from public, anon, authenticated;
grant execute on function public.is_pv_staff(), public.pv_order_ok(uuid), public.pv_can_see_memo(uuid, text), public.pv_can_see_buyer(uuid) to authenticated;
