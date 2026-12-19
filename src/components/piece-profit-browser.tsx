"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { PAGE_SIZE, buildQuery, fmtDate, num, usd } from "@/lib/ledger";
import { fmtPct, marginPct } from "@/lib/reports";
import { matchText } from "@/lib/order-search";
import { Tile, TileEmpty } from "@/components/tiles";
import { ClientPager } from "@/components/client-pager";

export type PieceRow = {
  kind: string; piece_id: string; sr_no: number; label: string; buyer: string; memo_no: string; date_sold: string | null;
  sale_price: number; cost: number | null; cost_known: boolean; profit: number | null;
  company?: string;   // set on P-Vinere and ADORNET pieces; Vinere orders and trades have none
};
export type PieceInitial = { q: string; kind: string; missing: boolean; page: number };
const input = "mt-1 min-h-11 w-full rounded-md border border-gold-soft bg-white px-3";
const money = (n: number) => <span className={n < 0 ? "text-danger" : ""}>{usd.format(n)}</span>;
const th = (label: string, right?: boolean) => <th key={label} scope="col" className={`px-3 py-2 font-medium whitespace-nowrap ${right ? "text-right" : "text-left"}`}>{label}</th>;
const costMissing = <span className="font-medium text-amber-700">Cost missing</span>;
/** The Type filter: Vinere orders, trades, or one of the other companies. */
export const PIECE_KINDS = ["Order", "Trade", "pvinere", "adornet"] as const;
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

  return (
    <>
      <form role="search" onSubmit={(e) => e.preventDefault()} className="grid gap-3 rounded-md border border-gold-soft bg-white p-4 sm:grid-cols-[2fr_1fr_1fr_auto]">
        <div><label htmlFor="q" className="block text-sm font-medium">Search</label>
          <input id="q" value={q} autoComplete="off" placeholder="Style, item, buyer or memo" onChange={(e) => change(() => setQ(e.target.value))} className={input} /></div>
        <div><label htmlFor="kind" className="block text-sm font-medium">Type</label>
          <select id="kind" value={kind} onChange={(e) => change(() => setKind(e.target.value))} className={input}><option value="">All pieces</option>{PIECE_KINDS.map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}</select></div>
        <div><label htmlFor="missing" className="block text-sm font-medium">Cost</label>
          <select id="missing" value={missing ? "1" : ""} onChange={(e) => change(() => setMissing(e.target.value === "1"))} className={input}><option value="">All sold pieces</option><option value="1">Cost missing</option></select></div>
        <button type="button" onClick={() => change(() => { setQ(""); setKind(""); setMissing(false); })} disabled={!anyFilter} className="min-h-11 self-end rounded-md border border-gold-soft bg-white px-4 text-sm font-semibold hover:bg-parchment disabled:opacity-40">Clear</button>
      </form>
      <p role="status" aria-live="polite" className="text-sm text-ink-soft">{filtered.length} sold {filtered.length === 1 ? "piece" : "pieces"}. Profit = sale price minus cost.</p>

      <div className="hidden overflow-x-auto rounded-md border border-gold-soft bg-white md:block">
        <table className="w-full min-w-[56rem] text-sm">
          <caption className="sr-only">Profit per piece</caption>
          <thead className="bg-parchment"><tr>{th("Type")}{th("Sr. No.")}{th("Style / item")}{th("Sold to")}{th("Memo")}{th("Date sold")}{th("Sale price", true)}{th("Cost", true)}{th("Profit", true)}{th("Margin", true)}</tr></thead>
          <tbody className="divide-y divide-gold-soft">
            {visible.map((p) => {
              const known = p.cost_known === true;
              return (
                <tr key={`${p.kind}-${p.piece_id}`} className="hover:bg-ivory">
                  <td className="px-3 py-2 whitespace-nowrap">{KIND_LABEL[kindOf(p)]}</td>
                  <td className="px-3 py-2"><Link href={href(p)} className="font-medium text-forest underline underline-offset-4">{p.sr_no}</Link></td>
                  <td className="px-3 py-2">{p.label}</td><td className="px-3 py-2">{p.buyer}</td><td className="px-3 py-2">{p.memo_no}</td>
                  <td className="px-3 py-2 whitespace-nowrap">{fmtDate(p.date_sold)}</td>
                  <td className="px-3 py-2 text-right">{usd.format(num(p.sale_price))}</td>
                  <td className="px-3 py-2 text-right">{known ? usd.format(num(p.cost)) : "—"}</td>
                  <td className="px-3 py-2 text-right font-medium">{known ? money(num(p.profit)) : costMissing}</td>
                  <td className="px-3 py-2 text-right">{known ? fmtPct(marginPct(num(p.profit), num(p.sale_price))) : "—"}</td>
                </tr>
              );
            })}
            {visible.length === 0 && <tr><td colSpan={10} className="px-3 py-10 text-center text-ink-soft">No sold pieces match.</td></tr>}
          </tbody>
        </table>
      </div>

      <ul className="space-y-3 md:hidden" aria-label="Profit per piece">
        {visible.map((p) => {
          const known = p.cost_known === true;
          return (
            <Tile key={`${p.kind}-${p.piece_id}`} title={`${KIND_LABEL[kindOf(p)]} #${p.sr_no} · ${p.label}`} subtitle={p.buyer}
              right={<p className="font-medium">{known ? money(num(p.profit)) : costMissing}</p>}
              facts={[["Sold to", p.buyer], ["Memo", p.memo_no], ["Date sold", fmtDate(p.date_sold)], ["Sale price", usd.format(num(p.sale_price))], ["Cost", known ? usd.format(num(p.cost)) : "—"], ["Margin", known ? fmtPct(marginPct(num(p.profit), num(p.sale_price))) : "—"]]}
              href={href(p)} hrefLabel="Open / edit" />
          );
        })}
        {visible.length === 0 && <TileEmpty>No sold pieces match.</TileEmpty>}
      </ul>
      <ClientPager page={current} pages={pages} onPage={setPage} />
    </>
  );
}
