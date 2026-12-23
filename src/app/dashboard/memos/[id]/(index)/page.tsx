import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { Divider } from "@astryxdesign/core/Divider";
import { Link as TextLink } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Heading, Text } from "@astryxdesign/core/Text";
import { StatementLine } from "@/components/statement";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { fmtDate, num, usd } from "@/lib/ledger";
import { ageTone, daysWaiting, waitingLabel } from "@/lib/reports";
import { MemoMenu } from "../memo-menu";
import { AddPayment, PaymentMenu } from "../payment-panel";
import { PrintButton } from "@/components/print-button";
import { buyerNumbers } from "@/lib/buyer-number";
import { PieceNumber } from "@/components/piece-number";
import { InvoiceLink } from "@/components/invoice-link";
import { PaymentTag } from "@/components/piece-state";

export const metadata: Metadata = { title: "Memo" };
type HeldRow = { kind: string; piece_id: string; sr_no: number; label: string; held_by: string; held_since: string; company?: string };

/** Where a piece lives and what to call it: Order, Trading or P-Vinere. */
const pieceLink = (kind: string, company: string | undefined, id: string) =>
  kind === "Trade" ? `/dashboard/trading/${id}` : company === "pvinere" ? `/dashboard/pvinere/${id}` : `/dashboard/orders/${id}`;
/** Which book a piece is in, said only when it is not the usual one (Orders). */
const pieceBook = (kind: string, company: string | undefined) => (kind === "Trade" ? "Trading " : company === "pvinere" ? "P-Vinere " : "");

