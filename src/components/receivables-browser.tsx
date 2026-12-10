"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { PAGE_SIZE, buildQuery, fmtDate, num, usd } from "@/lib/ledger";
import { matchText } from "@/lib/order-search";
import { AMBER_AFTER_DAYS, RED_AFTER_DAYS, ageTone, daysWaiting, waitingLabel, type AgeTone } from "@/lib/reports";
import { Tile, TileEmpty } from "@/components/tiles";
import { ClientPager } from "@/components/client-pager";

export type ReceivableRow = {
  buyer_id: string; buyer: string; memos: number; open_memos: number; total_billed: number; total_paid: number; balance_due: number; oldest_unpaid_on: string | null;
};
type SortKey = "balance" | "oldest" | "buyer";
export type ReceivablesInitial = { q: string; show: "owing" | "all"; sort: SortKey; page: number };
const SORT_OPTIONS: [SortKey, string][] = [["balance", "Biggest balance"], ["oldest", "Longest waiting"], ["buyer", "Buyer name"]];
const TONE: Record<AgeTone, string> = { ok: "", amber: "font-medium text-amber-700", red: "font-semibold text-danger" };
const input = "mt-1 min-h-11 w-full rounded-md border border-gold-soft bg-white px-3";
const memosHref = (buyer: string) => `/dashboard/memos${buildQuery({ q: buyer })}`;
const wait = (since: string | null) => {
  const d = daysWaiting(since);
  return <span className={TONE[ageTone(d)]}>{waitingLabel(d)}</span>;
};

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
  const empty = show === "owing" && !q.trim() ? "Nobody owes you anything right now." : "No buyers match.";

  useEffect(() => {
    const qs = buildQuery({ q: q.trim() || undefined, show: show === "all" ? "all" : undefined, sort: sort === "balance" ? undefined : sort, page: current > 1 ? String(current) : undefined });
    window.history.replaceState(null, "", `/dashboard/receivables${qs}`);
  }, [q, show, sort, current]);

  const change = (fn: () => void) => { fn(); setPage(1); };

  return (
    <>
      <form role="search" onSubmit={(e) => e.preventDefault()} className="grid gap-3 rounded-md border border-gold-soft bg-white p-4 sm:grid-cols-[2fr_1fr_1fr]">
        <div><label htmlFor="q" className="block text-sm font-medium">Search buyer</label>
          <input id="q" value={q} autoComplete="off" onChange={(e) => change(() => setQ(e.target.value))} className={input} /></div>
        <div><label htmlFor="show" className="block text-sm font-medium">Show</label>
          <select id="show" value={show} onChange={(e) => change(() => setShow(e.target.value === "all" ? "all" : "owing"))} className={input}><option value="owing">Buyers who owe me</option><option value="all">All buyers</option></select></div>
        <div><label htmlFor="sort" className="block text-sm font-medium">Sort by</label>
          <select id="sort" value={sort} onChange={(e) => change(() => setSort(e.target.value as SortKey))} className={input}>{SORT_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
      </form>

      <p role="status" aria-live="polite" className="text-sm text-ink-soft">{filtered.length} {filtered.length === 1 ? "buyer" : "buyers"}</p>

      <div className="hidden overflow-x-auto rounded-md border border-gold-soft bg-white md:block">
        <table className="w-full min-w-[44rem] text-sm">
          <caption className="sr-only">Who owes me</caption>
          <thead className="bg-parchment"><tr className="text-left">
            <th scope="col" className="px-3 py-2 font-medium">Buyer</th><th scope="col" className="px-3 py-2 text-right font-medium">Total billed</th><th scope="col" className="px-3 py-2 text-right font-medium">Total paid</th><th scope="col" className="px-3 py-2 text-right font-medium">Balance due</th><th scope="col" className="px-3 py-2 font-medium">Oldest unpaid bill</th><th scope="col" className="px-3 py-2 font-medium">Waiting</th>
          </tr></thead>
          <tbody className="divide-y divide-gold-soft">
            {visible.map((r) => (
              <tr key={r.buyer_id} className="hover:bg-ivory">
                <td className="px-3 py-2"><Link href={memosHref(r.buyer)} className="font-medium text-forest underline underline-offset-4">{r.buyer}</Link><p className="text-xs text-ink-soft">{r.open_memos} open {r.open_memos === 1 ? "memo" : "memos"} of {r.memos}</p></td>
                <td className="px-3 py-2 text-right">{usd.format(num(r.total_billed))}</td><td className="px-3 py-2 text-right">{usd.format(num(r.total_paid))}</td>
                <td className="px-3 py-2 text-right font-medium">{usd.format(num(r.balance_due))}</td>
                <td className="px-3 py-2 whitespace-nowrap">{fmtDate(r.oldest_unpaid_on)}</td><td className="px-3 py-2 whitespace-nowrap">{wait(r.oldest_unpaid_on)}</td>
              </tr>
            ))}
            {visible.length === 0 && <tr><td colSpan={6} className="px-3 py-10 text-center text-ink-soft">{empty}</td></tr>}
          </tbody>
        </table>
      </div>

      <ul className="space-y-3 md:hidden" aria-label="Who owes me">
        {visible.map((r) => (
          <Tile key={r.buyer_id} title={r.buyer} subtitle={`${r.open_memos} open ${r.open_memos === 1 ? "memo" : "memos"}`}
            right={<><p className="font-medium">{usd.format(num(r.balance_due))}</p><p>{wait(r.oldest_unpaid_on)}</p></>}
            facts={[["Total billed", usd.format(num(r.total_billed))], ["Total paid", usd.format(num(r.total_paid))], ["Balance due", usd.format(num(r.balance_due))], ["Oldest unpaid bill", fmtDate(r.oldest_unpaid_on)], ["Waiting", wait(r.oldest_unpaid_on)], ["Memos", r.memos]]}
            href={memosHref(r.buyer)} hrefLabel="View memos and record payment" />
        ))}
        {visible.length === 0 && <TileEmpty>{empty}</TileEmpty>}
      </ul>

      <ClientPager page={current} pages={pages} onPage={setPage} />
      <p className="text-sm text-ink-soft">Payments are recorded against a whole memo, so a part-paid memo counts as waiting from the date of its earliest sale. Amber: {AMBER_AFTER_DAYS}+ days. Red: {RED_AFTER_DAYS}+ days.</p>
    </>
  );
}
