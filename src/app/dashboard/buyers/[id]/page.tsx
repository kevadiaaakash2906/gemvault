import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Divider } from "@astryxdesign/core/Divider";
import { Link as TextLink } from "@astryxdesign/core/Link";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { List, ListItem } from "@astryxdesign/core/List";
import { Heading, Text } from "@astryxdesign/core/Text";
import { StatementLine } from "@/components/statement";
import { ArrowLeft, FileText } from "lucide-react";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { fmtDate, num, usd } from "@/lib/ledger";
import { PrintButton } from "@/components/print-button";
import { PaidBar } from "@/components/paid-bar";
import { RenameBuyer } from "@/components/buyer-tools";
import { BuyerPaymentPanel, type OpenMemo } from "@/components/buyer-payment-panel";
import { PieceStateTag } from "@/components/piece-state";

export const metadata: Metadata = { title: "Buyer statement" };
const MAX_MEMOS = 200;

export default async function BuyerStatementPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requirePermission("buyers.view");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data: buyer } = await supabase.from("buyers").select("id,name").eq("id", id).maybeSingle();
  if (!buyer) notFound();

  const [{ data: memoRows }, openRes] = await Promise.all([
    supabase.from("memos").select("id").eq("buyer_id", id).limit(1000),
    // Memos still owing money, oldest first, for the combined payment box.
    can(session.role, "payments.record")
      ? supabase.from("memo_summary").select("id,memo_no,created_at,total_bill,total_paid,balance").eq("buyer", buyer.name).gt("balance", 0).order("created_at", { ascending: true }).limit(200)
      : Promise.resolve({ data: null }),
  ]);
  const allIds = (memoRows ?? []).map((m) => String(m.id));
  const { data: summaries } = allIds.length
    ? await supabase.from("memo_summary").select("*").in("id", allIds).order("created_at", { ascending: false }).limit(MAX_MEMOS)
    : { data: [] };
  const memos = summaries ?? [];
  const ids = memos.map((m) => String(m.id));
  const nos = memos.map((m) => String(m.memo_no));
  const [{ data: orders }, { data: trades }, { data: pays }, { data: heldRows }] = ids.length
    ? await Promise.all([
        supabase.from("orders").select("memo_id,sr_no,style_no,jewelry_type,sale_price,date_sold").in("memo_id", ids).order("sr_no"),
        supabase.from("trades").select("memo_id,sr_no,item,sale_price,date_sold").in("memo_id", ids).order("sr_no"),
        supabase.from("payments").select("memo_id,amount,paid_on").in("memo_id", ids).is("voided_at", null).order("paid_on"),
        supabase.from("held_pieces").select("memo_no").in("memo_no", nos),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }, { data: [] }];

  // Pieces still out on each memo. A memo with only pieces out shows "Out" instead of "Not Sold".
  const out = new Map<string, number>();
  (heldRows ?? []).forEach((h) => out.set(String(h.memo_no), (out.get(String(h.memo_no)) ?? 0) + 1));
  const statusOf = (m: { memo_no: unknown; payment_status: string }) => {
    const n = out.get(String(m.memo_no)) ?? 0;
    if (n === 0) return m.payment_status;
    return m.payment_status === "Not Sold" ? "Out" : `${m.payment_status} · ${n} out`;
  };

  const billed = memos.reduce((a, m) => a + num(m.total_bill), 0);
  const paid = memos.reduce((a, m) => a + num(m.total_paid), 0);
  const due = memos.reduce((a, m) => a + num(m.balance), 0);
  const today = new Date().toISOString().slice(0, 10);
  const owner = can(session.role, "buyers.manage");
  const openMemos: OpenMemo[] = (openRes.data ?? []).map((m) => ({
    id: String(m.id), memo_no: String(m.memo_no), created: String(m.created_at).slice(0, 10),
    billed: num(m.total_bill), paid: num(m.total_paid), balance: num(m.balance),
  }));

  const isPaid = (m: (typeof memos)[number]) => num(m.balance) <= 0.004 && num(m.total_bill) > 0 && (out.get(String(m.memo_no)) ?? 0) === 0;
  const openOnes = memos.filter((m) => !isPaid(m));
  const paidOnes = memos.filter(isPaid);
  const memoCard = (m: (typeof memos)[number], printOnly?: boolean) => {
        const mid = String(m.id);
        const mo = (orders ?? []).filter((o) => String(o.memo_id) === mid);
        const mt = (trades ?? []).filter((t) => String(t.memo_id) === mid);
        const mp = (pays ?? []).filter((p) => String(p.memo_id) === mid);
        const st = statusOf(m);
        return (
          <Card key={mid} padding={5} className={printOnly ? "hidden break-inside-avoid print:block" : "break-inside-avoid"} aria-label={`Memo ${m.memo_no}`}>
            <VStack gap={3}>
              <HStack gap={2} justify="between" vAlign="center" wrap="wrap">
                <Heading level={2}><TextLink href={`/dashboard/memos/${mid}`} type="inherit" color="inherit">Memo {String(m.memo_no)}</TextLink></Heading>
                <HStack gap={1.5} vAlign="center">
                  {st === "Out" ? <PieceStateTag state="out" /> : <><StatusDot variant={statusVariant(st)} label={st} /><Text type="label">{st}</Text></>}
                </HStack>
              </HStack>
              <PaidBar paid={num(m.total_paid)} billed={num(m.total_bill)} label={`Memo ${m.memo_no} paid`} />
              <VStack gap={0}>
                {mo.map((o) => (
                  <StatementRow key={`o${o.sr_no}`} label={`Order ${o.sr_no} · ${o.style_no}${o.jewelry_type ? ` · ${o.jewelry_type}` : ""}${o.date_sold ? ` · ${fmtDate(o.date_sold)}` : ""}`} value={usd.format(num(o.sale_price))} />
                ))}
                {mt.map((t) => (
                  <StatementRow key={`t${t.sr_no}`} label={`Trading ${t.sr_no} · ${t.item}${t.date_sold ? ` · ${fmtDate(t.date_sold)}` : ""}`} value={usd.format(num(t.sale_price))} />
                ))}
                {mp.map((p, i) => (
                  <StatementRow key={`p${i}`} label={`Payment received ${fmtDate(p.paid_on)}`} value={`−${usd.format(num(p.amount))}`} muted />
                ))}
              </VStack>
              <Divider variant="strong" />
              <HStack gap={6} justify="end" wrap="wrap">
                <Text type="supporting" color="secondary">Billed <Text type="label" hasTabularNumbers>{usd.format(num(m.total_bill))}</Text></Text>
                <Text type="supporting" color="secondary">Paid <Text type="label" hasTabularNumbers>{usd.format(num(m.total_paid))}</Text></Text>
                <Text type="supporting" color="secondary">Balance due <Text type="label" weight="semibold" hasTabularNumbers>{usd.format(num(m.balance))}</Text></Text>
              </HStack>
            </VStack>
          </Card>
        );
      };

  const statusVariant = (t: string) => (t.startsWith("Paid") ? "success" : t.startsWith("Partial") ? "warning" : t.startsWith("Unpaid") ? "error" : "neutral");

  return (
    <VStack gap={6} maxWidth={896}>
      <HStack gap={3} justify="between" vAlign="start" wrap="wrap">
        <VStack gap={1}>
          <TextLink href="/dashboard/buyers" type="supporting" className="print:hidden"><HStack gap={1} vAlign="center" as="span"><ArrowLeft className="size-4" aria-hidden />All buyers</HStack></TextLink>
          <Heading level={1} type="display-2">Statement: {buyer.name}</Heading>
          <Text color="secondary">As of {fmtDate(today)} · {memos.length} {memos.length === 1 ? "memo" : "memos"}</Text>
        </VStack>
        <HStack gap={2} wrap="wrap" className="print:hidden">
          <Button href={`/dashboard/buyers/${id}/invoice`} label="Combined invoice" icon={<FileText className="size-4" aria-hidden />} />
          <PrintButton />
        </HStack>
      </HStack>

      <Card padding={6}>
        <VStack gap={4}>
          <VStack gap={0}>
            <StatementLine label="Total billed" value={usd.format(billed)} />
            <Divider />
            <StatementLine label="Total paid" value={usd.format(paid)} />
            <Divider variant="strong" />
            <StatementLine label="Balance due" value={usd.format(due)} isTotal />
            <VStack gap={0.5} as="span" aria-hidden>
              <Divider variant="strong" />
              <Divider variant="strong" />
            </VStack>
          </VStack>
          <PaidBar paid={paid} billed={billed} label={`Share of ${buyer.name}'s billed amount that is paid`} />
        </VStack>
      </Card>
      {allIds.length > memos.length && <Text type="supporting" color="secondary" className="print:hidden">Showing the latest {MAX_MEMOS} memos.</Text>}

      <BuyerPaymentPanel buyerId={id} memos={openMemos} />

      {memos.length === 0 && <Card padding={5}><Text color="secondary">No memos for this buyer yet.</Text></Card>}
      {/* Memos still owing money are shown in full. Paid memos fold into one register on screen; the printed statement keeps every memo in full. */}
      {openOnes.map((m) => memoCard(m))}
      {paidOnes.length > 0 && (
        <Card padding={5} className="print:hidden">
          <VStack gap={3}>
            <VStack gap={1}>
              <Heading level={2}>Paid memos</Heading>
              <Text type="supporting" color="secondary">{paidOnes.length} {paidOnes.length === 1 ? "memo" : "memos"} settled in full</Text>
            </VStack>
            <List hasDividers edge="flush" density="compact" aria-label="Paid memos">
              {paidOnes.map((m) => (
                <ListItem
                  key={String(m.id)}
                  href={`/dashboard/memos/${m.id}`}
                  label={`Memo ${String(m.memo_no)}`}
                  description={fmtDate(String(m.created_at).slice(0, 10))}
                  endContent={
                    <HStack gap={3} vAlign="center" as="span">
                      <Text type="label" hasTabularNumbers>{usd.format(num(m.total_bill))}</Text>
                      <StatusDot variant="success" label={statusOf(m)} />
                    </HStack>
                  }
                />
              ))}
            </List>
          </VStack>
        </Card>
      )}
      {paidOnes.map((m) => memoCard(m, true))}

      {owner && (
        <Card padding={5} className="print:hidden">
          <VStack gap={3}>
            <Heading level={2}>Rename this buyer</Heading>
            <RenameBuyer id={buyer.id} name={buyer.name} />
          </VStack>
        </Card>
      )}
    </VStack>
  );
}

/** One ruled line of a memo on the statement: what it is on the left, the amount on the right. */
function StatementRow({ label, value, muted }: { label: string; value: string; muted?: boolean }) {
  return (
    <HStack gap={3} justify="between" paddingBlock={1.5} className="border-t border-ax-border first:border-t-0">
      <Text color={muted ? "secondary" : "primary"}>{label}</Text>
      <Text hasTabularNumbers color={muted ? "secondary" : "primary"}>{value}</Text>
    </HStack>
  );
}
