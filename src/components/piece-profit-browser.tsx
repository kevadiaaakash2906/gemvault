"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Pagination } from "@astryxdesign/core/Pagination";
import { Selector } from "@astryxdesign/core/Selector";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Table, proportional, type TableColumn } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { PAGE_SIZE, buildQuery, fmtDate, num, usd } from "@/lib/ledger";
import { PIECE_KINDS, fmtPct, marginPct } from "@/lib/reports";
import { matchText } from "@/lib/order-search";

export type PieceRow = {
  kind: string; piece_id: string; sr_no: number; label: string; buyer: string; memo_no: string; date_sold: string | null;
  sale_price: number; cost: number | null; cost_known: boolean; profit: number | null;
  company?: string;   // set on P-Vinere and ADORNET pieces; Vinere orders and trades have none
};
export type PieceInitial = { q: string; kind: string; missing: boolean; page: number };
type Row = PieceRow & { key: string } & Record<string, unknown>;
const money = (n: number) => <Text type="label" hasTabularNumbers className={n < 0 ? "text-ax-error" : undefined}>{usd.format(n)}</Text>;
const KIND_LABEL: Record<string, string> = { Order: "Vinere", Trade: "Trade", pvinere: "P-Vinere", adornet: "ADORNET" };
const kindOf = (p: PieceRow) => (p.company === "pvinere" || p.company === "adornet" ? p.company : p.kind);
const href = (p: PieceRow) => {
  const k = kindOf(p);
  return `/dashboard/${k === "Order" ? "orders" : k === "Trade" ? "trading" : k}/${p.piece_id}`;
};

/** The "Per piece" profit list. Search and filters work in the browser, so they are instant. */
export function PieceProfitBrowser({ rows, initial }: { rows: PieceRow[]; initial: PieceInitial }) {
  const [q, setQ] = useState(initial.q);
  const [kind, setKind] = useState(initial.kind);
  const [missing, setMissing] = useState(initial.missing);
  const [page, setPage] = useState(initial.page);

  const filtered = useMemo(() => rows
    .filter((r) => (!kind || kindOf(r) === kind) && (!missing || !r.cost_known) && matchText([r.label, r.buyer, r.memo_no], q))
    .sort((a, b) => {
      const x = a.date_sold, y = b.date_sold;
      if (x !== y) { if (!x) return 1; if (!y) return -1; const c = y.localeCompare(x); if (c) return c; }
      return b.sr_no - a.sr_no;
    }), [rows, q, kind, missing]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const anyFilter = !!(q.trim() || kind || missing);

  useEffect(() => {
    const qs = buildQuery({ view: "piece", q: q.trim() || undefined, kind: kind || undefined, missing: missing ? "1" : undefined, page: current > 1 ? String(current) : undefined });
    window.history.replaceState(null, "", `/dashboard/profit${qs}`);
  }, [q, kind, missing, current]);

  const change = (fn: () => void) => { fn(); setPage(1); };

  const empty = <VStack padding={6}><Text color="secondary" justify="center" display="block">No sold pieces match. Try clearing the filters.</Text></VStack>;
  const costMissing = (
    <HStack gap={1.5} vAlign="center" justify="end" as="span">
      <StatusDot variant="warning" label="Cost missing" />
      <Text type="supporting" weight="medium">Cost missing</Text>
    </HStack>
  );
  const columns: TableColumn<Row>[] = [
    { key: "kind", header: "Type", width: proportional(0.7), renderCell: (p) => <Text>{KIND_LABEL[kindOf(p)]}</Text> },
    { key: "sr_no", header: "Sr. No.", width: proportional(0.5), renderCell: (p) => <Link href={href(p)} type="label">{p.sr_no}</Link> },
    { key: "label", header: "Style / item", width: proportional(1.5) },
    { key: "buyer", header: "Sold to" },
    { key: "memo_no", header: "Memo" },
    { key: "date_sold", header: "Date sold", renderCell: (p) => <Text type="supporting" color="secondary">{fmtDate(p.date_sold)}</Text> },
    { key: "sale_price", header: "Sale price", align: "end", renderCell: (p) => <Text hasTabularNumbers>{usd.format(num(p.sale_price))}</Text> },
    { key: "cost", header: "Cost", align: "end", renderCell: (p) => <Text hasTabularNumbers color={p.cost_known ? "primary" : "secondary"}>{p.cost_known ? usd.format(num(p.cost)) : "—"}</Text> },
    { key: "profit", header: "Profit", align: "end", renderCell: (p) => (p.cost_known ? money(num(p.profit)) : costMissing) },
    { key: "margin", header: "Margin", width: proportional(0.6), align: "end", renderCell: (p) => <Text hasTabularNumbers color={p.cost_known ? "primary" : "secondary"}>{p.cost_known ? fmtPct(marginPct(num(p.profit), num(p.sale_price))) : "—"}</Text> },
  ];

  return (
    <>
      <Card padding={4}>
        <form role="search" onSubmit={(e) => e.preventDefault()} className="grid gap-3 sm:grid-cols-5 sm:items-end">
          <VStack className="sm:col-span-2"><TextInput type="search" label="Search" placeholder="Style, item, buyer or memo" value={q} hasClear onChange={(v) => change(() => setQ(v))} /></VStack>
          <Selector label="Type" value={kind || "all"} options={[{ value: "all", label: "All pieces" }, ...PIECE_KINDS.map((k) => ({ value: k, label: KIND_LABEL[k] }))]} onChange={(v) => change(() => setKind(!v || v === "all" ? "" : v))} />
          <Selector label="Cost" value={missing ? "missing" : "all"} options={[{ value: "all", label: "All sold pieces" }, { value: "missing", label: "Cost missing" }]} onChange={(v) => change(() => setMissing(v === "missing"))} />
          <Button label="Clear filters" variant="ghost" isDisabled={!anyFilter} onClick={() => change(() => { setQ(""); setKind(""); setMissing(false); })} />
        </form>
      </Card>
      <Text type="supporting" color="secondary" role="status" aria-live="polite">{filtered.length} sold {filtered.length === 1 ? "piece" : "pieces"}. Profit = sale price minus cost.</Text>

      <Card padding={0}>
        <VStack className="hidden lg:flex">
          <Table<Row> data={visible.map((p) => ({ ...p, key: `${p.kind}-${p.piece_id}` })) as Row[]} columns={columns} idKey="key" density="compact" hasHover aria-label="Profit per piece" emptyState={empty} />
        </VStack>
        <VStack className="lg:hidden">
          {visible.length === 0 ? empty : (
            <List hasDividers edge="padded" aria-label="Profit per piece">
              {visible.map((p) => (
                <ListItem
                  key={`${p.kind}-${p.piece_id}`}
                  href={href(p)}
                  align="start"
                  label={`${KIND_LABEL[kindOf(p)]} #${p.sr_no} · ${p.label}`}
                  description={`${p.buyer}${p.memo_no ? ` · Memo ${p.memo_no}` : ""} · ${fmtDate(p.date_sold)} · sold ${usd.format(num(p.sale_price))}${p.cost_known ? ` · cost ${usd.format(num(p.cost))}` : ""}`}
                  endContent={p.cost_known ? money(num(p.profit)) : costMissing}
                />
              ))}
            </List>
          )}
        </VStack>
      </Card>
      {pages > 1 && <Pagination page={current} totalPages={pages} onChange={setPage} label="Profit pages" />}
    </>
  );
}
