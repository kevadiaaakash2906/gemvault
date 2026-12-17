-- Returns: take a sold piece back into stock, record any refund, and make the memo totals subtract refunds.
--
-- REBUILT: the original file was never committed. This version was rebuilt on 2026-12-17 from the
-- live database, so it holds the objects as they are today rather than as first written.

-- ---------- 1. The returns list ----------
create table public.returns (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('order', 'trade')),
  piece_id uuid not null,
  sr_no integer not null,
  label text not null,
  buyer_id uuid references public.buyers (id) on delete restrict,
  buyer text not null,
  memo_id uuid not null references public.memos (id) on delete restrict,
  memo_no text not null,
  sale_price numeric(14,2) not null check (sale_price >= 0),
  date_sold date,
  returned_on date not null,
  refund numeric(14,2) not null default 0 check (refund >= 0),
  reason text not null check (char_length(btrim(reason)) >= 3 and char_length(btrim(reason)) <= 300),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index returns_memo_idx on public.returns (memo_id);
create index returns_created_idx on public.returns (created_at desc);
alter table public.returns enable row level security;
revoke all on public.returns from anon, authenticated;
grant select on public.returns to authenticated;
create policy returns_select on public.returns for select to authenticated using (public.can_view_ledger());

-- ---------- 2. A sale can only be taken off a piece through "Return this piece" ----------
create or replace function public.guard_unsell() returns trigger
language plpgsql as $$
begin
  if old.sale_price is not null and new.sale_price is null
     and coalesce(current_setting('gemvault.returning', true), '') <> 'on' then
    raise exception 'To take a sale off a piece, use "Return this piece". It records the return and asks for your password.';
  end if;
  return new;
end $$;
revoke execute on function public.guard_unsell() from public, anon, authenticated;
create trigger orders_guard_unsell before update on public.orders for each row execute function public.guard_unsell();
create trigger trades_guard_unsell before update on public.trades for each row execute function public.guard_unsell();

-- ---------- 3. Memo totals subtract refunds ----------
create or replace view public.memo_summary with (security_invoker = true) as
 SELECT m.id,
    m.memo_no,
    b.name AS buyer,
    m.created_at,
    x.pieces,
    x.bill AS total_bill,
    p.paid AS total_paid,
    (x.bill - p.paid) AS balance,
        CASE
            WHEN (x.bill = (0)::numeric) THEN 'Not Sold'::text
            WHEN (p.paid >= x.bill) THEN 'Paid'::text
            WHEN (p.paid > (0)::numeric) THEN 'Partial'::text
            ELSE 'Unpaid'::text
        END AS payment_status
   FROM (((public.memos m
     JOIN public.buyers b ON ((b.id = m.buyer_id)))
     CROSS JOIN LATERAL ( SELECT (( SELECT count(*) AS count
                   FROM public.orders o
                  WHERE (o.memo_id = m.id)) + ( SELECT count(*) AS count
                   FROM public.trades t
                  WHERE (t.memo_id = m.id))) AS pieces,
            (COALESCE(( SELECT sum(o.sale_price) AS sum
                   FROM public.orders o
                  WHERE (o.memo_id = m.id)), (0)::numeric) + COALESCE(( SELECT sum(t.sale_price) AS sum
                   FROM public.trades t
                  WHERE (t.memo_id = m.id)), (0)::numeric)) AS bill) x)
     CROSS JOIN LATERAL ( SELECT (COALESCE(( SELECT sum(payments.amount) AS sum
                   FROM public.payments
                  WHERE ((payments.memo_id = m.id) AND (payments.voided_at IS NULL))), (0)::numeric) - COALESCE(( SELECT sum(returns.refund) AS sum
                   FROM public.returns
                  WHERE (returns.memo_id = m.id)), (0)::numeric)) AS paid) p);

create view public.returns_summary with (security_invoker = true) as
 SELECT count(*) AS returns,
    COALESCE(sum(sale_price), (0)::numeric) AS sales_reversed,
    COALESCE(sum(refund), (0)::numeric) AS refunds
   FROM public.returns;
revoke all on public.returns_summary from anon, authenticated;
grant select on public.returns_summary to authenticated;