export default async function MemoPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requirePermission("memos.view");
  const limited = session.role === "pv_staff";   // sees only the P-Vinere pieces on a memo, never the money
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const [{ data: m }, { data: orders }, { data: trades }, { data: pays }] = await Promise.all([
    supabase.from("memo_list").select("*").eq("id", id).maybeSingle(),
    supabase.from("orders").select("id,sr_no,style_no,jewelry_type,sale_price,date_sold,company").eq("memo_id", id).order("sr_no"),
    supabase.from("trades").select("id,sr_no,item,sale_price,date_sold").eq("memo_id", id).order("sr_no"),
    limited ? Promise.resolve({ data: [] as Record<string, unknown>[] }) : supabase.from("payments").select("*").eq("memo_id", id).order("paid_on").order("created_at"),
  ]);
  if (!m) notFound();
  const { data: heldData } = await supabase.from("held_pieces").select("kind,piece_id,sr_no,label,held_by,held_since,company").eq("memo_no", String(m.memo_no)).order("held_since");
  const held = (heldData ?? []) as HeldRow[];

  const bill = num(m.total_bill);
  const balance = num(m.balance);
  const isOpen = balance > 0.004;
  const onlyOut = m.payment_status === "Not Sold" && held.length > 0;
  const statusText = onlyOut ? "Out" : m.payment_status === "Not Sold" ? "Empty" : String(m.payment_status);
  const waiting = isOpen ? daysWaiting(m.billed_on) : null;

  const buyerNo = await buyerNumbers(supabase, [...(orders ?? []).map((o) => o.style_no), ...held.filter((h) => h.kind === "Order").map((h) => h.label)]);
  const pieces = [
    ...(orders ?? []).map((o) => ({ key: `o${o.id}`, book: pieceBook("Order", o.company), href: pieceLink("Order", o.company, o.id), no: o.sr_no, label: <><PieceNumber styleNo={o.style_no} buyerNo={buyerNo(o.style_no)} />{o.jewelry_type ? ` · ${o.jewelry_type}` : ""}</>, date: o.date_sold, price: num(o.sale_price) })),
    ...(trades ?? []).map((t) => ({ key: `t${t.id}`, book: pieceBook("Trade", undefined), href: `/dashboard/trading/${t.id}`, no: t.sr_no, label: <>{t.item}</>, date: t.date_sold, price: num(t.sale_price) })),
  ];
  const payments = pays ?? [];
  const canCancel = can(session.role, "payments.void");
  const tone = ageTone(waiting);
  const money = (n: number) => <Text type="large" weight="medium" hasTabularNumbers>{usd.format(n)}</Text>;
  const count = (n: number) => `${n} ${n === 1 ? "piece" : "pieces"}`;

  return (
    <VStack gap={6} maxWidth={768}>
      <HStack gap={3} justify="between" vAlign="start" wrap="wrap">
        <VStack gap={1}>
          {!limited && <TextLink href="/dashboard/memos" type="supporting" className="print:hidden"><HStack gap={1} vAlign="center" as="span"><ArrowLeft className="size-4" aria-hidden />All memos</HStack></TextLink>}
          <Heading level={1} type="display-2">Memo {String(m.memo_no)}</Heading>
          <HStack gap={3} vAlign="center" wrap="wrap">
            {limited ? <Text>{String(m.buyer)}</Text> : <TextLink href={`/dashboard/buyers/${m.buyer_id}`}>{String(m.buyer)}</TextLink>}
            <PaymentTag status={statusText} />
          </HStack>
        </VStack>
        <HStack gap={2} wrap="wrap" className="print:hidden">
          {!limited && <InvoiceLink memoId={id} />}
          <PrintButton />
          {!limited && can(session.role, "memos.delete") && (
            <MemoMenu id={id} memoNo={String(m.memo_no)}
              blocked={held.length > 0 ? `This memo still has ${count(held.length)} out with the customer. Bring ${held.length === 1 ? "it" : "them"} back or record the sale first.`
                : num(m.pieces) > 0 ? `This memo still has ${count(num(m.pieces))} on it. Return ${num(m.pieces) === 1 ? "it" : "them"} first (open the piece, then Return this piece), and then the empty memo can be deleted.` : undefined} />
          )}
        </HStack>
      </HStack>

      {/* The bill, read from top to bottom: the pieces, what they come to, each payment taken off, and what is left.
          A line that would only say the same amount again is left out (one piece needs no total, a paid memo no balance). */}
      {(pieces.length > 0 || payments.length > 0) && (
        <Card padding={6}>
          <VStack gap={0}>
            <List hasDividers edge="flush" aria-label="Pieces sold">
              {pieces.map((p) => (
                <ListItem key={p.key} href={p.href} label={p.label} description={`${p.book}#${p.no}${p.date ? ` · sold ${fmtDate(p.date)}` : ""}`} endContent={money(p.price)} />
              ))}
            </List>
            {pieces.length > 1 && <><Divider variant="strong" /><StatementLine label={limited ? "Your pieces" : "Total"} value={usd.format(bill)} /></>}
            {payments.length > 0 && (
              <>
                <Divider variant={pieces.length > 1 ? "subtle" : "strong"} />
                <List hasDividers edge="flush" aria-label="Payments">
                  {payments.map((p) => (
                    <ListItem
                      key={String(p.id)}
                      label={<Text color="secondary">{p.voided_at ? "Cancelled payment" : "Paid"} {fmtDate(p.paid_on as string)}</Text>}
                      description={p.voided_at ? String(p.void_reason) : undefined}
                      endContent={
                        <HStack gap={2} vAlign="center">
                          {!p.voided_at && canCancel && <section className="print:hidden"><PaymentMenu paymentId={String(p.id)} label={`Change the payment of ${fmtDate(p.paid_on as string)}`} /></section>}
                          <Text type="large" weight="medium" hasTabularNumbers hasStrikethrough={!!p.voided_at} color={p.voided_at ? "secondary" : "primary"}>{usd.format(-num(p.amount))}</Text>
                        </HStack>
                      }
                    />
                  ))}
                </List>
              </>
            )}
            {!limited && Math.abs(balance) > 0.004 && (
              <>
                <Divider variant="strong" />
                <StatementLine label={isOpen ? "Still owed" : "Paid too much"} value={usd.format(Math.abs(balance))} isTotal
                  note={waiting === null ? undefined : waiting === 0 ? "Billed today" : `${tone === "red" ? "Long overdue, waiting" : tone === "amber" ? "Overdue, waiting" : "Waiting"} ${waitingLabel(waiting)}`} />
              </>
            )}
            {!limited && isOpen && can(session.role, "payments.record") && <section className="mt-4 print:hidden"><AddPayment memoId={id} balance={balance} /></section>}
          </VStack>
        </Card>
      )}
      {limited && pieces.length > 0 && <Text type="supporting" color="secondary">This memo may also hold pieces of the main company. Only yours are shown.</Text>}

      {held.length > 0 && (
        <Card padding={6}>
          <VStack gap={2}>
            <VStack gap={0}>
              <Heading level={2}>{count(held.length)} out with the customer</Heading>
              <Text type="supporting" color="secondary">Not billed. Each joins the bill when it is sold.</Text>
            </VStack>
            <List hasDividers edge="flush" aria-label="Pieces out on this memo">
              {held.map((r) => (
                <ListItem
                  key={`${r.kind}-${r.piece_id}`}
                  href={pieceLink(r.kind, r.company, r.piece_id)}
                  label={<PieceNumber styleNo={r.label} buyerNo={r.kind === "Order" ? buyerNo(r.label) : null} />}
                  description={`${pieceBook(r.kind, r.company)}#${r.sr_no} · since ${fmtDate(r.held_since)}${r.held_by !== m.buyer ? ` · with ${r.held_by}` : ""}`}
                />
              ))}
            </List>
          </VStack>
        </Card>
      )}

      {pieces.length === 0 && payments.length === 0 && held.length === 0 && <Card padding={6}><Text color="secondary">There is nothing on this memo.</Text></Card>}
    </VStack>
  );
}
