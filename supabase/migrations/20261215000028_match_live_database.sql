-- Two functions were changed directly in the live database after their migrations ran.
-- This file records those changes so a new database matches the live one. On the live database it changes nothing.
-- Written on 2026-12-17 from the live database.

-- Sellers may also mark a piece as no longer out (was owner and staff only; see 20261109000010_buyers_and_holds.sql).
create or replace function public.clear_order_hold(p_order uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not coalesce(public.current_app_role() in ('owner', 'staff', 'seller'), false) then raise exception 'You do not have permission to do this.' using errcode = '42501'; end if;
  delete from public.order_holds where order_id = p_order;
  if not found then raise exception 'That piece is not marked as out.' using errcode = 'P0002'; end if;
  perform public.write_audit('order.hold_cleared', 'order', p_order::text, '{}'::jsonb);
end $$;

-- Supabase refuses an UPDATE without a WHERE clause, so the single settings row is picked with "where id"
-- (see 20261203000015_invoice_settings.sql).
create or replace function public.save_invoice_settings(p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_staff_or_owner() then raise exception 'You do not have permission to change invoice settings.' using errcode = '42501'; end if;
  update public.invoice_settings set
    seller_name = btrim(p ->> 'seller_name'),
    address = nullif(btrim(p ->> 'address'), ''),
    email = nullif(btrim(p ->> 'email'), ''),
    tax_rate = coalesce(nullif(p ->> 'tax_rate', '')::numeric, 0),
    terms_days = coalesce(nullif(p ->> 'terms_days', '')::integer, 14),
    notes = nullif(btrim(p ->> 'notes'), ''),
    terms = nullif(btrim(p ->> 'terms'), ''),
    updated_by = (select auth.uid()), updated_at = now()
  where id;
  perform public.write_audit('invoice_settings.updated', 'invoice_settings', 'singleton', '{}'::jsonb);
end $$;
