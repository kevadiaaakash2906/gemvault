-- One payment from a buyer, spread over several of their memos. All or nothing.
create function public.record_buyer_payment(p_buyer uuid, p_paid_on date, p_allocations jsonb, p_key text default null) returns integer
language plpgsql security definer set search_path = '' as $$
declare a record; bill numeric; paid numeric; n integer := 0; total numeric := 0;
begin
  if not public.is_staff_or_owner() then raise exception 'You do not have permission to record payments.' using errcode = '42501'; end if;
  if p_allocations is null or jsonb_typeof(p_allocations) <> 'array' or jsonb_array_length(p_allocations) = 0 then
    raise exception 'Choose at least one memo and an amount.';
  end if;
  if jsonb_array_length(p_allocations) > 200 then raise exception 'Too many memos at once (200 at most).'; end if;
  if (select count(distinct e ->> 'memo_id') from jsonb_array_elements(p_allocations) e) <> jsonb_array_length(p_allocations) then
    raise exception 'A memo is listed twice.';
  end if;
  perform 1 from public.buyers where id = p_buyer;
  if not found then raise exception 'That buyer does not exist.' using errcode = 'P0002'; end if;
  -- same request sent twice: do nothing the second time
  if p_key is not null and exists (select 1 from public.payments where left(idempotency_key, length(p_key) + 1) = p_key || ':') then return 0; end if;

  -- memos are locked in a fixed order, so two people paying the same buyer cannot block each other
  for a in
    select (e ->> 'memo_id')::uuid as memo_id, (e ->> 'amount')::numeric as amount
    from jsonb_array_elements(p_allocations) e order by 1
  loop
    if a.amount is null or a.amount <= 0 then raise exception 'Every amount must be above zero.'; end if;
    if a.amount <> round(a.amount, 2) then raise exception 'Amounts can have 2 decimals at most.'; end if;
    perform 1 from public.memos where id = a.memo_id and buyer_id = p_buyer for update;
    if not found then raise exception 'A memo in the list does not belong to this buyer.'; end if;
    select total_bill, total_paid into bill, paid from public.memo_summary where id = a.memo_id;
    if paid + a.amount > bill + 0.004 then
      raise exception 'That is more than the balance still due on memo % (%).',
        (select memo_no from public.memos where id = a.memo_id), round(bill - paid, 2);
    end if;
    insert into public.payments (memo_id, amount, paid_on, idempotency_key, created_by)
    values (a.memo_id, a.amount, coalesce(p_paid_on, current_date),
            case when p_key is null then null else p_key || ':' || a.memo_id end, (select auth.uid()));
    n := n + 1;
    total := total + a.amount;
  end loop;
  perform public.write_audit('payment.bulk_recorded', 'buyer', p_buyer::text, jsonb_build_object('memos', n, 'total', total));
  return n;
end $$;

revoke execute on function public.record_buyer_payment(uuid, date, jsonb, text) from public, anon, authenticated;
grant execute on function public.record_buyer_payment(uuid, date, jsonb, text) to authenticated;
