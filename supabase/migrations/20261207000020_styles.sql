-- Styles: one record per style number, with its type, shape and photo. Orders show their style's photo.
--
-- REBUILT: no file for this was ever committed, and the setup guide does not name one, so its original
-- name and date are unknown. It was rebuilt on 2026-12-17 from the live database and dated to run just
-- before 20261208000021_pv_staff_access.sql, the first migration that needs it.

-- ---------- 1. The styles list ----------
create table public.styles (
  id uuid primary key default gen_random_uuid(),
  style_no text not null check (char_length(btrim(style_no)) >= 1 and char_length(btrim(style_no)) <= 120),
  style_key text generated always as (upper(btrim(style_no))) stored,
  jewelry_type text check (char_length(jewelry_type) <= 40),
  diamond_shape text check (char_length(diamond_shape) <= 60),
  photo_path text check (char_length(photo_path) <= 200),
  thumb_path text check (char_length(thumb_path) <= 200),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index styles_key_unique on public.styles (style_key);
create trigger styles_updated_at before update on public.styles for each row execute function public.set_updated_at();
alter table public.styles enable row level security;
revoke all on public.styles from anon, authenticated;
grant select on public.styles to authenticated;
create policy styles_select on public.styles for select to authenticated using (public.is_staff_or_owner());

-- ---------- 2. Every new style number on an order gets a style record ----------
create or replace function public.orders_ensure_style() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.styles (style_no, jewelry_type, diamond_shape, created_by)
  values (btrim(new.style_no), new.jewelry_type, new.diamond_shape, new.created_by)
  on conflict (style_key) do nothing;
  return new;
end $$;
revoke execute on function public.orders_ensure_style() from public, anon, authenticated;
create trigger orders_ensure_style after insert or update of style_no on public.orders
  for each row execute function public.orders_ensure_style();

-- ---------- 3. Add, edit, photo, delete ----------
create or replace function public.save_style(p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare sid uuid := nullif(p ->> 'id', '')::uuid;
begin
  if not public.is_staff_or_owner() then raise exception 'You do not have permission to edit styles.' using errcode = '42501'; end if;
  if sid is null then
    insert into public.styles (style_no, jewelry_type, diamond_shape, created_by)
    values (btrim(p ->> 'style_no'), nullif(btrim(p ->> 'jewelry_type'), ''), nullif(btrim(p ->> 'diamond_shape'), ''), (select auth.uid()))
    returning id into sid;
    perform public.write_audit('style.created', 'style', sid::text, jsonb_build_object('style_no', p ->> 'style_no'));
  else
    -- The style number itself never changes, so orders keep finding their style.
    update public.styles set jewelry_type = nullif(btrim(p ->> 'jewelry_type'), ''), diamond_shape = nullif(btrim(p ->> 'diamond_shape'), '')
    where id = sid;
    if not found then raise exception 'That style does not exist.' using errcode = 'P0002'; end if;
    perform public.write_audit('style.updated', 'style', sid::text, '{}'::jsonb);
  end if;
  return sid;
end $$;

-- Returns the old photo paths so the website can remove those files.
create or replace function public.set_style_photo(p_style uuid, p_photo text, p_thumb text) returns text[]
language plpgsql security definer set search_path = '' as $$
declare old_photo text; old_thumb text;
begin
  if not public.is_staff_or_owner() then raise exception 'You do not have permission to edit styles.' using errcode = '42501'; end if;
  if p_photo is null or p_thumb is null or p_photo not like p_style::text || '/%' or p_thumb not like p_style::text || '/%' then
    raise exception 'Photo files must belong to this style.';
  end if;
  select photo_path, thumb_path into old_photo, old_thumb from public.styles where id = p_style for update;
  if not found then raise exception 'That style does not exist.' using errcode = 'P0002'; end if;
  update public.styles set photo_path = p_photo, thumb_path = p_thumb where id = p_style;
  perform public.write_audit('style.photo_set', 'style', p_style::text, '{}'::jsonb);
  return array[old_photo, old_thumb];
end $$;

create or replace function public.delete_style(p_style uuid) returns text[]
language plpgsql security definer set search_path = '' as $$
declare s public.styles;
begin
  if not public.is_owner() then raise exception 'Only an owner can delete a style.' using errcode = '42501'; end if;
  select * into s from public.styles where id = p_style for update;
  if not found then raise exception 'That style does not exist.' using errcode = 'P0002'; end if;
  if exists (select 1 from public.orders where upper(btrim(style_no)) = s.style_key) then
    raise exception 'This style is used by orders and cannot be deleted.';
  end if;
  delete from public.styles where id = p_style;
  perform public.write_audit('style.deleted', 'style', p_style::text, to_jsonb(s));
  return array[s.photo_path, s.thumb_path];
end $$;

revoke execute on function public.save_style(jsonb), public.set_style_photo(uuid, text, text), public.delete_style(uuid) from public, anon, authenticated;
grant execute on function public.save_style(jsonb), public.set_style_photo(uuid, text, text), public.delete_style(uuid) to authenticated;

-- ---------- 4. Style list with how many orders use each style ----------
create view public.style_overview with (security_invoker = true) as
 SELECT id,
    style_no,
    style_key,
    jewelry_type,
    diamond_shape,
    photo_path,
    thumb_path,
    created_by,
    created_at,
    updated_at,
    (( SELECT count(*) AS count
           FROM public.orders o
          WHERE (upper(btrim(o.style_no)) = s.style_key)))::integer AS orders_count
   FROM public.styles s;
revoke all on public.style_overview from anon, authenticated;
grant select on public.style_overview to authenticated;

-- ---------- 5. Orders list shows the style's thumbnail ----------
create or replace view public.order_overview with (security_invoker = true) as
 SELECT o.id,
    o.sr_no,
    o.customer,
    o.style_no,
    o.jewelry_type,
    o.diamond_shape,
    o.order_date,
    o.gross_wt,
    o.dia_qty,
    o.in_ct,
    o.colour_stone,
    o.net_wt,
    o.multiplier,
    o.pg_wt,
    o.memo_id,
    o.sale_price,
    o.date_sold,
    o.created_by,
    o.created_at,
    o.updated_at,
    ms.memo_no,
    ms.buyer AS sold_to,
    ms.total_paid AS memo_paid,
    ms.balance AS memo_balance,
        CASE
            WHEN (o.sale_price IS NULL) THEN 'Not Sold'::text
            ELSE ms.payment_status
        END AS payment_status,
    st.thumb_path AS style_thumb_path
   FROM ((public.orders o
     LEFT JOIN public.memo_summary ms ON ((ms.id = o.memo_id)))
     LEFT JOIN public.styles st ON ((st.style_key = upper(btrim(o.style_no)))));

-- ---------- 6. Private photo storage (staff and owners only) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('style-photos', 'style-photos', false, 4194304, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
create policy style_photos_select on storage.objects for select to authenticated
  using (bucket_id = 'style-photos' and public.is_staff_or_owner());
create policy style_photos_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'style-photos' and public.is_staff_or_owner());
create policy style_photos_delete on storage.objects for delete to authenticated
  using (bucket_id = 'style-photos' and public.is_staff_or_owner());
