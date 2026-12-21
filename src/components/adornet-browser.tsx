"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Pagination } from "@astryxdesign/core/Pagination";
import { Selector } from "@astryxdesign/core/Selector";
import { VStack } from "@astryxdesign/core/Stack";
import { Table, proportional, type TableColumn } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { PAGE_SIZE, buildQuery, num, usd } from "@/lib/ledger";
import { matchText } from "@/lib/order-search";
import { MemoRef, badge, type HoldInfo } from "@/components/orders-browser";

export type AdornetRow = {
  id: string; sr_no: number; style_no: string; jewelry_type: string | null; diamond_shape: string | null; in_ct: number | null;
  sale_price: number | null; memo_id: string | null; memo_no: string | null; payment_status: string;
};
const STATUSES = ["Not Sold", "Out", "Unpaid", "Partial", "Paid"];
type Row = AdornetRow & Record<string, unknown>;
/** Ten columns: each may shrink to 84px, so the table fits a laptop screen without scrolling sideways. */
const W = proportional(1, { minWidth: 84 });
const effective = (r: AdornetRow, holds: Record<string, HoldInfo>) => (r.payment_status === "Not Sold" && holds[r.id] ? "Out" : r.payment_status);

/** The ADORNET Jewels list. All rows are loaded once; search, filter and paging happen in the browser. */
export function AdornetBrowser({ rows, purchase, holds, initial }: {
  rows: AdornetRow[]; purchase: Record<string, number>; holds: Record<string, HoldInfo>; initial: { q: string; status: string; page: number };
}) {
  const [q, setQ] = useState(initial.q);
  const [status, setStatus] = useState(initial.status);
  const [page, setPage] = useState(initial.page);

  const filtered = useMemo(() => rows
    .filter((r) => (!status || effective(r, holds) === status) && matchText([r.style_no, r.jewelry_type, r.diamond_shape, r.memo_no, holds[r.id]?.held_by, holds[r.id]?.memo_no], q))
    .sort((a, b) => b.sr_no - a.sr_no), [rows, holds, q, status]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const anyFilter = !!(q.trim() || status);

  useEffect(() => {
    const qs = buildQuery({ q: q.trim() || undefined, status: status || undefined, page: current > 1 ? String(current) : undefined });
    window.history.replaceState(null, "", `/dashboard/adornet${qs}`);
  }, [q, status, current]);

  const change = (fn: () => void) => { fn(); setPage(1); };
  /** "Out with X · Memo H-12" for the phone list (the memo link is in the table on wide screens). */
  const where = (r: AdornetRow) => {
    const memo = r.memo_no ?? holds[r.id]?.memo_no;
    return [holds[r.id] ? `Out with ${holds[r.id].held_by}` : null, memo ? `Memo ${memo}` : null].filter(Boolean).join(" · ");
  };
  const price = (id: string) => (purchase[id] ? usd.format(purchase[id]) : "—");

  const empty = <VStack padding={6}><Text color="secondary" justify="center" display="block">{rows.length === 0 ? "No pieces yet. Add the first one with Add piece." : "No pieces match. Try clearing the filters."}</Text></VStack>;
  const columns: TableColumn<Row>[] = [
    { key: "sr_no", header: "Sr. No.", width: proportional(0.6, { minWidth: 64 }), renderCell: (r) => <Link href={`/dashboard/adornet/${r.id}`} type="label">{r.sr_no}</Link> },
    { key: "style_no", header: "Style No.", width: W, renderCell: (r) => <Text hasTabularNumbers>{r.style_no}</Text> },
    { key: "jewelry_type", header: "Jewelry Type", width: W, renderCell: (r) => <Text color={r.jewelry_type ? "primary" : "secondary"}>{r.jewelry_type ?? "—"}</Text> },
    { key: "diamond_shape", header: "Diamond Shape", width: W, renderCell: (r) => <Text color={r.diamond_shape ? "primary" : "secondary"}>{r.diamond_shape ?? "—"}</Text> },
    { key: "in_ct", header: "Carat Weight", width: W, align: "end", renderCell: (r) => <Text hasTabularNumbers>{r.in_ct ?? "—"}</Text> },
    { key: "purchase", header: "Purchase Price", width: W, align: "end", renderCell: (r) => <Text hasTabularNumbers color={purchase[r.id] ? "primary" : "secondary"}>{price(r.id)}</Text> },
    { key: "sale_price", header: "Sale Price", width: W, align: "end", renderCell: (r) => <Text type="label" hasTabularNumbers color={r.sale_price !== null ? "primary" : "secondary"}>{r.sale_price !== null ? usd.format(num(r.sale_price)) : "—"}</Text> },
    { key: "memo_no", header: "Memo", width: W, renderCell: (r) => <MemoRef memoId={r.memo_id} memoNo={r.memo_no} hold={holds[r.id]} /> },
    { key: "payment_status", header: "Payment Status", width: W, renderCell: (r) => badge(effective(r, holds)) },
    { key: "out_with", header: "Out With", width: W, renderCell: (r) => <Text color={holds[r.id] ? "primary" : "secondary"}>{holds[r.id]?.held_by ?? "—"}</Text> },
  ];

  return (
    <>
      <Card padding={4}>
        <form role="search" onSubmit={(e) => e.preventDefault()} className="grid gap-3 sm:grid-cols-4 sm:items-end">
          <VStack className="sm:col-span-2"><TextInput type="search" label="Search" placeholder="Style no, type, shape, memo, out with" value={q} hasClear onChange={(v) => change(() => setQ(v))} /></VStack>
          <Selector label="Payment status" value={status || "all"} options={[{ value: "all", label: "All" }, ...STATUSES.map((x) => ({ value: x, label: x }))]} onChange={(v) => change(() => setStatus(!v || v === "all" ? "" : v))} />
          <Button label="Clear filters" variant="ghost" isDisabled={!anyFilter} onClick={() => change(() => { setQ(""); setStatus(""); })} />
        </form>
      </Card>

      <Text type="supporting" color="secondary" role="status" aria-live="polite">{filtered.length === rows.length ? `${rows.length} ${rows.length === 1 ? "piece" : "pieces"}` : `Showing ${filtered.length} of ${rows.length} pieces`}</Text>

      <Card padding={0}>
        <VStack className="hidden xl:flex">
          <Table<Row> data={visible as Row[]} columns={columns} idKey="id" density="compact" hasHover aria-label="ADORNET Jewels" emptyState={empty} />
        </VStack>
        <VStack className="xl:hidden">
          {visible.length === 0 ? empty : (
            <List hasDividers edge="padded" aria-label="ADORNET pieces">
              {visible.map((r) => (
                <ListItem
                  key={r.id}
                  href={`/dashboard/adornet/${r.id}`}
                  align="start"
                  label={`#${r.sr_no} · ${r.style_no}`}
                  description={
                    <VStack gap={1} as="span">
                      <Text type="supporting" color="secondary">{[r.jewelry_type, r.diamond_shape, r.in_ct != null ? `${r.in_ct} ct` : null].filter(Boolean).join(" · ") || "—"}</Text>
                      {badge(effective(r, holds))}
                      {where(r) && <Text type="supporting" color="secondary">{where(r)}</Text>}
                      {purchase[r.id] ? <Text type="supporting" color="secondary">Purchase {price(r.id)}</Text> : null}
                    </VStack>
                  }
                  endContent={<Text type="label" hasTabularNumbers color={r.sale_price !== null ? "primary" : "secondary"}>{r.sale_price !== null ? usd.format(num(r.sale_price)) : "Not sold"}</Text>}
                />
              ))}
            </List>
          )}
        </VStack>
      </Card>

      {pages > 1 && <Pagination page={current} totalPages={pages} onChange={setPage} label="ADORNET pages" />}
    </>
  );
}
