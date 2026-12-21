"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@astryxdesign/core/Card";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Pagination } from "@astryxdesign/core/Pagination";
import { Selector } from "@astryxdesign/core/Selector";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Table, type TableColumn } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { PAGE_SIZE, buildQuery, fmtDate, num, usd } from "@/lib/ledger";
import { matchText } from "@/lib/order-search";
import { AMBER_AFTER_DAYS, RED_AFTER_DAYS, ageTone, daysWaiting, waitingLabel } from "@/lib/reports";

export type ReceivableRow = {
  buyer_id: string; buyer: string; memos: number; open_memos: number; total_billed: number; total_paid: number; balance_due: number; oldest_unpaid_on: string | null;
};
type SortKey = "balance" | "oldest" | "buyer";
export type ReceivablesInitial = { q: string; show: "owing" | "all"; sort: SortKey; page: number };
const SORT_OPTIONS: [SortKey, string][] = [["balance", "Biggest balance"], ["oldest", "Longest waiting"], ["buyer", "Buyer name"]];
const memosHref = (buyer: string) => `/dashboard/memos${buildQuery({ q: buyer })}`;

/** How long the oldest unpaid bill has waited: amber and red dots past the thresholds. */
function Waiting({ since }: { since: string | null }) {
  const d = daysWaiting(since);
  const tone = ageTone(d);
  return (
    <HStack gap={1.5} vAlign="center" as="span">
      {tone !== "ok" && <StatusDot variant={tone === "red" ? "error" : "warning"} label={tone === "red" ? "Long overdue" : "Overdue"} />}
      <Text type="supporting" weight={tone === "ok" ? undefined : "semibold"}>{tone === "red" ? "Long overdue · " : tone === "amber" ? "Overdue · " : ""}{waitingLabel(d)}</Text>
    </HStack>
  );
}

const money = (v: number, strong?: boolean) => (
  <Text type={strong ? "label" : "body"} hasTabularNumbers>{usd.format(v)}</Text>
);

type Row = ReceivableRow & Record<string, unknown>;
const COLUMNS: TableColumn<Row>[] = [
  {
    key: "buyer", header: "Buyer",
    renderCell: (r) => (
      <VStack gap={0}>
        <Link href={memosHref(r.buyer)} type="label">{r.buyer}</Link>
        <Text type="supporting" color="secondary">{r.open_memos} open {r.open_memos === 1 ? "memo" : "memos"} of {r.memos}</Text>
      </VStack>
    ),
  },
  { key: "total_billed", header: "Total billed", align: "end", renderCell: (r) => money(num(r.total_billed)) },
  { key: "total_paid", header: "Total paid", align: "end", renderCell: (r) => money(num(r.total_paid)) },
  { key: "balance_due", header: "Balance due", align: "end", renderCell: (r) => money(num(r.balance_due), true) },
  { key: "oldest_unpaid_on", header: "Oldest unpaid bill", renderCell: (r) => <Text type="supporting" color="secondary">{fmtDate(r.oldest_unpaid_on)}</Text> },
  { key: "waiting", header: "Waiting", renderCell: (r) => <Waiting since={r.oldest_unpaid_on} /> },
];

export function ReceivablesBrowser({ rows, initial }: { rows: ReceivableRow[]; initial: ReceivablesInitial }) {
  const [q, setQ] = useState(initial.q);
  const [show, setShow] = useState(initial.show);
  const [sort, setSort] = useState<SortKey>(initial.sort);
  const [page, setPage] = useState(initial.page);

  const filtered = useMemo(() => {
    const list = rows.filter((r) => (show === "all" || num(r.balance_due) > 0) && matchText([r.buyer], q));
    return [...list].sort((a, b) => {
      if (sort === "balance") return num(b.balance_due) - num(a.balance_due) || a.buyer.localeCompare(b.buyer);
      if (sort === "oldest") {
        const x = a.oldest_unpaid_on ?? "9999-12-31", y = b.oldest_unpaid_on ?? "9999-12-31";
        return x.localeCompare(y) || a.buyer.localeCompare(b.buyer);
      }
      return a.buyer.localeCompare(b.buyer);
    });
  }, [rows, q, show, sort]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const empty = show === "owing" && !q.trim() ? "Nobody owes you anything right now." : "No buyers match. Try another name, or show all buyers.";

  useEffect(() => {
    const qs = buildQuery({ q: q.trim() || undefined, show: show === "all" ? "all" : undefined, sort: sort === "balance" ? undefined : sort, page: current > 1 ? String(current) : undefined });
    window.history.replaceState(null, "", `/dashboard/receivables${qs}`);
  }, [q, show, sort, current]);

  const change = (fn: () => void) => { fn(); setPage(1); };

  return (
    <>
      <Card padding={4}>
        <form role="search" onSubmit={(e) => e.preventDefault()} className="grid gap-3 sm:grid-cols-4 sm:items-end">
          <VStack className="sm:col-span-2"><TextInput type="search" label="Search buyer" placeholder="Buyer name" value={q} hasClear onChange={(v) => change(() => setQ(v))} /></VStack>
          <Selector label="Show" value={show} options={[{ value: "owing", label: "Buyers who owe me" }, { value: "all", label: "All buyers" }]} onChange={(v) => change(() => setShow(v === "all" ? "all" : "owing"))} />
          <Selector label="Sort by" value={sort} options={SORT_OPTIONS.map(([value, label]) => ({ value, label }))} onChange={(v) => v && change(() => setSort(v as SortKey))} />
        </form>
      </Card>

      <Text type="supporting" color="secondary" role="status" aria-live="polite">{filtered.length} {filtered.length === 1 ? "buyer" : "buyers"}</Text>

      <Card padding={0}>
        <section className="hidden lg:block">
          <Table<Row> data={visible as Row[]} columns={COLUMNS} idKey="buyer_id" density="compact" hasHover aria-label="Who owes me"
            emptyState={<VStack padding={6}><Text color="secondary" justify="center" display="block">{empty}</Text></VStack>} />
        </section>
        <section className="lg:hidden">
          {visible.length === 0 ? (
            <VStack padding={6}><Text color="secondary" justify="center" display="block">{empty}</Text></VStack>
          ) : (
            <List hasDividers edge="padded" aria-label="Who owes me">
              {visible.map((r) => (
                <ListItem
                  key={r.buyer_id}
                  href={memosHref(r.buyer)}
                  align="start"
                  label={r.buyer}
                  description={
                    <VStack gap={1} as="span">
                      <Text type="supporting" color="secondary">{r.open_memos} open {r.open_memos === 1 ? "memo" : "memos"} · since {fmtDate(r.oldest_unpaid_on)}</Text>
                      <Waiting since={r.oldest_unpaid_on} />
                    </VStack>
                  }
                  endContent={<Text type="label" hasTabularNumbers>{usd.format(num(r.balance_due))}</Text>}
                />
              ))}
            </List>
          )}
        </section>
      </Card>

      {pages > 1 && <Pagination page={current} totalPages={pages} onChange={setPage} label="Buyer pages" />}
      <Text type="supporting" color="secondary">
        Payments are recorded against a whole memo, so a part-paid memo counts as waiting from the date of its earliest sale. Amber dot: {AMBER_AFTER_DAYS} days or more. Red dot: {RED_AFTER_DAYS} days or more.
      </Text>
    </>
  );
}
