"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Building2, CalendarClock, StickyNote } from "lucide-react";
import { saveInvoiceSettings } from "@/app/actions/invoice";
import type { ActionResult } from "@/app/actions/auth";
import { invoiceSettingsSchema, type InvoiceSettingsValues } from "@/lib/invoice";
import { Button, Field, Notice, TextAreaField } from "@/components/ui";
import { useToast } from "@/components/toast";

const card = "space-y-4 rounded-xl border border-gold-soft bg-white p-5 shadow-sm sm:p-6";

function CardTitle({ icon, title, hint }: { icon: React.ReactNode; title: string; hint: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-parchment text-forest" aria-hidden>{icon}</span>
      <div>
        <h2 className="font-display text-xl text-forest">{title}</h2>
        <p className="text-sm text-ink-soft">{hint}</p>
      </div>
    </div>
  );
}

export function InvoiceSettingsForm({ initial }: { initial: InvoiceSettingsValues }) {
  const toast = useToast();
  const [msg, setMsg] = useState<ActionResult>();
  const [pending, start] = useTransition();
  const { register, handleSubmit, reset, formState: { errors, isDirty } } = useForm<InvoiceSettingsValues>({ resolver: zodResolver(invoiceSettingsSchema), defaultValues: initial });

  const save = (v: InvoiceSettingsValues) => start(async () => {
    const r = await saveInvoiceSettings(v);
    setMsg(r);
    if (r.success) { toast.success(r.success); reset(v); }
  });

  return (
    <form onSubmit={handleSubmit(save)} noValidate className="space-y-5">
      {msg?.error && <Notice tone="error">{msg.error}</Notice>}

      <section className={card} aria-label="Business">
        <CardTitle icon={<Building2 className="size-5" />} title="Your business" hint="Shown at the top right of every invoice." />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="seller_name" label="Business name" error={errors.seller_name?.message} {...register("seller_name")} />
          <Field id="email" label="Email" type="email" error={errors.email?.message} {...register("email")} />
        </div>
        <TextAreaField id="address" label="Address (one line per row)" error={errors.address?.message} {...register("address")} />
      </section>

      <section className={card} aria-label="Defaults">
        <CardTitle icon={<CalendarClock className="size-5" />} title="Defaults" hint="Used for each new invoice. You can change them on a single invoice." />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="tax_rate" label="Tax (%)" inputMode="decimal" hint="0 hides the tax row." error={errors.tax_rate?.message} {...register("tax_rate")} />
          <Field id="terms_days" label="Due after (days)" inputMode="numeric" hint="Due date = invoice date + these days." error={errors.terms_days?.message} {...register("terms_days")} />
        </div>
      </section>

      <section className={card} aria-label="Footer">
        <CardTitle icon={<StickyNote className="size-5" />} title="Footer text" hint="Printed at the bottom of the invoice." />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextAreaField id="notes" label="Notes" error={errors.notes?.message} {...register("notes")} />
          <TextAreaField id="terms" label="Terms (for example bank details)" error={errors.terms?.message} {...register("terms")} />
        </div>
      </section>

      <div className="sticky bottom-3 z-10 flex items-center justify-between gap-3 rounded-xl border border-gold-soft bg-white/95 p-3 shadow-lg backdrop-blur">
        <p className="text-sm text-ink-soft" role="status">{isDirty ? "You have unsaved changes." : "All changes saved."}</p>
        <Button type="submit" loading={pending} disabled={!isDirty}>Save invoice settings</Button>
      </div>
    </form>
  );
}
