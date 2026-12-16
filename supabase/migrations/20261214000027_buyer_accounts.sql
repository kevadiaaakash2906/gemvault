-- Buyer accounts: a buyer signs up with email and password, and sees the catalogue only after the owner approves them.
-- Buyers have NO role (current_app_role() stays null), so every existing staff policy keeps them out of the ledger.

create table public.buyer_accounts (
  user_id uuid primary key references auth.users (id) on delete cascade,
  show_prices boolean not null default false,
  approved_by uuid references auth.users (id) on delete set null,
  approved_at timestamptz not null default now()
);
alter table public.buyer_accounts enable row level security;
revoke all on public.buyer_accounts from anon, authenticated;
grant select on public.buyer_accounts to authenticated;
create policy buyer_accounts_select on public.buyer_accounts for select to authenticated
  using (user_id = (select auth.uid()) or public.is_owner());

create function public.is_approved_buyer() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.buyer_accounts ba join public.profiles p on p.id = ba.user_id
                 where ba.user_id = (select auth.uid()) and p.is_active)
$$;

create function public.approve_buyer(p_user uuid, p_show_prices boolean default false) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_owner() then raise exception 'Only an owner can approve buyers.' using errcode = '42501'; end if;
  perform 1 from public.profiles where id = p_user;
  if not found then raise exception 'That user does not exist.' using errcode = 'P0002'; end if;
  if exists (select 1 from public.user_roles where user_id = p_user) then raise exception 'That person is on the team, not a buyer.'; end if;
  insert into public.buyer_accounts (user_id, show_prices, approved_by)
  values (p_user, coalesce(p_show_prices, false), (select auth.uid()))
  on conflict (user_id) do update set show_prices = excluded.show_prices, approved_by = excluded.approved_by, approved_at = now();
  perform public.write_audit('buyer_access.approved', 'user', p_user::text, jsonb_build_object('prices', coalesce(p_show_prices, false)));
end $$;

create function public.revoke_buyer(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_owner() then raise exception 'Only an owner can revoke buyers.' using errcode = '42501'; end if;
  delete from public.buyer_accounts where user_id = p_user;
  if not found then raise exception 'That buyer is not approved.' using errcode = 'P0002'; end if;
  perform public.write_audit('buyer_access.revoked', 'user', p_user::text, '{}'::jsonb);
end $$;

-- The same catalogue as a share link, for a logged-in approved buyer. Null for anyone else.
create function public.buyer_catalogue() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare b record; items jsonb;
begin
  select ba.show_prices, p.full_name into b
  from public.buyer_accounts ba join public.profiles p on p.id = ba.user_id
  where ba.user_id = (select auth.uid()) and p.is_active;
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
      'price', case when b.show_prices then sp.list_price end,
      'photo', coalesce(s.photo_path, s.thumb_path)) order by g.title), '[]'::jsonb)
  into items
  from grouped g
  left join public.styles s on g.kind = 'Order' and s.style_key = g.k
  left join public.style_prices sp on sp.style_id = s.id;
  return jsonb_build_object('label', coalesce(b.full_name, 'Catalogue'), 'show_prices', b.show_prices, 'items', items);
end $$;

-- Style photos can now also be read by an approved buyer (as well as while a share link is active).
create or replace function public.share_photo_ok(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select (exists (select 1 from public.share_links where revoked_at is null and (expires_at is null or expires_at > now()))
          or public.is_approved_buyer())
     and exists (select 1 from public.styles s where p_name in (s.photo_path, s.thumb_path))
$$;

revoke execute on function public.is_approved_buyer(), public.approve_buyer(uuid, boolean), public.revoke_buyer(uuid),
  public.buyer_catalogue() from public, anon, authenticated;
grant execute on function public.is_approved_buyer(), public.approve_buyer(uuid, boolean), public.revoke_buyer(uuid),
  public.buyer_catalogue() to authenticated;
