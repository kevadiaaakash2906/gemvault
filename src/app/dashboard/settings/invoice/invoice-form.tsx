"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { saveInvoiceSettings } from "@/app/actions/invoice";
import type { ActionResult } from "@/app/actions/auth";
import { invoiceSettingsSchema, type InvoiceSettingsValues } from "@/lib/invoice";
import { Button, Field, Notice, TextAreaField } from "@/components/ui";

export function InvoiceSettingsForm({ initial }: { initial: InvoiceSettingsValues }) {
  const [msg, setMsg] = useState<ActionResult>();
  const [pending, start] = useTransition();
  const { register, handleSubmit, reset, formState: { errors } } = useForm<InvoiceSettingsValues>({ resolver: zodResolver(invoiceSettingsSchema), defaultValues: initial });

  const save = (v: InvoiceSettingsValues) => start(async () => {
    const r = await saveInvoiceSettings(v);
    setMsg(r);
    if (r.success) reset(v);
  });

  return (
    <form onSubmit={handleSubmit(save)} noValidate className="space-y-5">
      {msg?.error && <Notice tone="error">{msg.error}</Notice>}
      {msg?.success && <Notice tone="success">{msg.success}</Notice>}
      <Field id="seller_name" label="Business name" error={errors.seller_name?.message} {...register("seller_name")} />
      <TextAreaField id="address" label="Address (one line per row)" error={errors.address?.message} {...register("address")} />
      <Field id="email" label="Email" type="email" error={errors.email?.message} {...register("email")} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="tax_rate" label="Tax (%) — 0 hides the tax row" inputMode="decimal" error={errors.tax_rate?.message} {...register("tax_rate")} />
        <Field id="terms_days" label="Due after (days)" inputMode="numeric" error={errors.terms_days?.message} {...register("terms_days")} />
      </div>
      <TextAreaField id="notes" label="Notes" error={errors.notes?.message} {...register("notes")} />
      <TextAreaField id="terms" label="Terms (for example bank details)" error={errors.terms?.message} {...register("terms")} />
      <Button type="submit" loading={pending}>Save invoice settings</Button>
    </form>
  );
}
