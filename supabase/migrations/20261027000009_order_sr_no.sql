-- Choose the Sr. No. when adding an order (the next free number is used when it is left empty).
--
-- REBUILT: the original file was never committed. This version was rebuilt on 2026-12-17 from the
-- live database, so it holds the objects as they are today rather than as first written.

create or replace function public.save_order(p jsonb, p_cost jsonb default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  oid uuid := nullif(p ->> 'id', '')::uuid;
  uid uuid := (select auth.uid());
  net numeric := nullif(p ->> 'net_wt', '')::numeric;
  mult numeric := nullif(p ->> 'multiplier', '')::numeric;
  pg numeric;
  sold_to text := nullif(btrim(p ->> 'sold_to'), '');
  memo_no text := nullif(btrim(p ->> 'memo_no'), '');
  price numeric := nullif(p ->> 'sale_price', '')::numeric;
  mid uuid; old_memo uuid;
  v_sr integer; v_taken text;
  usd numeric; gold numeric; labor numeric; diam numeric; lch numeric; sub numeric; rate numeric;
begin
  if not public.is_staff_or_owner() then raise exception 'You do not have permission to edit orders.' using errcode = '42501'; end if;
  if p_cost is not null and not public.is_staff_or_owner() then raise exception 'You do not have permission to set costs.' using errcode = '42501'; end if;
  if (sold_to is null) <> (memo_no is null) or (memo_no is null) <> (price is null) then
    raise exception 'To record a sale, fill in Sold To, Memo and Sale Price together.';
  end if;
  if net is not null and mult is not null then pg := round(net * mult, 3); end if;
  if price is not null then mid := public.get_or_create_memo(memo_no, sold_to); end if;

  if oid is null then
    -- Sr. No.: the number typed on the form if it is free, otherwise the last number + 1.
    perform pg_advisory_xact_lock(hashtext('orders_sr_no'));      -- two people adding at once never get the same number
    if nullif(btrim(p ->> 'sr_no'), '') is not null then
      if btrim(p ->> 'sr_no') !~ '^[1-9][0-9]{0,5}$' then raise exception 'Sr. No. must be a whole number from 1 to 999999.'; end if;
      v_sr := btrim(p ->> 'sr_no')::integer;
      select style_no into v_taken from public.orders where sr_no = v_sr;
      if found then
        raise exception 'Sr. No. % is already used by %. The next free number is %.', v_sr, v_taken, (select coalesce(max(sr_no), 0) + 1 from public.orders);
      end if;
    else
      select coalesce(max(sr_no), 0) + 1 into v_sr from public.orders;
    end if;
    insert into public.orders (sr_no, customer, style_no, jewelry_type, diamond_shape, order_date, gross_wt, dia_qty, in_ct,
      colour_stone, net_wt, multiplier, pg_wt, memo_id, sale_price, date_sold, created_by)
    values (v_sr, nullif(btrim(p ->> 'customer'), ''), btrim(p ->> 'style_no'), nullif(btrim(p ->> 'jewelry_type'), ''),
      nullif(btrim(p ->> 'diamond_shape'), ''), nullif(p ->> 'order_date', '')::date, nullif(p ->> 'gross_wt', '')::numeric,
      nullif(p ->> 'dia_qty', '')::integer, nullif(p ->> 'in_ct', '')::numeric, nullif(p ->> 'colour_stone', '')::numeric,
      net, mult, pg, mid, price, case when price is null then null else coalesce(nullif(p ->> 'date_sold', '')::date, current_date) end, uid)
    returning id into oid;
    perform public.write_audit('order.created', 'order', oid::text, jsonb_build_object('style_no', p ->> 'style_no'));
  else
    select memo_id into old_memo from public.orders where id = oid for update;
    if not found then raise exception 'That order does not exist.' using errcode = 'P0002'; end if;
    update public.orders set customer = nullif(btrim(p ->> 'customer'), ''), style_no = btrim(p ->> 'style_no'),
      jewelry_type = nullif(btrim(p ->> 'jewelry_type'), ''), diamond_shape = nullif(btrim(p ->> 'diamond_shape'), ''),
      order_date = nullif(p ->> 'order_date', '')::date, gross_wt = nullif(p ->> 'gross_wt', '')::numeric,
      dia_qty = nullif(p ->> 'dia_qty', '')::integer, in_ct = nullif(p ->> 'in_ct', '')::numeric,
      colour_stone = nullif(p ->> 'colour_stone', '')::numeric, net_wt = net, multiplier = mult, pg_wt = pg,
      memo_id = mid, sale_price = price,
      date_sold = case when price is null then null else coalesce(nullif(p ->> 'date_sold', '')::date, current_date) end
    where id = oid;
    perform public.assert_memo_not_overpaid(old_memo);
    perform public.write_audit('order.updated', 'order', oid::text, jsonb_build_object('style_no', p ->> 'style_no'));
  end if;
  perform public.assert_memo_not_overpaid(mid);

  if p_cost is not null then
    rate := coalesce(nullif(p_cost ->> 'gold_rate', '')::numeric, (select gold_rate from public.business_settings));
    diam := coalesce(nullif(p_cost ->> 'diam_amount', '')::numeric, 0);
    lch := coalesce(nullif(p_cost ->> 'l_charges', '')::numeric, (select default_labor from public.business_settings));
    gold := round(coalesce(net, 0) * coalesce(mult, 0) * rate);
    labor := case when coalesce((p_cost ->> 'flat_labor')::boolean, false) then lch else round(coalesce(net, 0) * lch) end;
    sub := round(gold + diam + labor);
    usd := round(sub / (select usd_rate from public.business_settings), 2);
    insert into public.order_costs (order_id, gold_amount, diam_amount, l_charges, labor_amount, sub_total, usd_cost)
    values (oid, gold, diam, lch, labor, sub, usd)
    on conflict (order_id) do update set gold_amount = excluded.gold_amount, diam_amount = excluded.diam_amount,
      l_charges = excluded.l_charges, labor_amount = excluded.labor_amount, sub_total = excluded.sub_total,
      usd_cost = excluded.usd_cost, updated_at = now();
    perform public.write_audit('order.cost_set', 'order', oid::text, '{}'::jsonb);
  end if;
  return oid;
end $$;
