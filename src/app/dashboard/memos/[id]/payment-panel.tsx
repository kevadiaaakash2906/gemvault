"use client";

import { useState, useTransition } from "react";
import { recordPayment, voidPayment } from "@/app/actions/ledger";
import type { ActionResult } from "@/app/actions/auth";
import { Button, Field, Notice } from "@/components/ui";
import { useToast } from "@/components/toast";
import { Button as AxButton } from "@astryxdesign/core/Button";
import { MoreMenu } from "@astryxdesign/core/MoreMenu";
import { HStack } from "@astryxdesign/core/Stack";
import { Grid } from "@astryxdesign/core/Grid";
import { Text } from "@astryxdesign/core/Text";

export function AddPayment({ memoId, balance }: { memoId: string; balance: number }) {
  const toast = useToast();
  const [msg, setMsg] = useState<ActionResult>();
  const [key, setKey] = useState(() => crypto.randomUUID());
  const [amount, setAmount] = useState("");
  const [paidOn, setPaidOn] = useState(() => new Date().toISOString().slice(0, 10));
  const [pending, start] = useTransition();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await recordPayment({ memoId, amount, paidOn, key });
          setMsg(r);
          if (r.success) { toast.success(r.success); setAmount(""); setKey(crypto.randomUUID()); }
        });
      }}
      className="space-y-4 rounded-ax-element bg-ax-muted p-4 sm:p-5"
    >
      <HStack gap={4} justify="between" vAlign="center" wrap="wrap">
        <Text type="label">Record a payment</Text>
        <AxButton size="sm" variant="ghost" label="Use full balance" onClick={() => setAmount(balance.toFixed(2))} />
      </HStack>
      <Grid columns={{ minWidth: 200, repeat: "fit" }} gap={4} align="end">
        <Field id="pay-amount" label="Amount (US$)" inputMode="decimal" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} required />
        <Field id="pay-date" label="Date paid" type="date" value={paidOn} onChange={(e) => setPaidOn(e.target.value)} required />
        <HStack><Button type="submit" loading={pending}>Save payment</Button></HStack>
      </Grid>
      {msg?.error && <Notice tone="error">{msg.error}</Notice>}
    </form>
  );
}

/** The menu on one payment line. */
export function PaymentMenu({ paymentId, label }: { paymentId: string; label: string }) {
  const toast = useToast();
  const [pending, start] = useTransition();
  function cancel() {
    const reason = window.prompt("Why is this payment being cancelled?");
    if (reason === null) return;
    start(async () => {
      const r = await voidPayment({ paymentId, reason });
      if (r.error) toast.error(r.error);
      else toast.success(r.success ?? "Payment cancelled.");
    });
  }
  return <MoreMenu label={label} size="sm" alignment="end" isDisabled={pending} items={[{ label: "Cancel payment", variant: "destructive", onClick: cancel }]} />;
}
