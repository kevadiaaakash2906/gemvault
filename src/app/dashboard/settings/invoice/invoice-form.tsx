"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Heading, Text } from "@astryxdesign/core/Text";
import { saveInvoiceSettings } from "@/app/actions/invoice";
import type { ActionResult } from "@/app/actions/auth";
import { invoiceSettingsSchema, type InvoiceSettingsValues } from "@/lib/invoice";
import { Button, Field, Notice, TextAreaField } from "@/components/ui";
import { useToast } from "@/components/toast";

/** One group of settings: an Astryx card with its heading and a one-line hint above the fields. */
function Group({ label, title, hint, children }: { label: string; title: string; hint: string; children: React.ReactNode }) {
  return (
    <Card padding={6} aria-label={label}>
      <VStack gap={4}>
        <VStack gap={1}>
          <Heading level={2}>{title}</Heading>
          <Text type="supporting" color="secondary">{hint}</Text>
        </VStack>
        {children}
      </VStack>
    </Card>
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

      <Group label="Business" title="Your business" hint="Shown at the top right of every invoice.">
        <Grid columns={{ minWidth: 220, repeat: "fit" }} gap={4}>
          <Field id="seller_name" label="Business name" error={errors.seller_name?.message} {...register("seller_name")} />
          <Field id="email" label="Email" type="email" error={errors.email?.message} {...register("email")} />
        </Grid>
        <TextAreaField id="address" label="Address (one line per row)" error={errors.address?.message} {...register("address")} />
      </Group>

      <Group label="Defaults" title="Defaults" hint="Used for each new invoice. You can change them on a single invoice.">
        <Grid columns={{ minWidth: 220, repeat: "fit" }} gap={4}>
          <Field id="tax_rate" label="Tax (%)" inputMode="decimal" hint="0 hides the tax row." error={errors.tax_rate?.message} {...register("tax_rate")} />
          <Field id="terms_days" label="Due after (days)" inputMode="numeric" hint="Due date = invoice date + these days." error={errors.terms_days?.message} {...register("terms_days")} />
        </Grid>
      </Group>

      <Group label="Footer" title="Footer text" hint="Printed at the bottom of the invoice.">
        <Grid columns={{ minWidth: 220, repeat: "fit" }} gap={4}>
          <TextAreaField id="notes" label="Notes" error={errors.notes?.message} {...register("notes")} />
          <TextAreaField id="terms" label="Terms (for example bank details)" error={errors.terms?.message} {...register("terms")} />
        </Grid>
      </Group>

      <Card padding={3} className="sticky bottom-3 z-10">
        <HStack gap={3} justify="between" vAlign="center">
          <Text type="supporting" color="secondary" role="status">{isDirty ? "You have unsaved changes." : "All changes saved."}</Text>
          <Button type="submit" loading={pending} disabled={!isDirty}>Save invoice settings</Button>
        </HStack>
      </Card>
    </form>
  );
}
