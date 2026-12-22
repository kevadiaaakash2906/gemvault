"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { VStack } from "@astryxdesign/core/Stack";
import { Switch } from "@astryxdesign/core/Switch";
import { Heading } from "@astryxdesign/core/Text";
import { setMadeToOrder } from "@/app/actions/share";
import type { MadeToOrderValues } from "@/lib/share";
import { Button, Field, Notice } from "@/components/ui";
import { useToast } from "@/components/toast";

/** Whether buyers see this style when none is in stock, and what they are told about it. */
export function MadeToOrderPanel({ initial, hasPhoto }: { initial: MadeToOrderValues; hasPhoto: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [v, setV] = useState(initial);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const field = (k: "ct_min" | "ct_max" | "metal") => ({ id: k, value: v[k], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: e.target.value }) });
  return (
    <Card padding={6} className="max-w-2xl">
      <form noValidate autoComplete="off" onSubmit={(e) => {
        e.preventDefault();
        setError(undefined);
        start(async () => {
          const r = await setMadeToOrder(v);
          if (r.error) setError(r.error); else { toast.success(r.success ?? "Saved."); router.refresh(); }
        });
      }}>
        <VStack gap={4} hAlign="start">
          <Heading level={2}>Made to order</Heading>
          <Switch label="Offer this style to buyers when none is in stock" value={v.on} onChange={(on) => setV({ ...v, on })}
            description={hasPhoto ? "It is not counted as stock, and pieces in stock still show their number." : "Buyers see it once it has a photo. It is not counted as stock."} />
          {v.on && (
            <Grid columns={{ minWidth: 140, repeat: "fit" }} gap={4} className="w-full">
              <Field label="Carats from" inputMode="decimal" {...field("ct_min")} />
              <Field label="Carats to" inputMode="decimal" {...field("ct_max")} />
              <Field label="Gold" placeholder="14K white gold" {...field("metal")} />
            </Grid>
          )}
          {error && <Notice tone="error">{error}</Notice>}
          <Button type="submit" loading={pending}>Save made to order</Button>
        </VStack>
      </form>
    </Card>
  );
}
