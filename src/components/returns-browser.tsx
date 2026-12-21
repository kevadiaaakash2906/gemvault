"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@astryxdesign/core/Card";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Pagination } from "@astryxdesign/core/Pagination";
import { VStack } from "@astryxdesign/core/Stack";
import { Table, type TableColumn } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { PAGE_SIZE, buildQuery, fmtDate, num, usd } from "@/lib/ledger";
import { matchText } from "@/lib/order-search";

export type ReturnRow = {
  id: string; kind: string; piece_id: string; sr_no: number; label: string; buyer: string; memo_no: string; sale_price: number; refund: number;
  reason: string; returned_on: string; date_sold: string | null; created_at: string;
};
type Row = ReturnRow & Record<string, unknown>;
const href = (r: ReturnRow) => `/dashboard/${r.kind === "order" ? "orders" : "trading"}/${r.piece_id}`;

const COLUMNS: TableColumn<Row>[] = [
  { key: "returned_on", header: "Returned", renderCell: (r) => <Link href={`/dashboard/returns/${r.id}`} type="label">{fmtDate(r.returned_on)}</Link> },
  {
    key: "label", header: "Piece",
    renderCell: (r) => (
      <VStack gap={0}>
        <Link href={href(r)} type="label" color="inherit">{r.label}</Link>
        <Text type="supporting" color="secondary">{r.kind === "order" ? "Order" : "Trade"} #{r.sr_no}</Text>
      </VStack>
    ),
  },
  { key: "buyer", header: "Buyer" },
  { key: "memo_no", header: "Memo" },
  { key: "sale_price", header: "Sale price", align: "end", renderCell: (r) => <Text hasTabularNumbers>{usd.format(num(r.sale_price))}</Text> },
  { key: "refund", header: "Refund", align: "end", renderCell: (r) => <Text type="label" hasTabularNumbers color={num(r.refund) > 0 ? "primary" : "secondary"}>{num(r.refund) > 0 ? usd.format(num(r.refund)) : "—"}</Text> },
  { key: "reason", header: "Reason", renderCell: (r) => <Text type="supporting">{r.reason}</Text> },
];

/** Every return, newest first and searchable: an Astryx table on wide screens, a divided list on phones. */
export function ReturnsBrowser({ rows, initial }: { rows: ReturnRow[]; initial: { q: string; page: number } }) {
  const [q, setQ] = useState(initial.q);
  const [page, setPage] = useState(initial.page);
  const filtered = useMemo(() => rows.filter((r) => matchText([r.label, r.buyer, r.memo_no, r.reason], q))
    .sort((a, b) => String(b.returned_on).localeCompare(String(a.returned_on)) || String(b.created_at).localeCompare(String(a.created_at))), [rows, q]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  useEffect(() => {
    const qs = buildQuery({ q: q.trim() || undefined, page: current > 1 ? String(current) : undefined });
    window.history.replaceState(null, "", `/dashboard/returns${qs}`);
  }, [q, current]);

  const empty = <Text color="secondary" justify="center" display="block">{rows.length === 0 ? "No returns yet. To record one, open the piece and choose Return this piece." : "No returns match. Try another search."}</Text>;

  return (
    <>
      <Card padding={4}>
        <form role="search" onSubmit={(e) => e.preventDefault()}>
          <TextInput type="search" label="Search" placeholder="Style, item, buyer, memo or reason" value={q} hasClear onChange={(v) => { setQ(v); setPage(1); }} />
        </form>
      </Card>

      <Text type="supporting" color="secondary" role="status" aria-live="polite">{filtered.length === rows.length ? `${rows.length} ${rows.length === 1 ? "return" : "returns"}` : `Showing ${filtered.length} of ${rows.length} returns`}</Text>

      <Card padding={0}>
        <VStack className="hidden lg:flex">
          <Table<Row> data={visible as Row[]} columns={COLUMNS} idKey="id" density="compact" hasHover verticalAlign="top" aria-label="Returns" emptyState={empty} />
        </VStack>
        <VStack className="lg:hidden">
          {visible.length === 0 ? <VStack padding={6}>{empty}</VStack> : (
            <List hasDividers edge="padded" aria-label="Returns">
              {visible.map((r) => (
                <ListItem
                  key={r.id}
                  href={`/dashboard/returns/${r.id}`}
                  align="start"
                  label={`${r.label} · ${r.buyer}`}
                  description={`${r.kind === "order" ? "Order" : "Trade"} #${r.sr_no} · returned ${fmtDate(r.returned_on)}${num(r.refund) > 0 ? ` · refund ${usd.format(num(r.refund))}` : ""} · ${r.reason}`}
                  endContent={<Text type="label" hasTabularNumbers>{usd.format(num(r.sale_price))}</Text>}
                />
              ))}
            </List>
          )}
        </VStack>
      </Card>

      {pages > 1 && <Pagination page={current} totalPages={pages} onChange={setPage} label="Return pages" />}
    </>
  );
}
