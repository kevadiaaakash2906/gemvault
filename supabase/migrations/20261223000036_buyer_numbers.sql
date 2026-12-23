-- Buyers never see a supplier's style number. A style that comes from a supplier gets our own number (VJ-1001, ...), and
-- everything a buyer opens shows that instead: the catalogue, share links, their account and requests, and our papers.
-- Staff keep working with the real style number and see both.

create sequence public.buyer_no_seq start 1001;
revoke all on sequence public.buyer_no_seq from public, anon, authenticated;
alter table public.styles add column buyer_no text unique check (char_length(buyer_no) between 1 and 40);

create function public.next_buyer_no() returns text
language sql volatile security definer set search_path = '' as $$ select 'VJ-' || nextval('public.buyer_no_seq') $$;

-- A style gets a number when it looks like a supplier code, is ordered through the supplier, or is offered as made to order.
create function public.styles_buyer_no() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.buyer_no is null and btrim(new.style_no) ~* '^(BBR[0-9]{5}|Z?(RG|ER|NK|PD|BR)[0-9]{4})' then
    new.buyer_no := public.next_buyer_no();
  end if;
  return new;
end $$;
create trigger styles_buyer_no before insert on public.styles for each row execute function public.styles_buyer_no();

create function public.supplier_buyer_no() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'made_to_order' then
    update public.styles set buyer_no = public.next_buyer_no() where id = new.style_id and buyer_no is null;
  elsif new.company = 'adornet' then
    update public.styles set buyer_no = public.next_buyer_no() where style_key = upper(btrim(new.style_no)) and buyer_no is null;
  end if;
  return new;
end $$;
create trigger made_to_order_buyer_no after insert on public.made_to_order for each row execute function public.supplier_buyer_no();
-- Runs after orders_ensure_style (triggers fire in name order), so the style is there.
create trigger orders_supplier_buyer_no after insert or update of style_no, company on public.orders for each row execute function public.supplier_buyer_no();

-- What a buyer may read for a style number.
create function public.buyer_label(p_style_no text) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce((select s.buyer_no from public.styles s where s.style_key = upper(btrim(p_style_no))), btrim(p_style_no))
$$;
revoke all on function public.next_buyer_no(), public.styles_buyer_no(), public.supplier_buyer_no(), public.buyer_label(text) from public, anon, authenticated;

-- Number the styles already here.
do $$
declare r record;
begin
  for r in
    select s.id from public.styles s
    where btrim(s.style_no) ~* '^(BBR[0-9]{5}|Z?(RG|ER|NK|PD|BR)[0-9]{4})'
       or exists (select 1 from public.made_to_order m where m.style_id = s.id)
       or exists (select 1 from public.orders o where o.company = 'adornet' and upper(btrim(o.style_no)) = s.style_key)
    order by s.style_key
  loop
    update public.styles set buyer_no = public.next_buyer_no() where id = r.id;
  end loop;
end $$;

-- Requests already sent: the buyer reads these under My requests.
update public.buyer_requests r
   set items = (select jsonb_agg(case when s.buyer_no is null then i.item else jsonb_set(i.item, '{title}', to_jsonb(s.buyer_no)) end order by i.n)
                  from jsonb_array_elements(r.items) with ordinality i (item, n)
                  left join public.styles s on i.item ->> 'kind' = 'Order' and s.style_key = upper(btrim(i.item ->> 'title')))
 where exists (select 1 from jsonb_array_elements(r.items) i join public.styles s on s.style_key = upper(btrim(i ->> 'title'))
                where i ->> 'kind' = 'Order' and s.buyer_no is not null);

-- Orders are counted in one pass: counting them again for every style took longer than the 8 seconds a request may take.
create or replace view public.style_overview with (security_invoker = true) as
 select s.id, s.style_no, s.style_key, s.jewelry_type, s.diamond_shape, s.photo_path, s.thumb_path, s.created_by, s.created_at, s.updated_at,
    coalesce(o.n, 0)::integer as orders_count,
    s.buyer_no
   from public.styles s
   left join (select upper(btrim(style_no)) as k, count(*) as n from public.orders group by 1) o on o.k = s.style_key;

