"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { saveOrder, lookupMemo } from "@/app/actions/ledger";
import { savePOrder } from "@/app/actions/pvinere";
import { lookupStyle, type StyleLookup } from "@/app/actions/styles";
import { normalizeJewelryType } from "@/lib/jewelry-types";
import { orderSchema, type OrderValues } from "@/lib/validation";
import { computeCosts, inr, num, usd } from "@/lib/ledger";
import { AspectRatio } from "@astryxdesign/core/AspectRatio";
import { Card } from "@astryxdesign/core/Card";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Grid } from "@astryxdesign/core/Grid";
import { Link } from "@astryxdesign/core/Link";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { Facts } from "@/components/facts";
import { FormSection } from "@/components/form-section";
import { Button, Field, Notice } from "@/components/ui";
import { JewelryTypeSelect } from "@/components/jewelry-type-select";
import { DiamondShapePicker } from "@/components/diamond-shape-picker";
import { SimilarBuyerHint } from "@/components/similar-buyer-hint";

export function OrderForm({
  initial, isOwner, usdRate, buyers, company,
}: { initial: OrderValues; isOwner: boolean; usdRate: number | null; buyers: string[]; company?: "pvinere" }) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string>();
  const [memoBuyer, setMemoBuyer] = useState<string | null>(null);   // set when the typed memo number already exists
  const [pending, start] = useTransition();
  const { register, control, handleSubmit, getValues, setValue, formState: { errors } } = useForm<OrderValues>({ resolver: zodResolver(orderSchema), defaultValues: { ...initial, jewelry_type: normalizeJewelryType(initial.jewelry_type) } });
  const w = useWatch({ control });
  useEffect(() => { register("diamond_shape"); }, [register]);   // the picker sets this value itself
  const backTo = company === "pvinere" ? "/dashboard/pvinere" : "/dashboard/orders";
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latest = useRef(0);

  // Typing a memo number that exists fills in its buyer (and the date, if empty).
  // Called from the input's own onChange (not register's option) so refs are only touched in event handlers.
  const memoField = register("memo_no");
  const onMemoChange = (v: string) => {
    clearTimeout(timer.current);
    const mine = ++latest.current;
    setMemoBuyer(null);
    if (!/^[A-Za-z0-9._-]{1,20}$/.test(v.trim())) return;
    timer.current = setTimeout(async () => {
      const r = await lookupMemo({ memo_no: v, order_id: initial.id || undefined });
      if (mine !== latest.current || "error" in r || !r.found) return;
      setMemoBuyer(r.buyer);
      setValue("sold_to", r.buyer, { shouldDirty: true });
      if (!getValues("date_sold") && r.date) setValue("date_sold", r.date, { shouldDirty: true });
    }, 350);
  };

  // Style catalogue: typing a known style number fills in the type and shape and shows its photo.
  const [style, setStyle] = useState<StyleLookup | null>(null);
  const [, startLook] = useTransition();
  const lookup = (value: string, fill: boolean) => {
    const v = value.trim();
    if (!v) return;
    startLook(async () => {
      const r = await lookupStyle(v);
      setStyle(r);
      if (r.found && fill) {
        if (!getValues("jewelry_type") && r.jewelry_type) setValue("jewelry_type", normalizeJewelryType(r.jewelry_type), { shouldDirty: true });
        if (!getValues("diamond_shape") && r.diamond_shape) setValue("diamond_shape", r.diamond_shape, { shouldDirty: true });
      }
    });
  };
  useEffect(() => {
    if (initial.style_no) lookup(initial.style_no, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const net = num(w.net_wt), mult = num(w.multiplier);
  const preview = isOwner && usdRate && w.cost
    ? computeCosts({ net, multiplier: mult, goldRate: num(w.cost.gold_rate), diamAmount: num(w.cost.diam_amount), lCharges: num(w.cost.l_charges), flatLabor: !!w.cost.flat_labor, usdRate })
    : null;
  const pgPreview = Math.round(net * mult * 1000) / 1000;

  const onSubmit = (values: OrderValues) =>
    start(async () => {
      setServerError(undefined);
      const save = company === "pvinere" ? savePOrder : saveOrder;
      // The Sr. No. of a saved order is only shown, never sent: it cannot change.
      const r = await save({ ...values, sr_no: initial.id ? undefined : values.sr_no, cost: isOwner ? values.cost : undefined });
      if (r.error) return setServerError(r.error);
      if (initial.id) router.replace(`${backTo}/${initial.id}`);   // back to the piece just edited
      else router.push(backTo);
      router.refresh();
    });

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-8">
      {serverError && <Notice tone="error">{serverError}</Notice>}
      <input type="hidden" {...register("id")} />

      <FormSection title="Piece">
        <Grid columns={{ minWidth: 200, repeat: "fit" }} gap={4}>
          <Field id="style_no" label="Style No." error={errors.style_no?.message} {...register("style_no", { onBlur: (e) => lookup(e.target.value, true) })} />
          <Field id="sr_no" label="Sr. No." inputMode="numeric" error={errors.sr_no?.message} readOnly={!!initial.id}
            hint={initial.id ? "The Sr. No. cannot be changed." : `Suggested: ${initial.sr_no}. Type another free number to use it, or clear the box to take the next number automatically.`}
            {...register("sr_no")} />
          <Field id="customer" label="CUSTOMER" error={errors.customer?.message} {...register("customer")} />
          <Field id="order_date" label="Date" type="date" error={errors.order_date?.message} {...register("order_date")} />
          <JewelryTypeSelect current={initial.jewelry_type} error={errors.jewelry_type?.message} {...register("jewelry_type")} />
          <DiamondShapePicker id="diamond_shape" value={w.diamond_shape ?? ""} error={errors.diamond_shape?.message}
            onChange={(v) => setValue("diamond_shape", v, { shouldDirty: true })} />
        </Grid>
        {style && (
          <Card variant="muted" padding={3} aria-live="polite">
            <HStack gap={4} vAlign="center">
              <AspectRatio ratio={1} fit="cover" className="w-24 shrink-0 overflow-hidden rounded-ax-element">
                {style.thumbUrl
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={style.thumbUrl} alt="Photo of this style" />
                  : <VStack hAlign="center" vAlign="center" className="bg-ax-surface"><Text type="supporting" color="secondary">No photo</Text></VStack>}
              </AspectRatio>
              <VStack gap={0.5}>
                {style.found ? (
                  <>
                    <Text type="label">This style is in your catalogue.</Text>
                    <Text type="supporting" color="secondary">Type and shape are filled in if they were empty.</Text>
                    <Link href={`/dashboard/styles?edit=${style.id}`} type="supporting">{style.thumbUrl ? "Change the photo" : "Add a photo"}</Link>
                  </>
                ) : (
                  <>
                    <Text type="label">New style number.</Text>
                    <Text type="supporting" color="secondary">It is added to your catalogue when you save this order. Add its photo on the Styles page.</Text>
                  </>
                )}
              </VStack>
            </HStack>
          </Card>
        )}
      </FormSection>

      <FormSection title="Weights">
        <Grid columns={{ minWidth: 200, repeat: "fit" }} gap={4}>
          <Field id="gross_wt" label="Gross Wt (g)" inputMode="decimal" error={errors.gross_wt?.message} {...register("gross_wt")} />
          <Field id="net_wt" label="Net Wt (g)" inputMode="decimal" error={errors.net_wt?.message} {...register("net_wt")} />
          <Field id="multiplier" label="Multiplier" inputMode="decimal" error={errors.multiplier?.message} {...register("multiplier")} />
          <Field id="dia_qty" label="Dia Qty" inputMode="numeric" error={errors.dia_qty?.message} {...register("dia_qty")} />
          <Field id="in_ct" label="IN CT" inputMode="decimal" error={errors.in_ct?.message} {...register("in_ct")} />
          <Field id="colour_stone" label="COLOUR STONE" inputMode="decimal" error={errors.colour_stone?.message} {...register("colour_stone")} />
        </Grid>
        <Text type="supporting" color="secondary">Pg Wt (worked out automatically): <Text type="supporting" weight="medium">{net && mult ? pgPreview : "—"}</Text></Text>
      </FormSection>

      {isOwner && usdRate && (
        <FormSection title="Cost">
          <Grid columns={{ minWidth: 180, repeat: "fit" }} gap={4}>
            <Field id="gold_rate" label="Gold rate (₹ per g)" inputMode="decimal" error={errors.cost?.gold_rate?.message} {...register("cost.gold_rate")} />
            <Field id="diam_amount" label="Diam Amount (₹)" inputMode="decimal" error={errors.cost?.diam_amount?.message} {...register("cost.diam_amount")} />
            <Field id="l_charges" label="L CHARGES" inputMode="decimal" error={errors.cost?.l_charges?.message} {...register("cost.l_charges")} />
            <VStack vAlign="end"><CheckboxInput label="Flat labour (not per gram)" value={!!w.cost?.flat_labor} onChange={(c) => setValue("cost.flat_labor", c, { shouldDirty: true })} /></VStack>
          </Grid>
          {preview && (
            <VStack aria-live="polite">
              <Facts label="Cost worked out" facts={[["Gold Amount", inr.format(preview.gold)], ["Labor Amount", inr.format(preview.labor)], ["Sub Total", inr.format(preview.sub)], [`$ (at ${usdRate})`, usd.format(preview.usd)]]} isBare />
            </VStack>
          )}
          <Text type="supporting" color="secondary">Staff can add orders but never see these amounts.</Text>
        </FormSection>
      )}

      <FormSection id="sale" title="Sale">
        <Text type="supporting" color="secondary">Leave all four empty while the piece is not sold. Enter the memo first: if it already exists, its buyer and date are filled in. Pieces with the same memo number share one bill and one set of payments, even across Orders, Trading, P-Vinere and ADORNET.</Text>
        <Grid columns={{ minWidth: 180, repeat: "fit" }} gap={4}>
          <Field id="memo_no" label="Memo" autoComplete="off" error={errors.memo_no?.message} {...memoField} onChange={(e) => { void memoField.onChange(e); onMemoChange(String(e.target.value)); }} />
          <Field id="sold_to" label="Sold To" list="buyers" error={errors.sold_to?.message} readOnly={!!memoBuyer}
            hint={memoBuyer ? `Memo belongs to ${memoBuyer}. For a different buyer, use a different memo number.` : undefined} {...register("sold_to")} />
          <Field id="sale_price" label="Sale Price (US$)" inputMode="decimal" error={errors.sale_price?.message} {...register("sale_price")} />
          <Field id="date_sold" label="Date Sold" type="date" error={errors.date_sold?.message} {...register("date_sold")} />
        </Grid>
        {!memoBuyer && <SimilarBuyerHint value={w.sold_to ?? ""} buyers={buyers} onPick={(name) => setValue("sold_to", name, { shouldDirty: true })} />}
        <datalist id="buyers">{buyers.map((b) => <option key={b} value={b} />)}</datalist>
      </FormSection>

      <HStack gap={3}>
        <Button type="submit" loading={pending}>Save order</Button>
        <Button type="button" variant="ghost" onClick={() => router.back()}>Cancel</Button>
      </HStack>
    </form>
  );
}
