-- Style photos and videos open only for an approved buyer, or for a visitor whose own share link is active, and only for
-- designs that are in the catalogue. Before this, one active link opened every style's files, private pieces included.
-- Run AFTER the new website files are online: the catalogue page then sends its link's token in the x-share-token header.
-- Run earlier, share links show no photos until the new files are online. Changes none of your data.

create or replace function public.share_photo_ok(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select (public.is_approved_buyer()
          or exists (select 1 from public.share_links
                     where token = nullif(current_setting('request.headers', true), '')::jsonb ->> 'x-share-token'
                       and revoked_at is null and (expires_at is null or expires_at > now())))
     and exists (
       select 1 from public.styles s
       where s.id in (select x.id from public.styles x where p_name in (x.photo_path, x.thumb_path)
                      union all select m.style_id from public.style_media m where p_name in (m.path, m.thumb_path))
         -- The same designs as catalogue_items() and style_gallery(): a piece that is not private, or made to order with no piece at all.
         and (exists (select 1 from public.orders o
                      where upper(btrim(o.style_no)) = s.style_key and btrim(o.style_no) <> '' and not o.catalogue_hidden)
              or (exists (select 1 from public.made_to_order mo where mo.style_id = s.id)
                  and not exists (select 1 from public.orders o where upper(btrim(o.style_no)) = s.style_key))))
$$;
