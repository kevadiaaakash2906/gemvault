"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { saveAdornet } from "@/app/actions/adornet";
import { lookupMemo } from "@/app/actions/ledger";
import { adornetSchema, type AdornetValues } from "@/lib/adornet";
import { Button, Field, Notice } from "@/components/ui";
import { DiamondShapePicker } from "@/components/diamond-shape-picker";
import { SimilarBuyerHint } from "@/components/similar-buyer-hint";

export function AdornetForm({ initial, buyers, types }: { initial: AdornetValues; buyers: string[]; types: string[] }) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string>();
  const [memoBuyer, setMemoBuyer] = useState<string | null>(null);   // set when the typed memo number already exists
  const [pending, start] = useTransition();
  const { register, control, handleSubmit, setValue, getValues, formState: { errors } } = useForm<AdornetValues>({ resolver: zodResolver(adornetSchema), defaultValues: initial });
  const w = useWatch({ control });
  useEffect(() => { register("diamond_shape"); }, [register]);   // the picker sets this value itself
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

  const onSubmit = (values: AdornetValues) =>
    start(async () => {
      setServerError(undefined);
      const r = await saveAdornet(values);
      if (r.error) return setServerError(r.error);
      router.push("/dashboard/adornet");
      router.refresh();
    });

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="max-w-4xl space-y-8">
      {serverError && <Notice tone="error">{serverError}</Notice>}
      <input type="hidden" {...register("id")} />

      <fieldset className="space-y-4 rounded-md border border-gold-soft bg-white p-5">
        <legend className="px-2 font-display text-xl text-forest">Piece</legend>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field id="style_no" label="Style No." error={errors.style_no?.message} {...register("style_no")} />
          <Field id="jewelry_type" label="Jewelry Type" list="types" error={errors.jewelry_type?.message} {...register("jewelry_type")} />
          <Field id="in_ct" label="Carat Weight (ct)" inputMode="decimal" error={errors.in_ct?.message} {...register("in_ct")} />
          <DiamondShapePicker id="diamond_shape" value={w.diamond_shape ?? ""} error={errors.diamond_shape?.message}
            onChange={(v) => setValue("diamond_shape", v, { shouldDirty: true })} />
          <Field id="purchase_price" label="Purchase Price (US$)" inputMode="decimal" error={errors.purchase_price?.message} {...register("purchase_price")} />
        </div>
        <datalist id="types">{types.map((t) => <option key={t} value={t} />)}</datalist>
      </fieldset>

      <fieldset className="space-y-4 rounded-md border border-gold-soft bg-white p-5">
        <legend className="px-2 font-display text-xl text-forest">Sale</legend>
        <p className="text-sm text-ink-soft">Leave all four empty while the piece is not sold. Enter the memo first: if it already exists, its buyer is filled in. Pieces with the same memo number share one bill and one set of payments, even across the other tabs.</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field id="memo_no" label="Memo" autoComplete="off" error={errors.memo_no?.message} {...memoField} onChange={(e) => { void memoField.onChange(e); onMemoChange(String(e.target.value)); }} />
          <Field id="sold_to" label="Sold To" list="buyers" error={errors.sold_to?.message} readOnly={!!memoBuyer}
            hint={memoBuyer ? `Memo belongs to ${memoBuyer}. For a different buyer, use a different memo number.` : undefined} {...register("sold_to")} />
          <Field id="sale_price" label="Sale Price (US$)" inputMode="decimal" error={errors.sale_price?.message} {...register("sale_price")} />
          <Field id="date_sold" label="Date Sold" type="date" error={errors.date_sold?.message} {...register("date_sold")} />
        </div>
        {!memoBuyer && <SimilarBuyerHint value={w.sold_to ?? ""} buyers={buyers} onPick={(name) => setValue("sold_to", name, { shouldDirty: true })} />}
        <datalist id="buyers">{buyers.map((b) => <option key={b} value={b} />)}</datalist>
      </fieldset>

      <div className="flex gap-3">
        <Button type="submit" loading={pending}>Save piece</Button>
        <Button type="button" variant="ghost" onClick={() => router.back()}>Cancel</Button>
      </div>
    </form>
  );
}
