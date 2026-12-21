import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Check, X } from "lucide-react";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Divider } from "@astryxdesign/core/Divider";
import { Link as TextLink } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Heading, Text } from "@astryxdesign/core/Text";
import { StatementLine } from "@/components/statement";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { fmtDate, num, usd } from "@/lib/ledger";
import { ageTone, daysWaiting, waitingLabel } from "@/lib/reports";
import { AddPayment, VoidPayment } from "./payment-panel";
import { DeletePermanently } from "@/components/delete-permanently";
import { PrintButton } from "@/components/print-button";
import { InvoiceLink } from "@/components/invoice-link";
import { PaidBar } from "@/components/paid-bar";

export const metadata: Metadata = { title: "Memo" };
type HeldRow = { kind: string; piece_id: string; sr_no: number; label: string; held_by: string; held_since: string; company?: string };
const round2 = (n: number) => Math.round(n * 100) / 100;

/** Where a piece lives and what to call it: Order, Trading or P-Vinere. */
const pieceLink = (kind: string, company: string | undefined, id: string) =>
  kind === "Trade" ? `/dashboard/trading/${id}` : company === "pvinere" ? `/dashboard/pvinere/${id}` : `/dashboard/orders/${id}`;
const pieceName = (kind: string, company: string | undefined) => (kind === "Trade" ? "Trading" : company === "pvinere" ? "P-Vinere" : "Order");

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
  const paid = num(m.total_paid);
  const balance = num(m.balance);
  const isOpen = balance > 0.004;
  const onlyOut = m.payment_status === "Not Sold" && held.length > 0;
  const statusText = onlyOut ? "Out" : m.payment_status === "Not Sold" ? "Empty" : `${m.payment_status}${held.length > 0 ? ` · ${held.length} out` : ""}`;
  const waiting = isOpen ? daysWaiting(m.billed_on) : null;

  const pieces = [
    ...(orders ?? []).map((o) => ({ key: `o${o.id}`, kind: pieceName("Order", o.company), href: pieceLink("Order", o.company, o.id), no: o.sr_no, label: `${o.style_no}${o.jewelry_type ? ` · ${o.jewelry_type}` : ""}`, date: o.date_sold, price: num(o.sale_price) })),
    ...(trades ?? []).map((t) => ({ key: `t${t.id}`, kind: "Trading", href: `/dashboard/trading/${t.id}`, no: t.sr_no, label: String(t.item), date: t.date_sold, price: num(t.sale_price) })),
  ];

  // Payment timeline: each received payment shows what was still owed after it.
  const timeline = (pays ?? []).reduce<{ p: NonNullable<typeof pays>[number]; after: number }[]>((acc, p) => {
    const before = acc.length ? acc[acc.length - 1].after : bill;
    acc.push({ p, after: p.voided_at ? before : round2(before - num(p.amount)) });
    return acc;
  }, []);
  const received = timeline.filter((x) => !x.p.voided_at).length;

  const statusVariant = statusText.startsWith("Paid") ? "success" : statusText.startsWith("Partial") ? "warning" : statusText.startsWith("Unpaid") ? "error" : statusText.startsWith("Out") ? "accent" : "neutral";
  const tone = ageTone(waiting);

  return (
    <VStack gap={6} maxWidth={896}>
      <HStack gap={3} justify="between" vAlign="start" wrap="wrap">
        <VStack gap={1}>
          {!limited && <TextLink href="/dashboard/memos" type="supporting" className="print:hidden">← All memos</TextLink>}
          <Heading level={1} type="display-2">Memo {String(m.memo_no)}</Heading>
          <HStack gap={3} vAlign="center" wrap="wrap">
            <HStack gap={1.5} vAlign="center">
              <StatusDot variant={statusVariant} label={statusText} />
              <Text type="label">{statusText}</Text>
            </HStack>
            <Text color="secondary">
              {onlyOut ? "Out with" : "Sold to"} {limited ? String(m.buyer) : <TextLink href={`/dashboard/buyers/${m.buyer_id}`}>{String(m.buyer)}</TextLink>}
            </Text>
          </HStack>
        </VStack>
        <HStack gap={2} wrap="wrap" className="print:hidden">
          {!limited && isOpen && can(session.role, "payments.record") && <Button href="#record-payment" label="Record payment" variant="primary" />}
          {!limited && <InvoiceLink memoId={id} />}
          <PrintButton />
        </HStack>
      </HStack>

      {limited ? (
        <Card padding={6}>
          <VStack gap={2}>
            <VStack gap={0}>
              <StatementLine label="Value of your pieces" value={usd.format(bill)} />
              <Divider />
              <StatementLine label="Your pieces sold" value={`${num(m.pieces)}${held.length > 0 ? ` · ${held.length} out` : ""}`} />
            </VStack>
            <Text type="supporting" color="secondary">This memo may also hold pieces of the main company. Only your pieces are shown.</Text>
          </VStack>
        </Card>
      ) : (
        <Card padding={6}>
          <VStack gap={4}>
            <VStack gap={0}>
              <StatementLine label="Billed" value={usd.format(bill)} />
              <Divider />
              <StatementLine label="Paid" value={usd.format(paid)} />
              <Divider variant="strong" />
              <StatementLine
                label={isOpen ? "Balance due" : bill > 0 ? "Fully paid" : "Nothing billed yet"}
                note={waiting !== null ? `${waiting === 0 ? "Billed today" : `Waiting ${waitingLabel(waiting)}`} · since ${fmtDate(m.billed_on)}` : undefined}
                value={usd.format(balance)}
                isTotal
              />
              <VStack gap={0.5} as="span" aria-hidden>
                <Divider variant="strong" />
                <Divider variant="strong" />
              </VStack>
            </VStack>
            {waiting !== null && tone !== "ok" && (
              <HStack gap={1.5} vAlign="center">
                <StatusDot variant={tone === "red" ? "error" : "warning"} label={tone === "red" ? "Long overdue" : "Overdue"} />
                <Text type="supporting">{tone === "red" ? "Long overdue" : "Overdue"}</Text>
              </HStack>
            )}
            <PaidBar paid={paid} billed={bill} label="Share of this memo paid" />
          </VStack>
        </Card>
      )}

      <Card padding={5}>
        <VStack gap={3}>
          <Heading level={2}>Pieces on this bill</Heading>
          {pieces.length === 0 ? (
            <Text color="secondary">No pieces sold on this memo yet.</Text>
          ) : (
            <List hasDividers edge="flush" density="compact" aria-label="Pieces on this bill">
              {pieces.map((p) => (
                <ListItem
                  key={p.key}
                  href={p.href}
                  label={`#${p.no} · ${p.label}`}
                  description={`${p.kind}${p.date ? ` · sold ${fmtDate(p.date)}` : ""}`}
                  endContent={<Text type="label" hasTabularNumbers>{usd.format(p.price)}</Text>}
                />
              ))}
            </List>
          )}
        </VStack>
      </Card>

      {held.length > 0 && (
        <Banner status="warning" collapsible={false} title="Out on this memo, not billed" description={`These pieces are with ${held[0].held_by} but not sold. Each is added to the bill only when it is sold.`}>
          <List hasDividers edge="flush" density="compact" aria-label="Pieces out on this memo">
            {held.map((r) => (
              <ListItem
                key={`${r.kind}-${r.piece_id}`}
                href={pieceLink(r.kind, r.company, r.piece_id)}
                label={`#${r.sr_no} · ${r.label}`}
                description={pieceName(r.kind, r.company)}
                endContent={<Text type="supporting" color="secondary">Since {fmtDate(r.held_since)}</Text>}
              />
            ))}
          </List>
        </Banner>
      )}

      {!limited && (
        <Card padding={5}>
          <VStack gap={4}>
            <HStack gap={2} justify="between" vAlign="center" wrap="wrap">
              <Heading level={2}>Payments</Heading>
              <Text type="supporting" color="secondary">{received} received · <Text type="label" hasTabularNumbers>{usd.format(paid)}</Text></Text>
            </HStack>
            {can(session.role, "payments.record") && (
              <section id="record-payment" className="scroll-mt-6 print:hidden"><AddPayment memoId={id} balance={balance} /></section>
            )}
            {timeline.length === 0 ? (
              <Text color="secondary">No payments yet.</Text>
            ) : (
              <List hasDividers edge="flush" aria-label="Payments">
                {timeline.map(({ p, after }) => (
                  <ListItem
                    key={String(p.id)}
                    startContent={p.voided_at ? <X className="size-5 text-ax-text-secondary" aria-hidden /> : <Check className="size-5 text-ax-success" aria-hidden />}
                    label={<Text type="label" hasTabularNumbers hasStrikethrough={!!p.voided_at} color={p.voided_at ? "secondary" : "primary"}>{usd.format(num(p.amount))}</Text>}
                    description={`${fmtDate(p.paid_on as string)}${p.voided_at ? ` · Cancelled: ${p.void_reason}` : ` · ${after <= 0.004 ? "paid in full" : `${usd.format(after)} still due after this`}`}`}
                    endContent={
                      <HStack gap={3} vAlign="center">
                        <HStack gap={1.5} vAlign="center">
                          <StatusDot variant={p.voided_at ? "neutral" : "success"} label={p.voided_at ? "Cancelled" : "Received"} />
                          <Text type="supporting">{p.voided_at ? "Cancelled" : "Received"}</Text>
                        </HStack>
                        {!p.voided_at && can(session.role, "payments.void") && <section className="print:hidden"><VoidPayment paymentId={String(p.id)} /></section>}
                      </HStack>
                    }
                  />
                ))}
              </List>
            )}
          </VStack>
        </Card>
      )}

      {!limited && can(session.role, "memos.delete") && (
        <VStack gap={2} className="print:hidden">
          <Heading level={2}>Danger zone</Heading>
          <DeletePermanently kind="memo" id={id} title="Delete this memo permanently" redirectTo="/dashboard/memos"
            blocked={held.length > 0 ? `This memo still has ${held.length} ${held.length === 1 ? "piece" : "pieces"} out with the customer. Bring ${held.length === 1 ? "it" : "them"} back or record the sale first.`
              : num(m.pieces) > 0 ? `This memo still has ${num(m.pieces)} ${num(m.pieces) === 1 ? "piece" : "pieces"} on it. Return ${num(m.pieces) === 1 ? "it" : "them"} first (open the piece, then Return this piece), and then the empty memo can be deleted.` : undefined}
            lines={["The memo, its payments and its return records are removed for good.", "Only an empty memo can be deleted, so no sale is lost.", "A full copy is kept in the audit log."]} />
        </VStack>
      )}
    </VStack>
  );
}
