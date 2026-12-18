-- Private pieces: the owner can keep individual pieces (Vinere, P-Vinere, ADORNET or Trading) out of the buyer
-- catalogue and share links. The team still sees them everywhere else. Only an owner can change the setting.

alter table public.orders add column catalogue_hidden boolean not null default false;
alter table public.trades add column catalogue_hidden boolean not null default false;

-- The owner marks pieces private (p_hidden = true) or shows them again. p_kind is 'order' (any company) or 'trade'.
create function public.set_catalogue_hidden(p_kind text, p_ids uuid[], p_hidden boolean) returns integer
language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  if not public.is_owner() then raise exception 'Only an owner can make pieces private.' using errcode = '42501'; end if;
  if p_kind is null or p_kind not in ('order', 'trade') then raise exception 'Unknown kind of piece.'; end if;
  if p_hidden is null then raise exception 'Say whether the pieces are private.'; end if;
  if p_ids is null or cardinality(p_ids) = 0 then raise exception 'Choose at least one piece.'; end if;
  if cardinality(p_ids) > 500 then raise exception 'Too many pieces at once (500 at most).'; end if;
  if p_kind = 'order' then
    update public.orders set catalogue_hidden = p_hidden where id = any (p_ids) and catalogue_hidden is distinct from p_hidden;
  else
    update public.trades set catalogue_hidden = p_hidden where id = any (p_ids) and catalogue_hidden is distinct from p_hidden;
  end if;
  get diagnostics n = row_count;
  perform public.write_audit(case when p_hidden then 'catalogue.hidden' else 'catalogue.shown' end, p_kind, 'bulk',
                             jsonb_build_object('pieces', n, 'ids', to_jsonb(p_ids)));
  return n;
end $$;

-- The catalogue list, as in 20261219000031, but private pieces are left out completely: they are not counted,
-- do not describe a design, and a design whose pieces are all private does not appear at all.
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

-- Extra photos and videos per style. Buyers and share links now get them only for designs that have at least one
-- piece that is not private, so a private design's style number never reaches them. The team still gets every style.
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
    group by s.style_key
  ) g;
  return res;
end $$;

revoke execute on function public.set_catalogue_hidden(text, uuid[], boolean) from public, anon, authenticated;
grant execute on function public.set_catalogue_hidden(text, uuid[], boolean) to authenticated;
