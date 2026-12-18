-- The buyer catalogue and share links now also list designs from Orders whose pieces are all sold or out with
-- customers, with in_stock = 0, so a buyer can still ask about them. The catalogue hides them unless the buyer
-- ticks "Show out of stock". Trading items are listed only while available, as before.
-- Both functions now build their list in one place, catalogue_items(), so they cannot drift apart.

create function public.catalogue_items(p_show_prices boolean) returns jsonb
language sql stable security definer set search_path = '' as $$
  with piece as (
    select 'Order'::text as kind, upper(btrim(o.style_no)) as k, btrim(o.style_no) as title,
           nullif(btrim(o.jewelry_type), '') as jt, nullif(btrim(o.diamond_shape), '') as shape, o.in_ct,
           o.gross_wt, o.net_wt, o.dia_qty, o.colour_stone, o.created_at,
           (o.sale_price is null and not exists (select 1 from public.order_holds h where h.order_id = o.id)) as avail
    from public.orders o
    where btrim(o.style_no) <> ''
    union all
    select 'Trading', upper(btrim(t.item)), btrim(t.item), null, null, null, null, null, null, null, t.created_at, true
    from public.trades t
    where t.sale_price is null and btrim(t.item) <> ''
      and not exists (select 1 from public.trade_holds h where h.trade_id = t.id)
  ), marked as (
    -- Details come from the pieces still available; a design with none left is described by all its pieces.
    select p.*, p.avail or not bool_or(p.avail) over (partition by p.kind, p.k) as describes
    from piece p
  ), grouped as (
    select kind, k, min(title) as title, min(jt) filter (where describes) as jt,
           array_remove(array_agg(distinct shape) filter (where describes), null) as shapes,
           min(in_ct) filter (where describes and in_ct > 0) as ct_min, max(in_ct) filter (where describes and in_ct > 0) as ct_max,
           min(gross_wt) filter (where describes and gross_wt > 0) as g_min, max(gross_wt) filter (where describes and gross_wt > 0) as g_max,
           min(net_wt) filter (where describes and net_wt > 0) as n_min, max(net_wt) filter (where describes and net_wt > 0) as n_max,
           min(dia_qty) filter (where describes and dia_qty > 0) as d_min, max(dia_qty) filter (where describes and dia_qty > 0) as d_max,
           min(colour_stone) filter (where describes and colour_stone > 0) as c_min, max(colour_stone) filter (where describes and colour_stone > 0) as c_max,
           max(created_at) filter (where describes)::date as added,
           (count(*) filter (where avail))::integer as in_stock
    from marked group by kind, k
  )
  select coalesce(jsonb_agg(jsonb_build_object(
      'title', g.title, 'kind', g.kind, 'type', g.jt, 'shapes', to_jsonb(g.shapes),
      'ct_min', g.ct_min, 'ct_max', g.ct_max, 'in_stock', g.in_stock, 'added', g.added,
      'specs', jsonb_build_object('gross', jsonb_build_array(g.g_min, g.g_max), 'net', jsonb_build_array(g.n_min, g.n_max),
                                  'dia', jsonb_build_array(g.d_min, g.d_max), 'colour', jsonb_build_array(g.c_min, g.c_max)),
      'price', case when p_show_prices then sp.list_price end,
      'photo', coalesce(s.photo_path, s.thumb_path)) order by g.title), '[]'::jsonb)
  from grouped g
  left join public.styles s on g.kind = 'Order' and s.style_key = g.k
  left join public.style_prices sp on sp.style_id = s.id
$$;

create or replace function public.buyer_catalogue() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare b record;
begin
  select ba.show_prices, p.full_name into b
  from public.buyer_accounts ba join public.profiles p on p.id = ba.user_id
  where ba.user_id = (select auth.uid()) and p.is_active;
  if not found then return null; end if;
  return jsonb_build_object('label', coalesce(b.full_name, 'Catalogue'), 'show_prices', b.show_prices,
                            'items', public.catalogue_items(b.show_prices));
end $$;

create or replace function public.public_catalogue(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare l record;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{36}$' then return null; end if;
  select label, show_prices into l from public.share_links
   where token = p_token and revoked_at is null and (expires_at is null or expires_at > now());
  if not found then return null; end if;
  return jsonb_build_object('label', l.label, 'show_prices', l.show_prices, 'items', public.catalogue_items(l.show_prices));
end $$;

-- Only the two functions above call it: nobody may call it directly (it would skip the approval and link checks).
revoke execute on function public.catalogue_items(boolean) from public, anon, authenticated;
