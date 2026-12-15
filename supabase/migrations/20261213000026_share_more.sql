-- Delete switched-off share links, set many style prices at once, and give the public catalogue more piece details.

-- ---------- 1. Delete a link that is switched off or expired ----------
create function public.delete_share_link(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare l record;
begin
  if not public.is_staff_or_owner() then raise exception 'You do not have permission to share the catalogue.' using errcode = '42501'; end if;
  select id, label, revoked_at, expires_at into l from public.share_links where id = p_id for update;
  if not found then raise exception 'That link does not exist.' using errcode = 'P0002'; end if;
  if l.revoked_at is null and (l.expires_at is null or l.expires_at > now()) then
    raise exception 'Switch the link off before deleting it.';
  end if;
  delete from public.share_links where id = p_id;
  perform public.write_audit('share.deleted', 'share_link', p_id::text, jsonb_build_object('label', l.label));
end $$;

-- ---------- 2. Many prices at once (all or nothing). An empty price removes it. ----------
create function public.set_style_prices(p_items jsonb) returns integer
language plpgsql security definer set search_path = '' as $$
declare e jsonb; sid uuid; price numeric; n integer := 0;
begin
  if not public.is_staff_or_owner() then raise exception 'You do not have permission to set prices.' using errcode = '42501'; end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception 'Nothing to save.'; end if;
  if jsonb_array_length(p_items) > 500 then raise exception 'Too many styles at once (500 at most).'; end if;
  for e in select * from jsonb_array_elements(p_items) loop
    sid := (e ->> 'style_id')::uuid;
    price := nullif(btrim(e ->> 'price'), '')::numeric;
    perform 1 from public.styles where id = sid;
    if not found then raise exception 'A style in the list does not exist.' using errcode = 'P0002'; end if;
    if price is null then
      delete from public.style_prices where style_id = sid;
    else
      if price <= 0 then raise exception 'Every price must be above zero.'; end if;
      if price <> round(price, 2) then raise exception 'Prices can have 2 decimals at most.'; end if;
      insert into public.style_prices (style_id, list_price, updated_by) values (sid, price, (select auth.uid()))
      on conflict (style_id) do update set list_price = excluded.list_price, updated_by = excluded.updated_by, updated_at = now();
    end if;
    n := n + 1;
  end loop;
  perform public.write_audit('style.prices_bulk_set', 'style', 'bulk', jsonb_build_object('styles', n));
  return n;
end $$;

-- ---------- 3. The public catalogue now also returns weights, diamond count, colour stone and the date added ----------
create or replace function public.public_catalogue(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare l record; items jsonb;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{36}$' then return null; end if;
  select label, show_prices into l from public.share_links
   where token = p_token and revoked_at is null and (expires_at is null or expires_at > now());
  if not found then return null; end if;
  with piece as (
    select 'Order'::text as kind, upper(btrim(o.style_no)) as k, btrim(o.style_no) as title,
           nullif(btrim(o.jewelry_type), '') as jt, nullif(btrim(o.diamond_shape), '') as shape, o.in_ct,
           o.gross_wt, o.net_wt, o.dia_qty, o.colour_stone, o.created_at
    from public.orders o
    where o.sale_price is null and btrim(o.style_no) <> ''
      and not exists (select 1 from public.order_holds h where h.order_id = o.id)
    union all
    select 'Trading', upper(btrim(t.item)), btrim(t.item), null, null, null, null, null, null, null, t.created_at
    from public.trades t
    where t.sale_price is null and btrim(t.item) <> ''
      and not exists (select 1 from public.trade_holds h where h.trade_id = t.id)
  ), grouped as (-- Delete switched-off share links, set many style prices at once, and give the public catalogue more piece details.

-- ---------- 1. Delete a link that is switched off or expired ----------
create function public.delete_share_link(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare l record;
begin
  if not public.is_staff_or_owner() then raise exception 'You do not have permission to share the catalogue.' using errcode = '42501'; end if;
  select id, label, revoked_at, expires_at into l from public.share_links where id = p_id for update;
  if not found then raise exception 'That link does not exist.' using errcode = 'P0002'; end if;
  if l.revoked_at is null and (l.expires_at is null or l.expires_at > now()) then
    raise exception 'Switch the link off before deleting it.';
  end if;
  delete from public.share_links where id = p_id;
  perform public.write_audit('share.deleted', 'share_link', p_id::text, jsonb_build_object('label', l.label));
end $$;

-- ---------- 2. Many prices at once (all or nothing). An empty price removes it. ----------
create function public.set_style_prices(p_items jsonb) returns integer
language plpgsql security definer set search_path = '' as $$
declare e jsonb; sid uuid; price numeric; n integer := 0;
begin
  if not public.is_staff_or_owner() then raise exception 'You do not have permission to set prices.' using errcode = '42501'; end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception 'Nothing to save.'; end if;
  if jsonb_array_length(p_items) > 500 then raise exception 'Too many styles at once (500 at most).'; end if;
  for e in select * from jsonb_array_elements(p_items) loop
    sid := (e ->> 'style_id')::uuid;
    price := nullif(btrim(e ->> 'price'), '')::numeric;
    perform 1 from public.styles where id = sid;
    if not found then raise exception 'A style in the list does not exist.' using errcode = 'P0002'; end if;
    if price is null then
      delete from public.style_prices where style_id = sid;
    else
      if price <= 0 then raise exception 'Every price must be above zero.'; end if;
      if price <> round(price, 2) then raise exception 'Prices can have 2 decimals at most.'; end if;
      insert into public.style_prices (style_id, list_price, updated_by) values (sid, price, (select auth.uid()))
      on conflict (style_id) do update set list_price = excluded.list_price, updated_by = excluded.updated_by, updated_at = now();
    end if;
    n := n + 1;
  end loop;
  perform public.write_audit('style.prices_bulk_set', 'style', 'bulk', jsonb_build_object('styles', n));
  return n;
end $$;

-- ---------- 3. The public catalogue now also returns weights, diamond count, colour stone and the date added ----------
create or replace function public.public_catalogue(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare l record; items jsonb;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{36}$' then return null; end if;
  select label, show_prices into l from public.share_links
   where token = p_token and revoked_at is null and (expires_at is null or expires_at > now());
  if not found then return null; end if;
  with piece as (
    select 'Order'::text as kind, upper(btrim(o.style_no)) as k, btrim(o.style_no) as title,
           nullif(btrim(o.jewelry_type), '') as jt, nullif(btrim(o.diamond_shape), '') as shape, o.in_ct,
           o.gross_wt, o.net_wt, o.dia_qty, o.colour_stone, o.created_at
    from public.orders o
    where o.sale_price is null and btrim(o.style_no) <> ''
      and not exists (select 1 from public.order_holds h where h.order_id = o.id)
    union all
    select 'Trading', upper(btrim(t.item)), btrim(t.item), null, null, null, null, null, null, null, t.created_at
    from public.trades t
    where t.sale_price is null and btrim(t.item) <> ''
      and not exists (select 1 from public.trade_holds h where h.trade_id = t.id)
  ), grouped as (
    select kind, k, min(title) as title, min(jt) as jt,
           array_remove(array_agg(distinct shape), null) as shapes,
           min(in_ct) filter (where in_ct > 0) as ct_min, max(in_ct) filter (where in_ct > 0) as ct_max,
           min(gross_wt) filter (where gross_wt > 0) as g_min, max(gross_wt) filter (where gross_wt > 0) as g_max,
           min(net_wt) filter (where net_wt > 0) as n_min, max(net_wt) filter (where net_wt > 0) as n_max,
           min(dia_qty) filter (where dia_qty > 0) as d_min, max(dia_qty) filter (where dia_qty > 0) as d_max,
           min(colour_stone) filter (where colour_stone > 0) as c_min, max(colour_stone) filter (where colour_stone > 0) as c_max,
           max(created_at)::date as added,
           count(*)::integer as in_stock
    from piece group by kind, k
  )
  select coalesce(jsonb_agg(jsonb_build_object(
      'title', g.title, 'kind', g.kind, 'type', g.jt, 'shapes', to_jsonb(g.shapes),
      'ct_min', g.ct_min, 'ct_max', g.ct_max, 'in_stock', g.in_stock, 'added', g.added,
      'specs', jsonb_build_object('gross', jsonb_build_array(g.g_min, g.g_max), 'net', jsonb_build_array(g.n_min, g.n_max),
                                  'dia', jsonb_build_array(g.d_min, g.d_max), 'colour', jsonb_build_array(g.c_min, g.c_max)),
      'price', case when l.show_prices then sp.list_price end,
      'photo', coalesce(s.photo_path, s.thumb_path)) order by g.title), '[]'::jsonb)
  into items
  from grouped g
  left join public.styles s on g.kind = 'Order' and s.style_key = g.k
  left join public.style_prices sp on sp.style_id = s.id;
  return jsonb_build_object('label', l.label, 'show_prices', l.show_prices, 'items', items);
end $$;

revoke execute on function public.delete_share_link(uuid), public.set_style_prices(jsonb) from public, anon, authenticated;
grant execute on function public.delete_share_link(uuid), public.set_style_prices(jsonb) to authenticated;
    select kind, k, min(title) as title, min(jt) as jt,
           array_remove(array_agg(distinct shape), null) as shapes,
           min(in_ct) filter (where in_ct > 0) as ct_min, max(in_ct) filter (where in_ct > 0) as ct_max,
           min(gross_wt) filter (where gross_wt > 0) as g_min, max(gross_wt) filter (where gross_wt > 0) as g_max,
           min(net_wt) filter (where net_wt > 0) as n_min, max(net_wt) filter (where net_wt > 0) as n_max,
           min(dia_qty) filter (where dia_qty > 0) as d_min, max(dia_qty) filter (where dia_qty > 0) as d_max,
           min(colour_stone) filter (where colour_stone > 0) as c_min, max(colour_stone) filter (where colour_stone > 0) as c_max,
           max(created_at)::date as added,
           count(*)::integer as in_stock
    from piece group by kind, k
  )
  select coalesce(jsonb_agg(jsonb_build_object(
      'title', g.title, 'kind', g.kind, 'type', g.jt, 'shapes', to_jsonb(g.shapes),
      'ct_min', g.ct_min, 'ct_max', g.ct_max, 'in_stock', g.in_stock, 'added', g.added,
      'specs', jsonb_build_object('gross', jsonb_build_array(g.g_min, g.g_max), 'net', jsonb_build_array(g.n_min, g.n_max),
                                  'dia', jsonb_build_array(g.d_min, g.d_max), 'colour', jsonb_build_array(g.c_min, g.c_max)),
      'price', case when l.show_prices then sp.list_price end,
      'photo', coalesce(s.photo_path, s.thumb_path)) order by g.title), '[]'::jsonb)
  into items
  from grouped g
  left join public.styles s on g.kind = 'Order' and s.style_key = g.k
  left join public.style_prices sp on sp.style_id = s.id;
  return jsonb_build_object('label', l.label, 'show_prices', l.show_prices, 'items', items);
end $$;

revoke execute on function public.delete_share_link(uuid), public.set_style_prices(jsonb) from public, anon, authenticated;
grant execute on function public.delete_share_link(uuid), public.set_style_prices(jsonb) to authenticated;
