import type { ReactNode } from "react";
import { Gem, Pencil } from "lucide-react";
import { AspectRatio } from "@astryxdesign/core/AspectRatio";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Link } from "@astryxdesign/core/Link";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Heading, Text } from "@astryxdesign/core/Text";
import { BackLink } from "@/components/back-link";
import { Facts } from "@/components/facts";
import { InvoiceLink } from "@/components/invoice-link";
import { KpiStrip, type Kpi } from "@/components/kpi";
import type { Hold } from "@/components/order-hold-panel";
import { PaymentTag, PieceStateTag, pieceState } from "@/components/piece-state";
import { daysWaiting } from "@/lib/reports";
import { fmtDate, num, usd } from "@/lib/ledger";

type Fact = [string, ReactNode];
/** The sale side of a piece, the same on order_overview and trade_overview. */
export type PieceSale = {
  sale_price: number | null; date_sold: string | null; sold_to: string | null; memo_id: string | null; memo_no: string | null;
  memo_balance: number | null; payment_status: string;
};

/**
 * One piece, opened to read: its photo, state and money first, then its details. Used by Orders, P-Vinere, Trading and
 * ADORNET. The edit form opens at ?edit=1, so nothing on this page can be changed by accident.
 */
export function PieceView({ path, back, title, name, photo, sale, hold, cost, since, sections, showInvoice, edit, children }: {
  path: string; back: { href: string; label: string }; title: string; name: string;
  /** A photo address, null for "no photo yet"; left out for trading items, which have none. */
  photo?: string | null;
  sale: PieceSale;
  /** Set while a customer has the unsold piece. */
  hold: Hold | null;
  /** What the piece cost in US$; null when none is on file, left out for people who may not see costs. */
  cost?: number | null;
  since: string | null; sections: { title: string; facts: Fact[] }[]; showInvoice: boolean;
  /** Who can change it: everything, only the sale (sellers), or nothing. */
  edit: "all" | "sale" | null;
  /** The panels under the details: out with a customer, return, delete. */
  children?: ReactNode;
}) {
  const sold = sale.sale_price !== null;
  const isOut = !sold && hold !== null;
  const price = num(sale.sale_price);
  const days = daysWaiting(since);
  const kpis: Kpi[] = [];
  if (sold) kpis.push({ label: "Sale price", value: usd.format(price), sub: sale.date_sold ? `sold ${fmtDate(sale.date_sold)}` : "sold" });
  if (cost !== undefined) kpis.push({ label: "Cost", value: cost === null ? "—" : usd.format(cost), sub: cost === null ? "none on file" : "in US dollars" });
  if (sold && cost !== undefined) kpis.push({ label: "Profit", value: cost === null ? "—" : usd.format(price - cost), sub: cost === null ? "needs a cost" : "sale price minus cost", tone: cost !== null && price < cost ? "bad" : undefined });
  if (sold && sale.memo_balance !== null) kpis.push({ label: "Memo balance", value: usd.format(num(sale.memo_balance)), sub: "still owed on the whole memo", tone: num(sale.memo_balance) > 0 ? "warn" : undefined });
  if (!sold && days !== null) kpis.push({ label: "Not sold for", value: `${days} ${days === 1 ? "day" : "days"}`, sub: `since ${fmtDate(since)}` });

  const outFacts: Fact[] = isOut ? [["Who has it", hold.held_by], ["Memo", hold.memo_no], ["Since", fmtDate(hold.held_since)], ["Note", hold.note]] : [];
  const saleFacts: Fact[] = sold ? [
    ["Sold to", sale.sold_to],
    ["Memo", sale.memo_id && sale.memo_no ? <Link key="memo" href={`/dashboard/memos/${sale.memo_id}`}>{sale.memo_no}</Link> : sale.memo_no],
    ["Date sold", sale.date_sold ? fmtDate(sale.date_sold) : null],
  ] : [];
  // Only what is filled in: a page to read should not list empty boxes.
  const cards = [{ title: "Out with a customer", facts: outFacts }, { title: "Sale", facts: saleFacts }, ...sections]
    .map((c) => ({ ...c, facts: c.facts.filter(([, v]) => v !== null && v !== undefined && v !== "") }))
    .filter((c) => c.facts.length > 0);

  return (
    <VStack gap={5} className="max-w-5xl">
      <BackLink href={back.href} label={back.label} />
      <Card padding={5}>
        <HStack gap={5} vAlign="start">
          {photo !== undefined && (
            <AspectRatio ratio={1} fit="cover" className="w-24 shrink-0 overflow-hidden rounded-ax-element sm:w-36">
              {photo
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={photo} alt={`Photo of ${name}`} />
                : <VStack hAlign="center" vAlign="center" gap={1} className="bg-ax-muted"><Gem className="size-6 text-ax-text-secondary" aria-hidden /><Text type="supporting" color="secondary">No photo</Text></VStack>}
            </AspectRatio>
          )}
          <VStack gap={3} className="min-w-0 flex-1">
            <VStack gap={0.5}>
              <Heading level={1} type="display-2">{title}</Heading>
              <Text color="secondary" className="wrap-anywhere">{name}</Text>
            </VStack>
            <HStack gap={2} wrap="wrap">
              <PieceStateTag state={pieceState(sale.payment_status, isOut)} />
              {sold && <PaymentTag status={sale.payment_status} />}
            </HStack>
            <HStack gap={2} wrap="wrap">
              {edit && !sold && !isOut && <Button href={`${path}?edit=1#sale`} label="Record sale" variant="primary" />}
              {edit && (edit === "all" || sold || isOut) && <Button href={`${path}?edit=1`} label={edit === "sale" ? (sold ? "Edit sale" : "Record sale") : "Edit"} variant={sold ? "primary" : "secondary"} icon={<Pencil className="size-4" aria-hidden />} />}
              {showInvoice && sale.memo_id && <InvoiceLink memoId={String(sale.memo_id)} />}
            </HStack>
          </VStack>
        </HStack>
      </Card>

      {kpis.length > 1 && <KpiStrip cards={kpis} label="Money for this piece" />}

      <section aria-label="Details" className={`grid gap-4 sm:grid-cols-2 ${cards.length === 3 ? "lg:grid-cols-3" : ""}`}>
        {cards.map((c) => (
          <Card key={c.title} padding={5}>
            <VStack gap={4}>
              <Heading level={2}>{c.title}</Heading>
              <Facts facts={c.facts} label={c.title} columns={2} isBare />
            </VStack>
          </Card>
        ))}
      </section>
      {children}
    </VStack>
  );
}
