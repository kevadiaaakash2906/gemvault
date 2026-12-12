"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { PAGE_SIZE, buildQuery, num, usd } from "@/lib/ledger";
import { matchText } from "@/lib/order-search";
import { Tile, TileEmpty, type Fact } from "@/components/tiles";
import { ClientPager } from "@/components/client-pager";
import { MemoRef, type HoldInfo } from "@/components/orders-browser";

export type AdornetRow = {
  id: string; sr_no: number; style_no: string; jewelry_type: string | null; diamond_shape: string | null; in_ct: number | null;
  sale_price: number | null; memo_id: string | null; memo_no: string | null; payment_status: string;
};
const STATUSES = ["Not Sold", "Out", "Unpaid", "Partial", "Paid"];
const input = "mt-1 min-h-11 w-full rounded-md border border-gold-soft bg-white px-3";
const th = (label: string, right?: boolean) => <th key={label} scope="col" className={`px-3 py-2 font-medium whitespace-nowrap ${right ? "text-right" : "text-left"}`}>{label}</th>;

const badge = (s: string) => {
  const c = s === "Paid" ? "bg-emerald-100 text-emerald-900" : s === "Partial" ? "bg-amber-100 text-amber-900" : s === "Unpaid" ? "bg-red-100 text-red-900" : s === "Out" ? "bg-sky-100 text-sky-900" : "bg-parchment text-ink-soft";
  return <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${c}`}>{s}</span>;
};
const effective = (r: AdornetRow, holds: Record<string, HoldInfo>) => (r.payment_status === "Not Sold" && holds[r.id] ? "Out" : r.payment_status);

/** The ADORNET Jewels.in list. All rows are loaded once; search, filter and paging happen in the browser. */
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
  const price = (id: string) => (purchase[id] ? usd.format(purchase[id]) : "—");

  return (
    <>
      <form role="search" onSubmit={(e) => e.preventDefault()} className="grid gap-3 rounded-md border border-gold-soft bg-white p-4 sm:grid-cols-[2fr_1fr_auto]">
        <div><label htmlFor="q" className="block text-sm font-medium">Search</label>
          <input id="q" value={q} autoComplete="off" placeholder="Style no, type, shape, memo, out with" onChange={(e) => change(() => setQ(e.target.value))} className={input} /></div>
        <div><label htmlFor="status" className="block text-sm font-medium">Payment status</label>
          <select id="status" value={status} onChange={(e) => change(() => setStatus(e.target.value))} className={input}>
            <option value="">All</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></div>
        <button type="button" onClick={() => change(() => { setQ(""); setStatus(""); })} disabled={!anyFilter} className="min-h-11 self-end rounded-md border border-gold-soft bg-white px-4 text-sm font-semibold hover:bg-parchment disabled:opacity-40">Clear</button>
      </form>
      <p role="status" aria-live="polite" className="text-sm text-ink-soft">{filtered.length === rows.length ? `${rows.length} ${rows.length === 1 ? "piece" : "pieces"}` : `Showing ${filtered.length} of ${rows.length} pieces`}</p>

      <div className="hidden overflow-x-auto rounded-md border border-gold-soft bg-white md:block">
        <table className="w-full min-w-[52rem] text-sm">
          <caption className="sr-only">ADORNET Jewels.in</caption>
          <thead className="bg-parchment"><tr>{th("Sr. No.")}{th("Style No.")}{th("Jewelry Type")}{th("Diamond Shape")}{th("Carat Weight", true)}{th("Purchase Price", true)}{th("Sale Price", true)}{th("Memo")}{th("Payment Status")}{th("Out With")}</tr></thead>
          <tbody className="divide-y divide-gold-soft">
            {visible.map((r) => (
              <tr key={r.id} className="hover:bg-ivory">
                <td className="px-3 py-2"><Link href={`/dashboard/adornet/${r.id}`} className="font-medium text-forest underline underline-offset-4">{r.sr_no}</Link></td>
                <td className="px-3 py-2 font-mono">{r.style_no}</td>
                <td className="px-3 py-2">{r.jewelry_type ?? "—"}</td>
                <td className="px-3 py-2">{r.diamond_shape ?? "—"}</td>
                <td className="px-3 py-2 text-right">{r.in_ct ?? "—"}</td>
                <td className="px-3 py-2 text-right">{price(r.id)}</td>
                <td className="px-3 py-2 text-right">{r.sale_price !== null ? usd.format(num(r.sale_price)) : "—"}</td>
                <td className="px-3 py-2"><MemoRef memoId={r.memo_id} memoNo={r.memo_no} hold={holds[r.id]} /></td>
                <td className="px-3 py-2">{badge(effective(r, holds))}</td>
                <td className="px-3 py-2">{holds[r.id]?.held_by ?? "—"}</td>
              </tr>
            ))}
            {visible.length === 0 && <tr><td colSpan={10} className="px-3 py-10 text-center text-ink-soft">{rows.length === 0 ? "No pieces yet." : "No pieces match. Try clearing the filters."}</td></tr>}
          </tbody>
        </table>
      </div>

      <ul className="space-y-3 md:hidden" aria-label="ADORNET pieces">
        {visible.map((r) => {
          const facts: Fact[] = [
            ["Jewelry Type", r.jewelry_type ?? "—"], ["Diamond Shape", r.diamond_shape ?? "—"], ["Carat Weight", r.in_ct ?? "—"], ["Purchase Price", price(r.id)],
            ["Sale Price", r.sale_price !== null ? usd.format(num(r.sale_price)) : "—"],
            ["Memo", <MemoRef key="m" memoId={r.memo_id} memoNo={r.memo_no} hold={holds[r.id]} />], ["Out With", holds[r.id]?.held_by ?? "—"],
          ];
          return (
            <Tile key={r.id} title={`#${r.sr_no} · ${r.style_no}`} subtitle={[r.jewelry_type, r.diamond_shape].filter(Boolean).join(" · ")}
              right={<><p className="font-medium">{r.sale_price !== null ? usd.format(num(r.sale_price)) : "Not sold"}</p>{badge(effective(r, holds))}</>}
              facts={facts} href={`/dashboard/adornet/${r.id}`} hrefLabel="Open" />
          );
        })}
        {visible.length === 0 && <TileEmpty>{rows.length === 0 ? "No pieces yet." : "No pieces match."}</TileEmpty>}
      </ul>
      <ClientPager page={current} pages={pages} onPage={setPage} />
    </>
  );
}
