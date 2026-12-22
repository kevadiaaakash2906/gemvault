-- Made-to-order designs: styles buyers can see and ask for although no piece of them is in Orders. They are kept apart
-- from Orders, so stock, costs and profit never count them. A design with stock still shows its stock; when the last
-- piece goes it shows as made to order instead of out of stock.

create table public.made_to_order (
  style_id uuid primary key references public.styles (id) on delete cascade,
  ct_min numeric(10,3) check (ct_min > 0),
  ct_max numeric(10,3) check (ct_max >= ct_min),
  metal text check (char_length(metal) between 1 and 60),
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now(),
  check ((ct_min is null) = (ct_max is null))
);
alter table public.made_to_order enable row level security;
revoke all on public.made_to_order from anon, authenticated;
grant select on public.made_to_order to authenticated;
create policy made_to_order_select on public.made_to_order for select to authenticated using (public.can_view_ledger());

-- Offers a style to buyers as made to order (p_on), with its carat range and gold, or stops offering it.
create function public.set_made_to_order(p_style uuid, p_on boolean, p_ct_min numeric default null, p_ct_max numeric default null, p_metal text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare lo numeric := coalesce(p_ct_min, p_ct_max); hi numeric := coalesce(p_ct_max, p_ct_min);
begin
  if not public.is_staff_or_owner() then raise exception 'You do not have permission to edit styles.' using errcode = '42501'; end if;
  if p_on is null then raise exception 'Say whether the style is made to order.'; end if;
  perform 1 from public.styles where id = p_style;
  if not found then raise exception 'That style does not exist.' using errcode = 'P0002'; end if;
  if not p_on then
    delete from public.made_to_order where style_id = p_style;
  else
    if lo <= 0 then raise exception 'The carat weight must be above zero.'; end if;
    if hi < lo then raise exception 'The second carat weight must not be smaller than the first.'; end if;
    insert into public.made_to_order (style_id, ct_min, ct_max, metal, updated_by)
    values (p_style, lo, hi, nullif(btrim(p_metal), ''), (select auth.uid()))
    on conflict (style_id) do update set ct_min = excluded.ct_min, ct_max = excluded.ct_max, metal = excluded.metal,
      updated_by = excluded.updated_by, updated_at = now();
  end if;
  perform public.write_audit('style.made_to_order', 'style', p_style::text, jsonb_build_object('on', p_on));
end $$;
revoke all on function public.set_made_to_order(uuid, boolean, numeric, numeric, text) from public, anon;
grant execute on function public.set_made_to_order(uuid, boolean, numeric, numeric, text) to authenticated;

-- The catalogue list, as in 20261219000032, with made-to-order designs. A design whose pieces are all private stays private.
create or replace function public.catalogue_items(p_show_prices boolean) returns jsonb
language sql stable security definer set search_path = '' as $$
  with piece as (
    select 'Order'::text as kind, upper(btrim(o.style_no)) as k, btrim(o.style_no) as title,
           nullif(btrim(o.jewelry_type), '') as jt, nullif(btrim(o.diamond_shape), '') as shape, o.in_ct,
           o.gross_wt, o.net_wt, o.dia_qty, o.colour_stone, o.created_at,
           (o.sale_price is null and not exists (select 1 from public.order_holds h where h.order_id = o.id)) as avail
    from public.orders o
    where btrim(o.style_no) <> '' and not o.catalogue_hidden
    union all
    select 'Trading', upper(btrim(t.item)), btrim(t.item), null, null, null, null, null, null, null, t.created_at, true
    from public.trades t
    where t.sale_price is null and btrim(t.item) <> '' and not t.catalogue_hidden
      and not exists (select 1 from public.trade_holds h where h.trade_id = t.id)
    union all
    -- Made-to-order designs with no piece in Orders, once they have a photo. One line per end of the carat range.
    select 'Order', s.style_key, btrim(s.style_no), nullif(btrim(s.jewelry_type), ''), nullif(btrim(s.diamond_shape), ''), v.ct,
           null, null, null, null, null, false
    from public.made_to_order m join public.styles s on s.id = m.style_id cross join lateral (values (m.ct_min), (m.ct_max)) v (ct)
    where s.photo_path is not null
      and not exists (select 1 from public.orders o where upper(btrim(o.style_no)) = s.style_key)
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
      'made_to_order', m.style_id is not null, 'metal', m.metal,
      'specs', jsonb_build_object('gross', jsonb_build_array(g.g_min, g.g_max), 'net', jsonb_build_array(g.n_min, g.n_max),
                                  'dia', jsonb_build_array(g.d_min, g.d_max), 'colour', jsonb_build_array(g.c_min, g.c_max)),
      'price', case when p_show_prices then sp.list_price end,
      'photo', coalesce(s.photo_path, s.thumb_path)) order by g.title), '[]'::jsonb)
  from grouped g
  left join public.styles s on g.kind = 'Order' and s.style_key = g.k
  left join public.style_prices sp on sp.style_id = s.id
  left join public.made_to_order m on m.style_id = s.id
$$;

-- Extra photos and videos, as in 20261219000032, now for made-to-order designs too.
create or replace function public.style_gallery(p_token text default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare res jsonb; team boolean := public.is_staff_or_owner();
begin
  if not (team or public.is_approved_buyer()
          or coalesce(p_token ~ '^[0-9a-f]{36}$' and exists (select 1 from public.share_links where token = p_token and revoked_at is null
                                                               and (expires_at is null or expires_at > now())), false)) then
    return null;
  end if;
  select coalesce(jsonb_object_agg(k, media), '{}'::jsonb) into res
  from (
    select s.style_key as k,
           jsonb_agg(jsonb_build_object('kind', m.kind, 'path', m.path, 'thumb', m.thumb_path) order by m.position, m.created_at) as media
    from public.style_media m join public.styles s on s.id = m.style_id
    where team or exists (select 1 from public.orders o
                          where upper(btrim(o.style_no)) = s.style_key and btrim(o.style_no) <> '' and not o.catalogue_hidden)
       or (exists (select 1 from public.made_to_order mo where mo.style_id = s.id)
           and not exists (select 1 from public.orders o where upper(btrim(o.style_no)) = s.style_key))
    group by s.style_key
  ) g;
  return res;
end $$;
