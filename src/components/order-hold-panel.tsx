"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { clearOrderHold, clearTradeHold, finalizeHold, setOrderHold, setTradeHold } from "@/app/actions/holds";
import { lookupMemo } from "@/app/actions/ledger";
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Heading, Text } from "@astryxdesign/core/Text";
import { Button, Field, Notice } from "@/components/ui";
import { useToast } from "@/components/toast";
import { fmtDate } from "@/lib/ledger";

export type Hold = { held_by: string; held_since: string; note: string | null; memo_no?: string | null };
type Result = { error?: string; success?: string };

/** For an unsold piece: it is out with a customer on a memo. If the customer keeps it, record the sale on that memo. */
function HoldPanel({ kind, id, hold, buyers }: { kind: "order" | "trade"; id: string; hold: Hold | null; buyers: string[] }) {
  const router = useRouter();
  const toast = useToast();
  const [who, setWho] = useState("");
  const [since, setSince] = useState("");
  const [memo, setMemo] = useState("");
  const [known, setKnown] = useState<string | null>(null);   // the buyer of the typed memo, when that memo already exists
  const [note, setNote] = useState("");
  const [price, setPrice] = useState("");
  const [soldOn, setSoldOn] = useState("");
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latest = useRef(0);

  function onMemo(e: React.ChangeEvent<HTMLInputElement>) {
    const v = e.target.value;
    setMemo(v);
    setKnown(null);
    clearTimeout(timer.current);
    const mine = ++latest.current;
    if (!/^[A-Za-z0-9._-]{1,20}$/.test(v.trim())) return;
    timer.current = setTimeout(async () => {
      const r = await lookupMemo({ memo_no: v });
      if (mine !== latest.current || "error" in r || !r.found) return;
      setKnown(r.buyer);
      setWho(r.buyer);
      setSince((cur) => cur || r.date || "");
    }, 350);
  }

  const run = (fn: () => Promise<Result>, reload = false) => start(async () => {
    setError(undefined);
    const r = await fn();
    if (r.error) { setError(r.error); return; }
    toast.success(r.success ?? "Saved.");
    if (reload) window.location.reload();   // the piece is now sold: reload so the form above shows its sale
    else router.refresh();
  });
  const put = () => run(() => (kind === "order"
    ? setOrderHold({ order_id: id, held_by: who, since, note, memo })
    : setTradeHold({ trade_id: id, held_by: who, since, note, memo })));
  const back = () => run(() => (kind === "order" ? clearOrderHold({ order_id: id }) : clearTradeHold({ trade_id: id })));
  const keep = () => run(() => finalizeHold({ kind, id, price, date: soldOn }), true);

  if (hold) {
    return (
      <Card padding={6}>
      <VStack gap={4} as="section" aria-labelledby="out-with">
        <VStack gap={1}>
          <HStack gap={2} vAlign="center">
            <StatusDot variant="accent" label="Out with a customer" />
            <Heading level={2} id="out-with">Out with {hold.held_by}{hold.memo_no ? ` · Memo ${hold.memo_no}` : ""}</Heading>
          </HStack>
          <Text type="supporting" color="secondary">Since {fmtDate(hold.held_since)}. Not sold: it is on the memo but not billed, and it still counts as stock.{hold.note ? ` Note: ${hold.note}` : ""}</Text>
        </VStack>
        {!hold.memo_no ? (
          <Text type="supporting" color="secondary">This piece was marked out before memos were required. Put it back in stock, then mark it out again with a memo number.</Text>
        ) : (
          <Card variant="muted" padding={4}>
          <form onSubmit={(e) => { e.preventDefault(); keep(); }} className="space-y-3">
            <Text type="label" display="block">The buyer kept it</Text>
            <Text type="supporting" color="secondary" display="block">It is sold on memo {hold.memo_no} to {hold.held_by}, and added to that memo&apos;s bill. If it comes back later, use Return this piece.</Text>
            <Grid columns={{ minWidth: 240, repeat: "fit" }} gap={4}>
              <Field id="keep_price" label="Sale price (US$)" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} required autoComplete="off" />
              <Field id="keep_date" label="Date sold (empty = today)" type="date" value={soldOn} onChange={(e) => setSoldOn(e.target.value)} />
            </Grid>
            <Button type="submit" loading={pending}>Buyer kept it: record sale</Button>
          </form>
          </Card>
        )}
        {error && <Notice tone="error">{error}</Notice>}
        <HStack><Button type="button" variant="ghost" loading={pending} onClick={back}>It came back: put it back in stock</Button></HStack>
      </VStack>
      </Card>
    );
  }
  return (
    <Card padding={6}>
    <form onSubmit={(e) => { e.preventDefault(); put(); }} className="space-y-4">
      <VStack gap={1}>
        <Heading level={2}>Out with a customer (not sold)</Heading>
        <Text type="supporting" color="secondary">Use this when a customer has the piece to look at or sell. It goes on a memo for that customer, but it is not a sale, so it stays out of revenue, profit and the amounts owed until the customer keeps it.</Text>
      </VStack>
      <Grid columns={{ minWidth: 240, repeat: "fit" }} gap={4}>
        <Field id="held_memo" label="Memo no." value={memo} onChange={onMemo} maxLength={20} required autoComplete="off"
          hint={known ? `Existing memo found: it belongs to ${known}.` : "Use the same number for every piece going to the same customer. If the memo exists, the customer and date are filled in."} />
        <Field id="held_by" label="Who has it" value={who} onChange={(e) => setWho(e.target.value)} list="hold-buyers" maxLength={120} required autoComplete="off" readOnly={!!known} />
        <Field id="held_since" label="Since (empty = today)" type="date" value={since} onChange={(e) => setSince(e.target.value)} />
      </Grid>
      <datalist id="hold-buyers">{buyers.map((b) => <option key={b} value={b} />)}</datalist>
      <Field id="held_note" label="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} />
      {error && <Notice tone="error">{error}</Notice>}
      <Button type="submit" loading={pending}>Mark as out</Button>
    </form>
    </Card>
  );
}

export function OrderHoldPanel({ orderId, hold, buyers }: { orderId: string; hold: Hold | null; buyers: string[] }) {
  return <HoldPanel kind="order" id={orderId} hold={hold} buyers={buyers} />;
}

export function TradeHoldPanel({ tradeId, hold, buyers }: { tradeId: string; hold: Hold | null; buyers: string[] }) {
  return <HoldPanel kind="trade" id={tradeId} hold={hold} buyers={buyers} />;
}
