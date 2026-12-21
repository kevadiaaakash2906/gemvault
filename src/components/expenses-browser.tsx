"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Pagination } from "@astryxdesign/core/Pagination";
import { Selector } from "@astryxdesign/core/Selector";
import { VStack } from "@astryxdesign/core/Stack";
import { Table, type TableColumn } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { PAGE_SIZE, buildQuery, fmtDate, num, usd } from "@/lib/ledger";
import { matchText } from "@/lib/order-search";

export type ExpenseRow = { id: string; sr_no: number; expense_date: string; category: string; description: string; amount: number; seller: string | null; notes: string | null };
export type ExpenseInitial = { q: string; category: string; page: number };
type Row = ExpenseRow & Record<string, unknown>;

/** Every expense, searchable and filterable by category: an Astryx table on wide screens, a divided list on phones. */
export function ExpensesBrowser({ rows, manage, initial }: { rows: ExpenseRow[]; manage: boolean; initial: ExpenseInitial }) {
  const [q, setQ] = useState(initial.q);
  const [category, setCategory] = useState(initial.category);
  const [page, setPage] = useState(initial.page);

  const cats = useMemo(() => [...new Set(rows.map((r) => r.category))].sort(), [rows]);
  const filtered = useMemo(() => rows
    .filter((r) => (!category || r.category === category) && matchText([r.description, r.seller, r.notes, r.category], q))
    .sort((a, b) => String(b.expense_date).localeCompare(String(a.expense_date)) || b.sr_no - a.sr_no), [rows, q, category]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const anyFilter = !!(q.trim() || category);
  const shownTotal = filtered.reduce((n, r) => n + num(r.amount), 0);

  useEffect(() => {
    const qs = buildQuery({ q: q.trim() || undefined, category: category || undefined, page: current > 1 ? String(current) : undefined });
    window.history.replaceState(null, "", `/dashboard/expenses${qs}`);
  }, [q, category, current]);

  const change = (fn: () => void) => { fn(); setPage(1); };
  const empty = <Text color="secondary" justify="center" display="block">{rows.length === 0 ? "No expenses yet. Add the first one with Add expense." : "No expenses match. Try clearing the filters."}</Text>;

  const columns: TableColumn<Row>[] = [
    { key: "sr_no", header: "Sr. No.", renderCell: (e) => (manage ? <Link href={`/dashboard/expenses/${e.id}`} type="label">{e.sr_no}</Link> : <Text hasTabularNumbers>{e.sr_no}</Text>) },
    { key: "expense_date", header: "Date", renderCell: (e) => <Text type="supporting" color="secondary">{fmtDate(e.expense_date)}</Text> },
    { key: "category", header: "Category" },
    { key: "description", header: "Description" },
    { key: "amount", header: "Amount", align: "end", renderCell: (e) => <Text type="label" hasTabularNumbers>{usd.format(num(e.amount))}</Text> },
    { key: "seller", header: "Seller", renderCell: (e) => <Text color={e.seller ? "primary" : "secondary"}>{e.seller || "—"}</Text> },
    { key: "notes", header: "Notes", renderCell: (e) => <Text type="supporting" color="secondary">{e.notes ?? ""}</Text> },
  ];

  return (
    <>
      <Card padding={4}>
        <form role="search" onSubmit={(e) => e.preventDefault()} className="grid gap-3 sm:grid-cols-4 sm:items-end">
          <VStack className="sm:col-span-2"><TextInput type="search" label="Search" placeholder="Description, seller, category, notes" value={q} hasClear onChange={(v) => change(() => setQ(v))} /></VStack>
          <Selector label="Category" value={category || "all"} options={[{ value: "all", label: "All" }, ...cats.map((c) => ({ value: c, label: c }))]} onChange={(v) => change(() => setCategory(!v || v === "all" ? "" : v))} />
          <Button label="Clear filters" variant="ghost" isDisabled={!anyFilter} onClick={() => change(() => { setQ(""); setCategory(""); })} />
        </form>
      </Card>

      <Text type="supporting" color="secondary" role="status" aria-live="polite">
        {filtered.length === rows.length ? `${rows.length} ${rows.length === 1 ? "entry" : "entries"}` : `Showing ${filtered.length} of ${rows.length} entries · ${usd.format(shownTotal)}`}
      </Text>

      <Card padding={0}>
        <VStack className="hidden lg:flex">
          <Table<Row> data={visible as Row[]} columns={columns} idKey="id" density="compact" hasHover aria-label="Expenses" emptyState={empty} />
        </VStack>
        <VStack className="lg:hidden">
          {visible.length === 0 ? <VStack padding={6}>{empty}</VStack> : (
            <List hasDividers edge="padded" aria-label="Expenses">
              {visible.map((e) => (
                <ListItem
                  key={e.id}
                  href={manage ? `/dashboard/expenses/${e.id}` : undefined}
                  align="start"
                  label={e.description}
                  description={`${e.category} · ${fmtDate(e.expense_date)}${e.seller ? ` · ${e.seller}` : ""}${e.notes ? ` · ${e.notes}` : ""}`}
                  endContent={<Text type="label" hasTabularNumbers>{usd.format(num(e.amount))}</Text>}
                />
              ))}
            </List>
          )}
        </VStack>
      </Card>

      {pages > 1 && <Pagination page={current} totalPages={pages} onChange={setPage} label="Expense pages" />}
    </>
  );
}
