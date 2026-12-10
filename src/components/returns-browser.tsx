"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { PAGE_SIZE, buildQuery, fmtDate, num, usd } from "@/lib/ledger";
import { matchText } from "@/lib/order-search";
import { Tile, TileEmpty } from "@/components/tiles";
import { ClientPager } from "@/components/client-pager";

export type ReturnRow = {
  id: string; kind: string; piece_id: string; sr_no: number; label: string; buyer: string; memo_no: string; sale_price: number; refund: number;
  reason: string; returned_on: string; date_sold: string | null; created_at: string;
};
const input = "mt-1 min-h-11 w-full rounded-md border border-gold-soft bg-white px-3";
const href = (r: ReturnRow) => `/dashboard/${r.kind === "order" ? "orders" : "trading"}/${r.piece_id}`;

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

  return (
    <>
      <form role="search" onSubmit={(e) => e.preventDefault()} className="grid gap-3 rounded-md border border-gold-soft bg-white p-4 sm:grid-cols-[1fr_auto]">
        <div><label htmlFor="q" className="block text-sm font-medium">Search</label>
          <input id="q" value={q} autoComplete="off" placeholder="Style, item, buyer, memo or reason" onChange={(e) => { setQ(e.target.value); setPage(1); }} className={input} /></div>
        <button type="button" onClick={() => { setQ(""); setPage(1); }} disabled={!q.trim()} className="min-h-11 self-end rounded-md border border-gold-soft bg-white px-4 text-sm font-semibold hover:bg-parchment disabled:opacity-40">Clear</button>
      </form>

      <p role="status" aria-live="polite" className="text-sm text-ink-soft">{filtered.length === rows.length ? `${rows.length} ${rows.length === 1 ? "return" : "returns"}` : `Showing ${filtered.length} of ${rows.length} returns`}</p>

      <div className="hidden overflow-x-auto rounded-md border border-gold-soft bg-white md:block">
        <table className="w-full min-w-[52rem] text-sm">
          <caption className="sr-only">Returns</caption>
          <thead className="bg-parchment"><tr className="text-left">
            <th scope="col" className="px-3 py-2 font-medium">Returned</th><th scope="col" className="px-3 py-2 font-medium">Piece</th><th scope="col" className="px-3 py-2 font-medium">Buyer</th><th scope="col" className="px-3 py-2 font-medium">Memo</th>
            <th scope="col" className="px-3 py-2 text-right font-medium">Sale price</th><th scope="col" className="px-3 py-2 text-right font-medium">Refund</th><th scope="col" className="px-3 py-2 font-medium">Reason</th>
          </tr></thead>
          <tbody className="divide-y divide-gold-soft">
            {visible.map((r) => (
              <tr key={r.id} className="align-top hover:bg-ivory">
                <td className="px-3 py-2 whitespace-nowrap"><Link href={`/dashboard/returns/${r.id}`} className="underline underline-offset-4">{fmtDate(r.returned_on)}</Link></td>
                <td className="px-3 py-2"><Link href={href(r)} className="font-medium text-forest underline underline-offset-4">{r.label}</Link><p className="text-xs text-ink-soft">{r.kind === "order" ? "Order" : "Trade"} #{r.sr_no}</p></td>
                <td className="px-3 py-2">{r.buyer}</td><td className="px-3 py-2">{r.memo_no}</td>
                <td className="px-3 py-2 text-right">{usd.format(num(r.sale_price))}</td>
                <td className="px-3 py-2 text-right">{num(r.refund) > 0 ? usd.format(num(r.refund)) : "—"}</td>
                <td className="px-3 py-2">{r.reason}</td>
              </tr>
            ))}
            {visible.length === 0 && <tr><td colSpan={7} className="px-3 py-10 text-center text-ink-soft">{rows.length === 0 ? "No returns yet." : "No returns match."}</td></tr>}
          </tbody>
        </table>
      </div>

      <ul className="space-y-3 md:hidden" aria-label="Returns">
        {visible.map((r) => (
          <Tile key={r.id} title={`${r.label} · ${r.buyer}`} subtitle={`${r.kind === "order" ? "Order" : "Trade"} #${r.sr_no} · returned ${fmtDate(r.returned_on)}`}
            right={<p className="font-medium">{usd.format(num(r.sale_price))}</p>}
            facts={[["Buyer", r.buyer], ["Memo", r.memo_no], ["Sold on", fmtDate(r.date_sold)], ["Returned", fmtDate(r.returned_on)], ["Sale price", usd.format(num(r.sale_price))], ["Refund", num(r.refund) > 0 ? usd.format(num(r.refund)) : "—"], ["Reason", r.reason]]}
            href={`/dashboard/returns/${r.id}`} hrefLabel="Details" />
        ))}
        {visible.length === 0 && <TileEmpty>{rows.length === 0 ? "No returns yet." : "No returns match."}</TileEmpty>}
      </ul>
      <ClientPager page={current} pages={pages} onPage={setPage} />
    </>
  );
}
