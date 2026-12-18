-- Buyer portal: (1) requests from approved buyers (enquiries, holds, memos), (2) a buyer login linked to its
-- ledger buyer, so the buyer can see their own memos and payments, (3) more photos and videos per style.
-- Additive: existing tables keep their data. Two functions are replaced with wider versions:
-- share_photo_ok (also allows the new style photos and videos) and delete_style (also returns their file paths).

-- ---------- 1. Requests from buyers ----------
create table public.buyer_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('enquiry', 'hold', 'memo')),
  -- A copy of the designs asked about: [{"title": "R-101", "kind": "Order", "qty": 1}, ...]
  items jsonb not null check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) between 1 and 50),
  note text check (char_length(note) <= 1000),
  status text not null default 'new' check (status in ('new', 'done', 'declined')),
  staff_note text check (char_length(staff_note) <= 500),
  handled_by uuid references auth.users (id) on delete set null,
  handled_at timestamptz,
  created_at timestamptz not null default now()
);
create index buyer_requests_user_idx on public.buyer_requests (user_id, created_at desc);
create index buyer_requests_status_idx on public.buyer_requests (status, created_at desc);
alter table public.buyer_requests enable row level security;
revoke all on public.buyer_requests from anon, authenticated;
grant select on public.buyer_requests to authenticated;
-- A buyer sees their own requests; owners and staff see all of them. Changes go through the functions below.
create policy buyer_requests_select on public.buyer_requests for select to authenticated
  using (user_id = (select auth.uid()) or public.is_staff_or_owner());

