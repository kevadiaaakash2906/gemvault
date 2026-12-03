-- Invoice details shown on every invoice. Everyone with a role can read them; only owner and staff can change them.
create table public.invoice_settings (
  id boolean primary key default true check (id),
  seller_name text not null default 'VINÈRE Jewellery' check (char_length(btrim(seller_name)) between 1 and 120),
  address text check (char_length(address) <= 300),
  email text check (char_length(email) <= 120),
  tax_rate numeric(5,2) not null default 0 check (tax_rate between 0 and 100),
  terms_days integer not null default 14 check (terms_days between 0 and 365),
  notes text check (char_length(notes) <= 500),
  terms text check (char_length(terms) <= 500),
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);
insert into public.invoice_settings (notes) values ('Thank you for your business!');

alter table public.invoice_settings enable row level security;
revoke all on public.invoice_settings from anon, authenticated;
grant select on public.invoice_settings to authenticated;
create policy invoice_settings_select on public.invoice_settings for select to authenticated
  using (public.current_app_role() is not null);

create function public.save_invoice_settings(p jsonb) returns void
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
    updated_by = (select auth.uid()), updated_at = now();
  perform public.write_audit('invoice_settings.updated', 'invoice_settings', 'singleton', '{}'::jsonb);
end $$;

revoke execute on function public.save_invoice_settings(jsonb) from public, anon, authenticated;
grant execute on function public.save_invoice_settings(jsonb) to authenticated;