-- The catalogue list, as in 20261222000035, with our number as the title.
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
      'title', coalesce(s.buyer_no, g.title), 'kind', g.kind, 'type', g.jt, 'shapes', to_jsonb(g.shapes),
      'ct_min', g.ct_min, 'ct_max', g.ct_max, 'in_stock', g.in_stock, 'added', g.added,
      'made_to_order', m.style_id is not null, 'metal', m.metal,
      'specs', jsonb_build_object('gross', jsonb_build_array(g.g_min, g.g_max), 'net', jsonb_build_array(g.n_min, g.n_max),
                                  'dia', jsonb_build_array(g.d_min, g.d_max), 'colour', jsonb_build_array(g.c_min, g.c_max)),
      'price', case when p_show_prices then sp.list_price end,
      'photo', coalesce(s.photo_path, s.thumb_path)) order by coalesce(s.buyer_no, g.title)), '[]'::jsonb)
  from grouped g
  left join public.styles s on g.kind = 'Order' and s.style_key = g.k
  left join public.style_prices sp on sp.style_id = s.id
  left join public.made_to_order m on m.style_id = s.id
$$;

-- Extra photos and videos, as in 20261222000035, found by the number the reader knows.
create or replace function public.style_gallery(p_token text default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare res jsonb; team boolean := public.is_staff_or_owner();
begin
  if not (team or public.is_approved_buyer()
          or coalesce(p_token ~ '^[0-9a-f]{36}$' and exists (select 1 from public.share_links where token = p_token and revoked_at is null
                                                               and (expires_at is null or expires_at > now())), false)) then
    return null;
  end if;
  -- Buyers get only the number they know. The team also gets the real style number, which the staff inventory looks up.
  select coalesce(jsonb_object_agg(x.name, g.media), '{}'::jsonb) into res
  from (
    select s.style_key as k, max(s.buyer_no) as buyer_no,
           jsonb_agg(jsonb_build_object('kind', m.kind, 'path', m.path, 'thumb', m.thumb_path) order by m.position, m.created_at) as media
    from public.style_media m join public.styles s on s.id = m.style_id
    where team or exists (select 1 from public.orders o
                          where upper(btrim(o.style_no)) = s.style_key and btrim(o.style_no) <> '' and not o.catalogue_hidden)
       or (exists (select 1 from public.made_to_order mo where mo.style_id = s.id)
           and not exists (select 1 from public.orders o where upper(btrim(o.style_no)) = s.style_key))
    group by s.style_key
  ) g cross join lateral (select coalesce(g.buyer_no, g.k) as name union select g.k where team) x;
  return res;
end $$;

-- The buyer's own account, as in 20261218000029, with our numbers.
create or replace function public.my_account() returns jsonb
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
             from (select public.buyer_label(o.style_no) as label, o.jewelry_type as jt, o.sale_price, o.date_sold from public.orders o where o.memo_id = ms.id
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

  select coalesce(jsonb_agg(jsonb_build_object('label', case when h.kind = 'Order' then public.buyer_label(h.label) else h.label end, 'since', h.held_since, 'memo_no', h.memo_no)
                            order by h.held_since desc, h.sr_no), '[]'::jsonb)
    into outp
  from public.held_pieces h join public.memos m on m.id = h.memo_id
  where m.buyer_id = bid;

  return jsonb_build_object('linked', true, 'buyer', bname,
    'billed', tot.billed, 'paid', tot.paid, 'balance', tot.balance,
    'memos', memos, 'payments', pays, 'out', outp);
end $$;

-- The staff inbox, as in 20261218000029, with the real style number beside ours.
create or replace function public.buyer_request_list(p_status text default null) returns table (
  id uuid, kind text, items jsonb, note text, status text, staff_note text, created_at timestamptz, handled_at timestamptz,
  email text, full_name text, buyer_name text, handled_by_name text
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_staff_or_owner() then raise exception 'You do not have permission to do this.' using errcode = '42501'; end if;
  return query
    select r.id, r.kind,
           (select jsonb_agg(case when s.id is null then i.item else i.item || jsonb_build_object('style_no', s.style_no) end order by i.n)
              from jsonb_array_elements(r.items) with ordinality i (item, n)
              left join public.styles s on i.item ->> 'kind' = 'Order' and s.buyer_no = i.item ->> 'title'),
           r.note, r.status, r.staff_note, r.created_at, r.handled_at,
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
