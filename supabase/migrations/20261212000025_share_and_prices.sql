-- Share the stock catalogue with buyers through private links (no login), and optional list prices per style.
-- The public page can only call public_catalogue(), which returns nothing but style, type, shape, carats, count, price and photo.

-- ---------- 1. List price per style ----------
create table public.style_prices (
  style_id uuid primary key references public.styles (id) on delete cascade,
  list_price numeric(14,2) not null check (list_price > 0),
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);
alter table public.style_prices enable row level security;
revoke all on public.style_prices from anon, authenticated;
grant select on public.style_prices to authenticated;
create policy style_prices_select on public.style_prices for select to authenticated
  using (public.current_app_role() is not null);

create function public.set_style_price(p_style uuid, p_price numeric) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_staff_or_owner() then raise exception 'You do not have permission to set prices.' using errcode = '42501'; end if;
  perform 1 from public.styles where id = p_style;
  if not found then raise exception 'That style does not exist.' using errcode = 'P0002'; end if;
  if p_price is null then
    delete from public.style_prices where style_id = p_style;
  else
    if p_price <= 0 then raise exception 'The price must be above zero.'; end if;
    if p_price <> round(p_price, 2) then raise exception 'The price can have 2 decimals at most.'; end if;
    insert into public.style_prices (style_id, list_price, updated_by) values (p_style, p_price, (select auth.uid()))
    on conflict (style_id) do update set list_price = excluded.list_price, updated_by = excluded.updated_by, updated_at = now();
  end if;
  perform public.write_audit('style.price_set', 'style', p_style::text, jsonb_build_object('price', p_price));
end $$;

-- ---------- 2. Share links ----------
create table public.share_links (
  id uuid primary key default gen_random_uuid(),
  token text not null unique check (token ~ '^[0-9a-f]{36}$'),
  label text not null check (char_length(btrim(label)) between 1 and 80),
  show_prices boolean not null default false,
  expires_at timestamptz,
  revoked_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.share_links enable row level security;
revoke all on public.share_links from anon, authenticated;
grant select on public.share_links to authenticated;
create policy share_links_select on public.share_links for select to authenticated using (public.is_staff_or_owner());

create function public.create_share_link(p_label text, p_show_prices boolean default false, p_days integer default null) returns text
language plpgsql security definer set search_path = '' as $$
declare tok text; lbl text := btrim(p_label); lid uuid;
begin
  if not public.is_staff_or_owner() then raise exception 'You do not have permission to share the catalogue.' using errcode = '42501'; end if;
  if lbl is null or char_length(lbl) not between 1 and 80 then raise exception 'Enter a name for the link (up to 80 characters).'; end if;
  if p_days is not null and p_days not between 1 and 365 then raise exception 'Days: from 1 to 365, or leave empty.'; end if;
  tok := encode(extensions.gen_random_bytes(18), 'hex');
  insert into public.share_links (token, label, show_prices, expires_at, created_by)
  values (tok, lbl, coalesce(p_show_prices, false), case when p_days is null then null else now() + make_interval(days => p_days) end, (select auth.uid()))
  returning id into lid;
  perform public.write_audit('share.created', 'share_link', lid::text, jsonb_build_object('label', lbl, 'prices', coalesce(p_show_prices, false)));
  return tok;
end $$;

create function public.revoke_share_link(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_staff_or_owner() then raise exception 'You do not have permission to share the catalogue.' using errcode = '42501'; end if;
  update public.share_links set revoked_at = now() where id = p_id and revoked_at is null;
  if not found then raise exception 'That link does not exist or is already revoked.' using errcode = 'P0002'; end if;
  perform public.write_audit('share.revoked', 'share_link', p_id::text, '{}'::jsonb);
end $$;

-- ---------- 3. What a buyer's link can read ----------
-- Unsold pieces that are not out with a customer, one row per style (Orders, P-Vinere, ADORNET) or per trading item.
-- Returns null for an unknown, revoked or expired link.
create function public.public_catalogue(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare l record; items jsonb;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{36}$' then return null; end if;
  select label, show_prices into l from public.share_links
   where token = p_token and revoked_at is null and (expires_at is null or expires_at > now());
  if not found then return null; end if;
  with piece as (
    select 'Order'::text as kind, upper(btrim(o.style_no)) as k, btrim(o.style_no) as title,
           nullif(btrim(o.jewelry_type), '') as jt, nullif(btrim(o.diamond_shape), '') as shape, o.in_ct
    from public.orders o
    where o.sale_price is null and btrim(o.style_no) <> ''
      and not exists (select 1 from public.order_holds h where h.order_id = o.id)
    union all
    select 'Trading', upper(btrim(t.item)), btrim(t.item), null, null, null
    from public.trades t
    where t.sale_price is null and btrim(t.item) <> ''
      and not exists (select 1 from public.trade_holds h where h.trade_id = t.id)
  ), grouped as (
    select kind, k, min(title) as title, min(jt) as jt,
           array_remove(array_agg(distinct shape), null) as shapes,
           min(in_ct) filter (where in_ct > 0) as ct_min, max(in_ct) filter (where in_ct > 0) as ct_max,
           count(*)::integer as in_stock
    from piece group by kind, k
  )
  select coalesce(jsonb_agg(jsonb_build_object(
      'title', g.title, 'kind', g.kind, 'type', g.jt, 'shapes', to_jsonb(g.shapes),
      'ct_min', g.ct_min, 'ct_max', g.ct_max, 'in_stock', g.in_stock,
      'price', case when l.show_prices then sp.list_price end,
      'photo', coalesce(s.photo_path, s.thumb_path)) order by g.title), '[]'::jsonb)
  into items
  from grouped g
  left join public.styles s on g.kind = 'Order' and s.style_key = g.k
  left join public.style_prices sp on sp.style_id = s.id;
  return jsonb_build_object('label', l.label, 'show_prices', l.show_prices, 'items', items);
end $$;

-- A photo may be read without login only while some link is active, and only if it is a style photo.
create function public.share_photo_ok(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.share_links where revoked_at is null and (expires_at is null or expires_at > now()))
     and exists (select 1 from public.styles s where p_name in (s.photo_path, s.thumb_path))
$$;
create policy share_photos_select on storage.objects for select to anon, authenticated
  using (bucket_id = 'style-photos' and public.share_photo_ok(name));

-- ---------- 4. Function permissions ----------
revoke execute on function public.set_style_price(uuid, numeric), public.create_share_link(text, boolean, integer),
  public.revoke_share_link(uuid), public.public_catalogue(text), public.share_photo_ok(text) from public, anon, authenticated;
grant execute on function public.set_style_price(uuid, numeric), public.create_share_link(text, boolean, integer),
  public.revoke_share_link(uuid) to authenticated;
grant execute on function public.public_catalogue(text), public.share_photo_ok(text) to anon, authenticated;