-- ---------- 4. Return a piece (asks for the user's password) ----------
create or replace function public.return_piece(p_kind text, p_id uuid, p_reason text, p_password text, p_returned_on date default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  ok boolean;
  v_on date := coalesce(p_returned_on, current_date);
  v_sr integer; v_label text; v_memo uuid; v_price numeric; v_sold date;
  v_memo_no text; v_buyer text; v_buyer_id uuid; v_bill numeric; v_paid numeric; v_refund numeric; v_rid uuid;
begin
  if not public.is_staff_or_owner() then raise exception 'You do not have permission to record returns.' using errcode = '42501'; end if;
  if p_kind not in ('order', 'trade') then raise exception 'Unknown record type.'; end if;
  if p_reason is null or char_length(btrim(p_reason)) < 3 then raise exception 'Give a short reason for the return.'; end if;
  if char_length(btrim(p_reason)) > 300 then raise exception 'The reason is too long (300 characters at most).'; end if;

  select (u.encrypted_password = extensions.crypt(coalesce(p_password, ''), u.encrypted_password)) into ok
    from auth.users u where u.id = uid;
  if ok is not true then raise exception 'Wrong password. Nothing was changed.'; end if;

  if v_on > current_date then raise exception 'The return date cannot be in the future.'; end if;

  if p_kind = 'order' then
    select sr_no, style_no, memo_id, sale_price, date_sold into v_sr, v_label, v_memo, v_price, v_sold
      from public.orders where id = p_id for update;
  else
    select sr_no, item, memo_id, sale_price, date_sold into v_sr, v_label, v_memo, v_price, v_sold
      from public.trades where id = p_id for update;
  end if;
  if not found then raise exception 'That piece does not exist.' using errcode = 'P0002'; end if;
  if v_price is null then raise exception 'That piece is not sold, so there is nothing to return.'; end if;
  if v_sold is not null and v_on < v_sold then raise exception 'The return date cannot be before the sale date.'; end if;

  perform 1 from public.memos where id = v_memo for update;          -- queue with anyone paying this memo
  select ms.memo_no, ms.total_bill, ms.total_paid, m.buyer_id, b.name
    into v_memo_no, v_bill, v_paid, v_buyer_id, v_buyer
    from public.memo_summary ms join public.memos m on m.id = ms.id join public.buyers b on b.id = m.buyer_id
    where ms.id = v_memo;
  -- If the buyer has paid more than the reduced bill, that excess goes back to them.
  v_refund := greatest(0, v_paid - (v_bill - v_price));

  perform set_config('gemvault.returning', 'on', true);               -- lets the guard above allow this one change
  if p_kind = 'order' then
    update public.orders set sale_price = null, memo_id = null, date_sold = null where id = p_id;
  else
    update public.trades set sale_price = null, memo_id = null, date_sold = null where id = p_id;
  end if;

  insert into public.returns (kind, piece_id, sr_no, label, buyer_id, buyer, memo_id, memo_no, sale_price, date_sold, returned_on, refund, reason, created_by)
  values (p_kind, p_id, v_sr, v_label, v_buyer_id, v_buyer, v_memo, v_memo_no, v_price, v_sold, v_on, v_refund, btrim(p_reason), uid)
  returning id into v_rid;

  perform public.write_audit('return.recorded', p_kind, p_id::text,
    jsonb_build_object('sr_no', v_sr, 'label', v_label, 'buyer', v_buyer, 'memo_no', v_memo_no,
                       'sale_price', v_price, 'refund', v_refund, 'reason', btrim(p_reason)));
  return jsonb_build_object('id', v_rid, 'refund', v_refund, 'buyer', v_buyer);
end $$;

-- ---------- 5. A payment cannot be cancelled once part of it was refunded ----------
create or replace function public.void_payment(p_payment uuid, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare mid uuid; amt numeric; kept numeric; refunded numeric;
begin
  if not public.is_staff_or_owner() then raise exception 'You do not have permission to cancel a payment.' using errcode = '42501'; end if;
  if p_reason is null or char_length(btrim(p_reason)) < 3 then raise exception 'Give a reason.'; end if;
  select memo_id, amount into mid, amt from public.payments where id = p_payment and voided_at is null;
  if not found then raise exception 'That payment does not exist or is already cancelled.' using errcode = 'P0002'; end if;
  perform 1 from public.memos where id = mid for update;
  select coalesce(sum(amount), 0) into kept from public.payments where memo_id = mid and voided_at is null and id <> p_payment;
  select coalesce(sum(refund), 0) into refunded from public.returns where memo_id = mid;
  if kept < refunded then
    raise exception 'That payment cannot be cancelled: % has already been refunded to the buyer on this memo.', refunded;
  end if;
  update public.payments set voided_at = now(), void_reason = btrim(p_reason), voided_by = (select auth.uid()) where id = p_payment;
  perform public.write_audit('payment.voided', 'payment', p_payment::text, jsonb_build_object('reason', btrim(p_reason)));
end $$;

revoke execute on function public.return_piece(text, uuid, text, text, date), public.void_payment(uuid, text) from public, anon, authenticated;
grant execute on function public.return_piece(text, uuid, text, text, date), public.void_payment(uuid, text) to authenticated;
