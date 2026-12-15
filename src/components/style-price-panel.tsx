"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setStylePrice } from "@/app/actions/share";
import { Button, Field, Notice } from "@/components/ui";
import { useToast } from "@/components/toast";

/** The list price of one style, shown to buyers on share links that have prices switched on. */
export function StylePricePanel({ styleId, initial }: { styleId: string; initial: string }) {
  const router = useRouter();
  const toast = useToast();
  const [price, setPrice] = useState(initial);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setError(undefined);
        start(async () => {
          const r = await setStylePrice({ style_id: styleId, price });
          if (r.error) setError(r.error); else { toast.success(r.success ?? "Saved."); router.refresh(); }
        });
      }}
      className="max-w-2xl space-y-4 rounded-md border border-gold-soft bg-white p-5" autoComplete="off"
    >
      <h2 className="font-display text-xl text-forest">List price</h2>
      <Field id="list_price" label="Price per piece (US$)" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)}
        hint="Shown to buyers only on share links that have prices switched on. Leave empty for no price." />
      {error && <Notice tone="error">{error}</Notice>}
      <Button type="submit" loading={pending}>Save price</Button>
    </form>
  );
}