create function public.submit_buyer_request(p_kind text, p_items jsonb, p_note text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare clean jsonb; rid uuid; n integer;
begin
  if not public.is_approved_buyer() then
    raise exception 'Only approved buyers can send requests.' using errcode = '42501';
  end if;
  if p_kind is null or p_kind not in ('enquiry', 'hold', 'memo') then raise exception 'Choose what you would like us to do.'; end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' then raise exception 'Add at least one design to your list.'; end if;
  if char_length(coalesce(p_note, '')) > 1000 then raise exception 'The note is too long (1000 characters at most).'; end if;

  select count(*) into n from public.buyer_requests
   where user_id = (select auth.uid()) and created_at > now() - interval '1 day';
  if n >= 20 then raise exception 'You have sent many requests today. Please contact us directly.'; end if;

  -- Keep only well-formed designs, one line per design, with a quantity of 1 to 99.
  select jsonb_agg(jsonb_build_object('title', title, 'kind', kind, 'qty', qty) order by title)
    into clean
  from (
    select distinct on (kind, upper(title)) title, kind, qty
    from (
      select btrim(e ->> 'title') as title,
             case when e ->> 'kind' = 'Trading' then 'Trading' else 'Order' end as kind,
             least(greatest(coalesce(case when (e ->> 'qty') ~ '^[0-9]{1,3}$' then (e ->> 'qty')::integer end, 1), 1), 99) as qty
      from jsonb_array_elements(p_items) e
      where jsonb_typeof(e) = 'object'
    ) x
    where char_length(coalesce(title, '')) between 1 and 200
    order by kind, upper(title), qty desc
  ) y;
  n := coalesce(jsonb_array_length(clean), 0);
  if n = 0 then raise exception 'Add at least one design to your list.'; end if;
  if n > 50 then raise exception 'A request can list up to 50 designs.'; end if;

  insert into public.buyer_requests (user_id, kind, items, note)
  values ((select auth.uid()), p_kind, clean, nullif(btrim(p_note), ''))
  returning id into rid;
  perform public.write_audit('buyer_request.created', 'buyer_request', rid::text, jsonb_build_object('kind', p_kind, 'designs', n));
  return rid;
end $$;

create function public.set_buyer_request_status(p_id uuid, p_status text, p_staff_note text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_staff_or_owner() then raise exception 'You do not have permission to do this.' using errcode = '42501'; end if;
  if p_status is null or p_status not in ('new', 'done', 'declined') then raise exception 'Unknown status.'; end if;
  if char_length(coalesce(p_staff_note, '')) > 500 then raise exception 'The reply is too long (500 characters at most).'; end if;
  update public.buyer_requests
     set status = p_status,
         staff_note = nullif(btrim(p_staff_note), ''),
         handled_by = case when p_status = 'new' then null else (select auth.uid()) end,
         handled_at = case when p_status = 'new' then null else now() end
   where id = p_id;
  if not found then raise exception 'That request does not exist.' using errcode = 'P0002'; end if;
  perform public.write_audit('buyer_request.' || p_status, 'buyer_request', p_id::text, '{}'::jsonb);
end $$;

-- ---------- 2. A buyer login linked to its ledger buyer ----------
alter table public.buyer_accounts add column buyer_id uuid references public.buyers (id) on delete set null;

-- The owner says which ledger buyer a login belongs to (null removes the link). Several logins may share one buyer.
create function public.link_buyer_account(p_user uuid, p_buyer uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_owner() then raise exception 'Only an owner can link buyer accounts.' using errcode = '42501'; end if;
  if p_buyer is not null and not exists (select 1 from public.buyers where id = p_buyer) then
    raise exception 'That buyer does not exist.' using errcode = 'P0002';
  end if;
  update public.buyer_accounts set buyer_id = p_buyer where user_id = p_user;
  if not found then raise exception 'Approve this buyer first.' using errcode = 'P0002'; end if;
  perform public.write_audit('buyer_access.linked', 'user', p_user::text, jsonb_build_object('buyer_id', p_buyer));
end $$;

-- Owners and staff: every request with who sent it (staff cannot read other people's profiles directly).
create function public.buyer_request_list(p_status text default null) returns table (
  id uuid, kind text, items jsonb, note text, status text, staff_note text, created_at timestamptz, handled_at timestamptz,
  email text, full_name text, buyer_name text, handled_by_name text
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_staff_or_owner() then raise exception 'You do not have permission to do this.' using errcode = '42501'; end if;
  return query
    select r.id, r.kind, r.items, r.note, r.status, r.staff_note, r.created_at, r.handled_at,
           p.email, p.full_name, b.name, coalesce(h.full_name, h.email)
    from public.buyer_requests r
    join public.profiles p on p.id = r.user_id
    left join public.buyer_accounts ba on ba.user_id = r.user_id
    left join public.buyers b on b.id = ba.buyer_id
    left join public.profiles h on h.id = r.handled_by
    where p_status is null or r.status = p_status
    order by r.created_at desc
    limit 500;
end $$;

-- A signed-in, approved buyer's own account: their memos (with the pieces on each), payments, and pieces
-- out with them that are not billed yet. Null for anyone else. Costs and other buyers never appear.
create function public.my_account() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare bid uuid; bname text; memos jsonb; pays jsonb; outp jsonb; tot record;
begin
  if not public.is_approved_buyer() then return null; end if;
  select ba.buyer_id, b.name into bid, bname
  from public.buyer_accounts ba left join public.buyers b on b.id = ba.buyer_id
  where ba.user_id = (select auth.uid());
  if bid is null then return jsonb_build_object('linked', false); end if;

  select coalesce(jsonb_agg(jsonb_build_object(
           'memo_no', ms.memo_no, 'date', ms.created_at::date, 'pieces', ms.pieces,
           'total', ms.total_bill, 'paid', ms.total_paid, 'balance', ms.balance, 'status', ms.payment_status,
           'items', (
             select coalesce(jsonb_agg(jsonb_build_object('label', x.label, 'type', x.jt, 'price', x.sale_price, 'sold', x.date_sold)
                                       order by x.date_sold nulls last, x.label), '[]'::jsonb)
             from (select btrim(o.style_no) as label, o.jewelry_type as jt, o.sale_price, o.date_sold from public.orders o where o.memo_id = ms.id
                   union all
                   select btrim(t.item), null, t.sale_price, t.date_sold from public.trades t where t.memo_id = ms.id) x))
         order by ms.created_at desc), '[]'::jsonb)
    into memos
  from public.memo_summary ms join public.memos m on m.id = ms.id
  where m.buyer_id = bid and ms.total_bill > 0;

  select coalesce(sum(ms.total_bill), 0) as billed, coalesce(sum(ms.total_paid), 0) as paid, coalesce(sum(ms.balance), 0) as balance
    into tot
  from public.memo_summary ms join public.memos m on m.id = ms.id
  where m.buyer_id = bid;

  select coalesce(jsonb_agg(jsonb_build_object('memo_no', m.memo_no, 'paid_on', p.paid_on, 'amount', p.amount)
                            order by p.paid_on desc, p.created_at desc), '[]'::jsonb)
    into pays
  from public.payments p join public.memos m on m.id = p.memo_id
  where m.buyer_id = bid and p.voided_at is null;

  select coalesce(jsonb_agg(jsonb_build_object('label', h.label, 'since', h.held_since, 'memo_no', h.memo_no)
                            order by h.held_since desc, h.label), '[]'::jsonb)
    into outp
  from public.held_pieces h join public.memos m on m.id = h.memo_id
  where m.buyer_id = bid;

  return jsonb_build_object('linked', true, 'buyer', bname,
    'billed', tot.billed, 'paid', tot.paid, 'balance', tot.balance,
    'memos', memos, 'payments', pays, 'out', outp);
end $$;

-- ---------- 3. More photos and videos for each style ----------
create table public.style_media (
  id uuid primary key default gen_random_uuid(),
  style_id uuid not null references public.styles (id) on delete cascade,
  kind text not null check (kind in ('photo', 'video')),
  path text not null check (char_length(path) between 1 and 200),
  thumb_path text check (char_length(thumb_path) <= 200),
  position integer not null default 0,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  check (kind = 'video' or thumb_path is not null)
);
create index style_media_style_idx on public.style_media (style_id, position, created_at);
alter table public.style_media enable row level security;
revoke all on public.style_media from anon, authenticated;
grant select on public.style_media to authenticated;
create policy style_media_select on public.style_media for select to authenticated using (public.is_staff_or_owner());

create function public.add_style_media(p_style uuid, p_kind text, p_path text, p_thumb text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare mid uuid; n integer;
begin
  if not public.is_staff_or_owner() then raise exception 'You do not have permission to edit styles.' using errcode = '42501'; end if;
  if p_kind is null or p_kind not in ('photo', 'video') then raise exception 'Unknown kind of file.'; end if;
  if p_path is null or p_path not like p_style::text || '/%' or (p_thumb is not null and p_thumb not like p_style::text || '/%') then
    raise exception 'Files must belong to this style.';
  end if;
  if p_kind = 'photo' and p_thumb is null then raise exception 'A photo needs its small picture too.'; end if;
  perform 1 from public.styles where id = p_style for update;
  if not found then raise exception 'That style does not exist.' using errcode = 'P0002'; end if;
  select count(*) into n from public.style_media where style_id = p_style;
  if n >= 12 then raise exception 'A style can have up to 12 extra photos and videos. Remove one first.'; end if;
  insert into public.style_media (style_id, kind, path, thumb_path, position, created_by)
  values (p_style, p_kind, p_path, p_thumb, n, (select auth.uid()))
  returning id into mid;
  perform public.write_audit('style.media_added', 'style', p_style::text, jsonb_build_object('kind', p_kind));
  return mid;
end $$;

-- Returns the file paths so the website can remove the files.
create function public.delete_style_media(p_id uuid) returns text[]
language plpgsql security definer set search_path = '' as $$
declare m public.style_media;
begin
  if not public.is_staff_or_owner() then raise exception 'You do not have permission to edit styles.' using errcode = '42501'; end if;
  delete from public.style_media where id = p_id returning * into m;
  if not found then raise exception 'That file does not exist.' using errcode = 'P0002'; end if;
  perform public.write_audit('style.media_deleted', 'style', m.style_id::text, jsonb_build_object('kind', m.kind));
  return array_remove(array[m.path, m.thumb_path], null);
end $$;

-- Deleting a style also returns its extra photos and videos, so the website can remove those files too.
create or replace function public.delete_style(p_style uuid) returns text[]
language plpgsql security definer set search_path = '' as $$
declare s public.styles; extra text[];
begin
  if not public.is_owner() then raise exception 'Only an owner can delete a style.' using errcode = '42501'; end if;
  select * into s from public.styles where id = p_style for update;
  if not found then raise exception 'That style does not exist.' using errcode = 'P0002'; end if;
  if exists (select 1 from public.orders where upper(btrim(style_no)) = s.style_key) then
    raise exception 'This style is used by orders and cannot be deleted.';
  end if;
  select coalesce(array_agg(p), '{}') into extra
  from (select path as p from public.style_media where style_id = p_style
        union all select thumb_path from public.style_media where style_id = p_style and thumb_path is not null) x;
  delete from public.styles where id = p_style;
  perform public.write_audit('style.deleted', 'style', p_style::text, to_jsonb(s));
  return array[s.photo_path, s.thumb_path] || extra;
end $$;

-- Extra photos and videos per style key, for whoever may see the catalogue: owners and staff, approved buyers,
-- or anyone holding an active share link (p_token). Null for anyone else.
create function public.style_gallery(p_token text default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare res jsonb;
begin
  if not (public.is_staff_or_owner() or public.is_approved_buyer()
          or coalesce(p_token ~ '^[0-9a-f]{36}$' and exists (select 1 from public.share_links where token = p_token and revoked_at is null
                                                               and (expires_at is null or expires_at > now())), false)) then
    return null;
  end if;
  select coalesce(jsonb_object_agg(k, media), '{}'::jsonb) into res
  from (
    select s.style_key as k,
           jsonb_agg(jsonb_build_object('kind', m.kind, 'path', m.path, 'thumb', m.thumb_path) order by m.position, m.created_at) as media
    from public.style_media m join public.styles s on s.id = m.style_id
    group by s.style_key
  ) g;
  return res;
end $$;

-- Style photos and the new photos and videos can be read by approved buyers and while a share link is active.
create or replace function public.share_photo_ok(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select (exists (select 1 from public.share_links where revoked_at is null and (expires_at is null or expires_at > now()))
          or public.is_approved_buyer())
     and (exists (select 1 from public.styles s where p_name in (s.photo_path, s.thumb_path))
          or exists (select 1 from public.style_media m where p_name in (m.path, m.thumb_path)))
$$;

-- Private video storage, like the photos: owners and staff upload; buyers and share links can only watch.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('style-videos', 'style-videos', false, 52428800, array['video/mp4', 'video/webm', 'video/quicktime'])
on conflict (id) do nothing;
create policy style_videos_select on storage.objects for select to authenticated
  using (bucket_id = 'style-videos' and public.is_staff_or_owner());
create policy style_videos_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'style-videos' and public.is_staff_or_owner());
create policy style_videos_delete on storage.objects for delete to authenticated
  using (bucket_id = 'style-videos' and public.is_staff_or_owner());
create policy share_videos_select on storage.objects for select to anon, authenticated
  using (bucket_id = 'style-videos' and public.share_photo_ok(name));

-- ---------- 4. Function permissions ----------
revoke execute on function public.submit_buyer_request(text, jsonb, text), public.set_buyer_request_status(uuid, text, text),
  public.link_buyer_account(uuid, uuid), public.buyer_request_list(text), public.my_account(),
  public.add_style_media(uuid, text, text, text), public.delete_style_media(uuid), public.style_gallery(text)
  from public, anon, authenticated;
grant execute on function public.submit_buyer_request(text, jsonb, text), public.set_buyer_request_status(uuid, text, text),
  public.link_buyer_account(uuid, uuid), public.buyer_request_list(text), public.my_account(),
  public.add_style_media(uuid, text, text, text), public.delete_style_media(uuid) to authenticated;
grant execute on function public.style_gallery(text) to anon, authenticated;
