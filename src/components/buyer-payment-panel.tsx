"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { recordBuyerPayment } from "@/app/actions/buyers";
import { Button, Field, Notice } from "@/components/ui";
import { useToast } from "@/components/toast";
import { Button as AxButton } from "@astryxdesign/core/Button";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Heading, Text } from "@astryxdesign/core/Text";
import { fmtDate, usd } from "@/lib/ledger";
import { allocateOldestFirst } from "@/lib/buyer-payment";

export type OpenMemo = { id: string; memo_no: string; created: string; billed: number; paid: number; balance: number };

const cents = (v: string): number | null => (/^\d{1,12}(\.\d{1,2})?$/.test(v.trim()) ? Math.round(Number(v.trim()) * 100) : null);
const box = "min-h-11 w-full rounded-ax-element border border-ax-border-control bg-ax-surface px-3 text-base focus-visible:border-ax-accent focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ax-accent";

/** One payment from a buyer, spread over their open memos (oldest first, or by hand). Pass the memos oldest first. */
export function BuyerPaymentPanel({ buyerId, memos }: { buyerId: string; memos: OpenMemo[] }) {
  const router = useRouter();
  const toast = useToast();
  const [total, setTotal] = useState("");
  const [paidOn, setPaidOn] = useState(() => new Date().toISOString().slice(0, 10));
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [key, setKey] = useState(() => crypto.randomUUID());
  const [error, setError] = useState<string>();
  const [hint, setHint] = useState<string>();
  const [pending, start] = useTransition();

  if (memos.length === 0) return null;

  const entered = memos.map((m) => ({ m, c: (amounts[m.id] ?? "").trim() ? cents(amounts[m.id]) : 0 }));
  const sumC = entered.reduce((n, e) => n + (e.c ?? 0), 0);
  const dueC = memos.reduce((n, m) => n + Math.round(m.balance * 100), 0);
  const setAmt = (id: string, v: string) => { setAmounts((cur) => ({ ...cur, [id]: v })); setHint(undefined); };

  function spread() {
    setError(undefined);
    const t = cents(total);
    if (!t) { setError("Enter the total received first (a number like 500 or 500.50)."); return; }
    const r = allocateOldestFirst(memos, t / 100);
    setAmounts(r.amounts);
    setHint(r.left > 0 ? `${usd.format(r.left)} is more than everything this buyer owes, so it was left out.` : undefined);
  }
  function payAll() {
    setError(undefined); setHint(undefined);
    setAmounts(Object.fromEntries(memos.map((m) => [m.id, m.balance.toFixed(2)])));
    setTotal((dueC / 100).toFixed(2));
  }
  function clear() { setAmounts({}); setTotal(""); setError(undefined); setHint(undefined); }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(undefined);
    if (entered.some((x) => x.c === null)) return setError("Check the amounts: numbers like 500 or 500.50.");
    const rows = entered.filter((x) => x.c !== 0);
    if (rows.length === 0) return setError("Enter an amount for at least one memo, or use Spread oldest first.");
    const over = rows.find((x) => (x.c as number) > Math.round(x.m.balance * 100));
    if (over) return setError(`Memo ${over.m.memo_no}: more than its balance of ${usd.format(over.m.balance)}.`);
    if (total.trim()) {
      const t = cents(total);
      if (t === null) return setError("Total received: a number like 500 or 500.50.");
      if (t !== sumC) return setError(`The memos add up to ${usd.format(sumC / 100)}, but the total received is ${usd.format(t / 100)}. Adjust one of them.`);
    }
    start(async () => {
      const r = await recordBuyerPayment({ buyerId, paidOn, key, allocations: rows.map((x) => ({ memoId: x.m.id, amount: amounts[x.m.id] })) });
      if (r.error) { setError(r.error); return; }
      toast.success(r.success ?? "Payment recorded.");
      clear();
      setKey(crypto.randomUUID());
      router.refresh();
    });
  }

  return (
    <section aria-labelledby="receive" className="space-y-4 rounded-ax-container border border-ax-border bg-ax-surface p-5 print:hidden">
      <VStack gap={1}>
        <Heading level={2} id="receive">Receive a payment</Heading>
        <Text type="supporting" color="secondary">One payment from this buyer over several memos. Type the total, spread it oldest first, then change any memo if needed. Total due on {memos.length} open {memos.length === 1 ? "memo" : "memos"}: <strong>{usd.format(dueC / 100)}</strong>.</Text>
      </VStack>
      <form onSubmit={submit} className="space-y-4" autoComplete="off">
        <Grid columns={{ minWidth: 200, repeat: "fit" }} gap={4} align="end">
          <Field id="bp-total" label="Total received (US$)" inputMode="decimal" placeholder="0.00" value={total} onChange={(e) => { setTotal(e.target.value); setHint(undefined); }} />
          <Field id="bp-date" label="Date paid" type="date" value={paidOn} onChange={(e) => setPaidOn(e.target.value)} required />
          <HStack><Button type="button" variant="ghost" onClick={spread}>Spread oldest first</Button></HStack>
        </Grid>
        <ul className="divide-y divide-ax-border rounded-ax-element border border-ax-border">
          {memos.map((m) => (
            <li key={m.id} className="grid gap-2 p-3 sm:grid-cols-[1fr_auto_12rem] sm:items-center">
              <VStack gap={0} className="min-w-0">
                <Link href={`/dashboard/memos/${m.id}`} className="font-medium text-ax-accent hover:underline">Memo {m.memo_no}</Link>
                <Text type="supporting" color="secondary">{fmtDate(m.created)} · billed {usd.format(m.billed)} · paid {usd.format(m.paid)}</Text>
              </VStack>
              <Text type="supporting">Balance <Text type="label" hasTabularNumbers>{usd.format(m.balance)}</Text></Text>
              <HStack gap={2} vAlign="center">
                <input aria-label={`Amount paid on memo ${m.memo_no}`} inputMode="decimal" placeholder="0.00" value={amounts[m.id] ?? ""} onChange={(e) => setAmt(m.id, e.target.value)} className={box} />
                <AxButton label="Full" className="shrink-0" onClick={() => setAmt(m.id, m.balance.toFixed(2))} />
              </HStack>
            </li>
          ))}
        </ul>
        <p role="status" aria-live="polite" className="text-sm">
          Adding up to <strong>{usd.format(sumC / 100)}</strong>{total.trim() && cents(total) !== null ? <> of <strong>{usd.format((cents(total) as number) / 100)}</strong> received</> : null}.
        </p>
        {hint && <Notice tone="success">{hint}</Notice>}
        {error && <Notice tone="error">{error}</Notice>}
        <HStack gap={3} wrap="wrap">
          <Button type="submit" loading={pending}>Save payment</Button>
          <Button type="button" variant="ghost" onClick={payAll}>Pay all in full</Button>
          <Button type="button" variant="ghost" onClick={clear}>Clear</Button>
        </HStack>
      </form>
    </section>
  );
}
