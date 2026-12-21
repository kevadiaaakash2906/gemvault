"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { lookupMemo, saveOrderSale } from "@/app/actions/ledger";
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { List, ListItem } from "@astryxdesign/core/List";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Heading, Text } from "@astryxdesign/core/Text";
import { Facts } from "@/components/facts";
import { Button, Field, Notice } from "@/components/ui";
import { useToast } from "@/components/toast";
import { SimilarBuyerHint } from "@/components/similar-buyer-hint";
import { usd } from "@/lib/ledger";
import { memoAfterSale } from "@/lib/reports";
import type { MemoPreview } from "@/lib/memo-preview";

type Found = Extract<MemoPreview, { found: true }>;

/** The only part of an order a seller can change. Type the memo number first: an existing memo fills in its buyer and shows what is on it. */
export function OrderSaleForm({ id, initial, initialMemo, buyers, alreadySold }: {
  id: string; initial: { sold_to: string; memo_no: string; sale_price: string; date_sold: string }; initialMemo: Found | null; buyers: string[]; alreadySold: boolean;
}) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [memo, setMemo] = useState<Found | null>(initialMemo);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string>();
  const toast = useToast();
  const [pending, start] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latest = useRef(0);

  function onMemoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const memo_no = e.target.value;
    setV((cur) => ({ ...cur, memo_no }));
    clearTimeout(timer.current);
    const mine = ++latest.current;
    if (!/^[A-Za-z0-9._-]{1,20}$/.test(memo_no.trim())) { setMemo(null); setChecking(false); return; }
    setChecking(true);
    timer.current = setTimeout(async () => {
      const r = await lookupMemo({ memo_no, order_id: id });
      if (mine !== latest.current) return;                    // a newer number was typed meanwhile
      setChecking(false);
      if ("error" in r || !r.found) { setMemo(null); return; }
      setMemo(r);
      setV((cur) => ({ ...cur, sold_to: r.buyer }));          // the memo already belongs to this buyer
    }, 350);
  }

  const set = (k: "sold_to" | "sale_price" | "date_sold") => (e: React.ChangeEvent<HTMLInputElement>) => { setV((cur) => ({ ...cur, [k]: e.target.value })); };

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(undefined);
    start(async () => {
      const r = await saveOrderSale({ id, ...v });
      if (r.error) setError(r.error);
      else { toast.success("Sale saved."); router.refresh(); }
    });
  }

  const price = /^\d{1,12}(\.\d{1,2})?$/.test(v.sale_price.trim()) ? Number(v.sale_price) : null;
  const after = memo && price !== null ? memoAfterSale(memo.bill, memo.paid, memo.thisPrice, price) : null;
  const dot = memo?.status === "Paid" ? "success" : memo?.status === "Unpaid" ? "error" : "warning";

  return (
    <Card padding={6}>
    <form onSubmit={submit} className="space-y-4">
      <VStack gap={1}>
        <Heading level={2}>{alreadySold ? "Sale" : "Record the sale"}</Heading>
        <Text type="supporting" color="secondary">Enter the memo number first. If the memo already exists, its buyer is filled in for you. The other details of this order are entered by staff.</Text>
      </VStack>
      <Grid columns={{ minWidth: 240, repeat: "fit" }} gap={4}>
        <Field id="memo_no" label="Memo no." value={v.memo_no} onChange={onMemoChange} maxLength={20} autoComplete="off" required
          hint={checking ? "Looking up this memo…" : memo ? "Existing memo found." : v.memo_no.trim() ? "New memo: enter who it is for." : undefined} />
        <Field id="sold_to" label="Sold to" value={v.sold_to} onChange={set("sold_to")} list="buyers-list" maxLength={120} required
          readOnly={!!memo} hint={memo ? `Memo ${memo.memo_no} belongs to ${memo.buyer}. For a different buyer, use a different memo number.` : undefined} />
      </Grid>
      {!memo && <SimilarBuyerHint value={v.sold_to} buyers={buyers} onPick={(name) => { setV((cur) => ({ ...cur, sold_to: name })); }} />}
      <datalist id="buyers-list">{buyers.map((b) => <option key={b} value={b} />)}</datalist>

      {memo && (
        <Card variant="muted" padding={4}>
          <VStack gap={3} as="section" aria-label={`Memo ${memo.memo_no} overview`}>
            <HStack gap={2} justify="between" vAlign="center" wrap="wrap">
              <Heading level={3}>Memo {memo.memo_no} · {memo.buyer}</Heading>
              <HStack gap={1.5} vAlign="center" as="span"><StatusDot variant={dot} label={memo.status} /><Text type="supporting" weight="medium">{memo.status}</Text></HStack>
            </HStack>
            {memo.pieces.length === 0 ? <Text type="supporting" color="secondary">No pieces on this memo yet.</Text> : (
              <List hasDividers edge="flush" density="compact" aria-label="Pieces on this memo">
                {memo.pieces.map((p, i) => (
                  <ListItem key={i} label={`${p.kind} · ${p.label}${p.isThis ? " (this piece)" : ""}`} endContent={<Text hasTabularNumbers>{usd.format(p.price)}</Text>} />
                ))}
              </List>
            )}
            <Facts label="Memo totals" facts={[["Billed", usd.format(memo.bill)], ["Paid", usd.format(memo.paid)], ["Balance due", usd.format(memo.balance)]]} columns={3} isBare />
            {after && <Text type="supporting">After saving this sale: billed <Text type="supporting" weight="medium">{usd.format(after.bill)}</Text>, balance due <Text type="supporting" weight="medium">{usd.format(after.balance)}</Text>.</Text>}
          </VStack>
        </Card>
      )}

      <Grid columns={{ minWidth: 240, repeat: "fit" }} gap={4}>
        <Field id="sale_price" label="Sale price ($)" value={v.sale_price} onChange={set("sale_price")} inputMode="decimal" required />
        <Field id="date_sold" label="Date sold (leave empty for today)" type="date" value={v.date_sold} onChange={set("date_sold")} />
      </Grid>
      {alreadySold && <Text type="supporting" color="secondary" display="block">To take a sale off this piece, ask staff to use Return this piece.</Text>}
      {error && <Notice tone="error">{error}</Notice>}
      <Button type="submit" loading={pending}>Save sale</Button>
    </form>
    </Card>
  );
}
