"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { saveTrade } from "@/app/actions/ledger";
import { lookupMemo } from "@/app/actions/ledger";
import { tradeSchema, type TradeValues } from "@/lib/validation";
import { Button, Field, Notice } from "@/components/ui";
import { SimilarBuyerHint } from "@/components/similar-buyer-hint";

export function TradeForm({ initial, isOwner, buyers }: { initial: TradeValues; isOwner: boolean; buyers: string[] }) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string>();
  const [memoBuyer, setMemoBuyer] = useState<string | null>(null);   // set when the typed memo number already exists
  const [pending, start] = useTransition();
  const { register, control, setValue, getValues, handleSubmit, formState: { errors } } = useForm<TradeValues>({ resolver: zodResolver(tradeSchema), defaultValues: initial });
  const soldTo = useWatch({ control, name: "sold_to" });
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
      const r = await lookupMemo({ memo_no: v });
      if (mine !== latest.current || "error" in r || !r.found) return;
      setMemoBuyer(r.buyer);
      setValue("sold_to", r.buyer, { shouldDirty: true });
      if (!getValues("date_sold") && r.date) setValue("date_sold", r.date, { shouldDirty: true });
    }, 350);
  };

  const onSubmit = (values: TradeValues) =>
    start(async () => {
      setServerError(undefined);
      const r = await saveTrade(isOwner ? values : { ...values, cost: undefined });
      if (r.error) return setServerError(r.error);
      router.push("/dashboard/trading");
      router.refresh();
    });
  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="max-w-3xl space-y-8">
      {serverError && <Notice tone="error">{serverError}</Notice>}
      <input type="hidden" {...register("id")} />
      <fieldset className="space-y-4 rounded-md border border-gold-soft bg-white p-5">
        <legend className="px-2 font-display text-xl text-forest">Item</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="item" label="Item" error={errors.item?.message} {...register("item")} />
          <Field id="trade_date" label="Date" type="date" error={errors.trade_date?.message} {...register("trade_date")} />
        </div>
        <Field id="notes" label="Notes" error={errors.notes?.message} {...register("notes")} />
      </fieldset>
      {isOwner && (
        <fieldset className="space-y-4 rounded-md border border-gold-soft bg-parchment p-5">
          <legend className="px-2 font-display text-xl text-forest">Purchase</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="vendor" label="Vendor" error={errors.cost?.vendor?.message} {...register("cost.vendor")} />
            <Field id="purchase_price" label="Purchase Price (US$)" inputMode="decimal" error={errors.cost?.purchase_price?.message} {...register("cost.purchase_price")} />
          </div>
        </fieldset>
      )}
      <fieldset className="space-y-4 rounded-md border border-gold-soft bg-white p-5">
        <legend className="px-2 font-display text-xl text-forest">Sale</legend>
        <p className="text-sm text-ink-soft">Leave all four empty while it is not sold. Enter the memo first: if it already exists, its buyer and date are filled in. Use the same memo number as the other pieces going to the same buyer.</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field id="memo_no" label="Memo" autoComplete="off" error={errors.memo_no?.message} {...memoField} onChange={(e) => { void memoField.onChange(e); onMemoChange(String(e.target.value)); }} />
          <Field id="sold_to" label="Sold To" list="buyers" error={errors.sold_to?.message} readOnly={!!memoBuyer}
            hint={memoBuyer ? `Memo belongs to ${memoBuyer}. For a different buyer, use a different memo number.` : undefined} {...register("sold_to")} />
          <Field id="sale_price" label="Sale Price (US$)" inputMode="decimal" error={errors.sale_price?.message} {...register("sale_price")} />
          <Field id="date_sold" label="Date Sold" type="date" error={errors.date_sold?.message} {...register("date_sold")} />
        </div>
        {!memoBuyer && <SimilarBuyerHint value={soldTo ?? ""} buyers={buyers} onPick={(name) => setValue("sold_to", name, { shouldDirty: true })} />}
        <datalist id="buyers">{buyers.map((b) => <option key={b} value={b} />)}</datalist>
      </fieldset>
      <div className="flex gap-3"><Button type="submit" loading={pending}>Save item</Button><Button type="button" variant="ghost" onClick={() => router.back()}>Cancel</Button></div>
    </form>
  );
}
