"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { PAGE_SIZE, buildQuery, fmtDate, num, usd } from "@/lib/ledger";
import { matchText } from "@/lib/order-search";
import { Tile, TileEmpty } from "@/components/tiles";
import { ClientPager } from "@/components/client-pager";

export type ExpenseRow = { id: string; sr_no: number; expense_date: string; category: string; description: string; amount: number; seller: string | null; notes: string | null };
export type ExpenseInitial = { q: string; category: string; page: number };
const input = "mt-1 min-h-11 w-full rounded-md border border-gold-soft bg-white px-3";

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

  return (
    <>
      <form role="search" onSubmit={(e) => e.preventDefault()} className="grid gap-3 rounded-md border border-gold-soft bg-white p-4 sm:grid-cols-[2fr_1fr_auto]">
        <div><label htmlFor="q" className="block text-sm font-medium">Search</label>
          <input id="q" value={q} autoComplete="off" placeholder="Description, seller, category, notes" onChange={(e) => change(() => setQ(e.target.value))} className={input} /></div>
        <div><label htmlFor="category" className="block text-sm font-medium">Category</label>
          <select id="category" value={category} onChange={(e) => change(() => setCategory(e.target.value))} className={input}><option value="">All</option>{cats.map((c) => <option key={c}>{c}</option>)}</select></div>
        <button type="button" onClick={() => change(() => { setQ(""); setCategory(""); })} disabled={!anyFilter} className="min-h-11 self-end rounded-md border border-gold-soft bg-white px-4 text-sm font-semibold hover:bg-parchment disabled:opacity-40">Clear</button>
      </form>

      <p role="status" aria-live="polite" className="text-sm text-ink-soft">
        {filtered.length === rows.length ? `${rows.length} ${rows.length === 1 ? "entry" : "entries"}` : `Showing ${filtered.length} of ${rows.length} entries · ${usd.format(shownTotal)}`}
      </p>

      <div className="hidden overflow-x-auto rounded-md border border-gold-soft bg-white md:block">
        <table className="w-full min-w-[44rem] text-sm">
          <caption className="sr-only">Expenses</caption>
          <thead className="bg-parchment"><tr className="text-left"><th className="px-3 py-2 font-medium">Sr. No.</th><th className="px-3 py-2 font-medium">Date</th><th className="px-3 py-2 font-medium">Category</th><th className="px-3 py-2 font-medium">Description</th><th className="px-3 py-2 text-right font-medium">Amount</th><th className="px-3 py-2 font-medium">Seller</th><th className="px-3 py-2 font-medium">Notes</th></tr></thead>
          <tbody className="divide-y divide-gold-soft">
            {visible.map((e) => (
              <tr key={e.id} className="hover:bg-ivory">
                <td className="px-3 py-2">{manage ? <Link href={`/dashboard/expenses/${e.id}`} className="font-medium text-forest underline underline-offset-4">{e.sr_no}</Link> : e.sr_no}</td>
                <td className="px-3 py-2 whitespace-nowrap">{fmtDate(e.expense_date)}</td><td className="px-3 py-2">{e.category}</td><td className="px-3 py-2">{e.description}</td>
                <td className="px-3 py-2 text-right">{usd.format(num(e.amount))}</td><td className="px-3 py-2">{e.seller ?? "—"}</td><td className="px-3 py-2">{e.notes ?? ""}</td>
              </tr>
            ))}
            {visible.length === 0 && <tr><td colSpan={7} className="px-3 py-10 text-center text-ink-soft">{rows.length === 0 ? "No expenses yet." : "No expenses match. Try clearing the filters."}</td></tr>}
          </tbody>
        </table>
      </div>

      <ul className="space-y-3 md:hidden" aria-label="Expenses">
        {visible.map((e) => (
          <Tile key={e.id} title={e.description} subtitle={`${e.category} · ${fmtDate(e.expense_date)}`}
            right={<p className="font-medium">{usd.format(num(e.amount))}</p>}
            facts={[["Sr. No.", e.sr_no], ["Seller", e.seller ?? "—"], ["Notes", e.notes ?? "—"]]}
            href={manage ? `/dashboard/expenses/${e.id}` : undefined} hrefLabel="Open / edit" />
        ))}
        {visible.length === 0 && <TileEmpty>{rows.length === 0 ? "No expenses yet." : "No expenses match."}</TileEmpty>}
      </ul>
      <ClientPager page={current} pages={pages} onPage={setPage} />
    </>
  );
}
