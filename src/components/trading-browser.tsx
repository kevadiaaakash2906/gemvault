"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { PAGE_SIZE, buildQuery, fmtDate, num, usd } from "@/lib/ledger";
import { matchText } from "@/lib/order-search";
import { pageWindow } from "@/lib/pagination";
import { Tile, TileEmpty, type Fact } from "@/components/tiles";
import type { HoldInfo } from "@/components/orders-browser";

export type TradeRow = {
  id: string; sr_no: number; trade_date: string | null; item: string; notes: string | null; sale_price: number | null; date_sold: string | null;
  memo_id: string | null; memo_no: string | null; sold_to: string | null; memo_paid: number | null; memo_balance: number | null; payment_status: string;
};
export type TradeCost = { vendor: string | null; purchase_price: number };
export type TradeInitial = { q: string; status: string; page: number };

const STATUSES = ["Not Sold", "Out", "Unpaid", "Partial", "Paid"];
const HEAD = "sticky top-0 z-20 bg-parchment";
const HEAD_FIRST = "sticky left-0 top-0 z-30 bg-parchment shadow-[1px_0_0_var(--color-gold-soft)]";
const CELL_FIRST = "sticky left-0 z-10 bg-white shadow-[1px_0_0_var(--color-gold-soft)] group-hover:bg-ivory";
const input = "mt-1 min-h-11 w-full rounded-md border border-gold-soft bg-white px-3";
const box = "inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border px-3 text-sm";

const badge = (s: string) => {
  const c = s === "Paid" ? "bg-emerald-100 text-emerald-900" : s === "Partial" ? "bg-amber-100 text-amber-900" : s === "Unpaid" ? "bg-red-100 text-red-900" : s === "Out" ? "bg-sky-100 text-sky-900" : "bg-parchment text-ink-soft";
  return <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${c}`}>{s}</span>;
};
const effective = (r: TradeRow, holds: Record<string, HoldInfo>) => (r.payment_status === "Not Sold" && holds[r.id] ? "Out" : r.payment_status);
const outWith = (h: HoldInfo | undefined) => (h ? `${h.held_by}${h.memo_no ? ` · Memo ${h.memo_no}` : ""}` : "—");

/** The Trading list. All rows are loaded once; search, status filter and paging happen here in the browser, so they are instant. */
export function TradingBrowser({ rows, costs, holds, owner, canEdit, initial }: {
  rows: TradeRow[]; costs: Record<string, TradeCost>; holds: Record<string, HoldInfo>; owner: boolean; canEdit: boolean; initial: TradeInitial;
}) {
  const [q, setQ] = useState(initial.q);
  const [status, setStatus] = useState(initial.status);
  const [page, setPage] = useState(initial.page);

  const filtered = useMemo(() => rows.filter((r) =>
    (!status || effective(r, holds) === status) &&
    matchText([r.item, r.sold_to, r.memo_no, r.notes, costs[r.id]?.vendor, holds[r.id]?.held_by, holds[r.id]?.memo_no], q)),
  [rows, holds, costs, q, status]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const anyFilter = !!(q.trim() || status);

  // Keep the address bar in step (no server call), so a refresh or a shared link shows the same view.
  useEffect(() => {
    const qs = buildQuery({ q: q.trim() || undefined, status: status || undefined, page: current > 1 ? String(current) : undefined });
    window.history.replaceState(null, "", `/dashboard/trading${qs}`);
  }, [q, status, current]);

  const change = (fn: () => void) => { fn(); setPage(1); };
  const clear = () => change(() => { setQ(""); setStatus(""); });
  const step = (symbol: string, label: string, n: number, enabled: boolean) => (
    <button type="button" disabled={!enabled} onClick={() => setPage(n)} className={clsx(box, "border-gold-soft bg-white hover:bg-parchment disabled:opacity-40 disabled:hover:bg-white")}>
      <span aria-hidden>{symbol}</span><span className="sr-only">{label}</span>
    </button>
  );
  const h = (key: string, label: string, right?: boolean) => <th key={key} data-col={key} scope="col" className={`px-2 py-1.5 font-medium whitespace-nowrap ${key === "sr_no" ? HEAD_FIRST : HEAD} ${right ? "text-right" : "text-left"}`}>{label}</th>;

  return (
    <>
      <form role="search" onSubmit={(e) => e.preventDefault()} className="grid gap-3 rounded-md border border-gold-soft bg-white p-4 sm:grid-cols-[2fr_1fr_auto]">
        <div><label htmlFor="q" className="block text-sm font-medium">Search</label>
          <input id="q" value={q} autoComplete="off" placeholder="Item, sold to, memo, vendor, notes" onChange={(e) => change(() => setQ(e.target.value))} className={input} /></div>
        <div><label htmlFor="status" className="block text-sm font-medium">Payment status</label>
          <select id="status" value={status} onChange={(e) => change(() => setStatus(e.target.value))} className={input}>
            <option value="">All</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></div>
        <button type="button" onClick={clear} disabled={!anyFilter} className="min-h-11 self-end rounded-md border border-gold-soft bg-white px-4 text-sm font-semibold hover:bg-parchment disabled:opacity-40">Clear</button>
      </form>

      <p role="status" aria-live="polite" className="text-sm text-ink-soft">{filtered.length === rows.length ? `${rows.length} ${rows.length === 1 ? "item" : "items"}` : `Showing ${filtered.length} of ${rows.length} items`}</p>

      <div className="hidden max-h-[calc(100dvh-2rem)] overflow-auto rounded-md border border-gold-soft bg-white lg:block">
        <table data-table="trading" className="w-full text-xs">
          <caption className="sr-only">Trading</caption>
          <thead><tr>
            {h("sr_no", "Sr. No.")}{h("trade_date", "Date")}{h("item", "Item")}{owner && <>{h("vendor", "Vendor")}{h("purchase_price", "Purchase Price", true)}</>}{h("sale_price", "Sale Price", true)}{h("date_sold", "Date Sold")}{h("sold_to", "Sold To")}{h("memo", "Memo")}{h("memo_paid", "Memo Paid", true)}{h("memo_balance", "Memo Balance", true)}{h("payment_status", "Payment Status")}{h("out_with", "Out With")}{owner && h("profit", "Profit/Loss", true)}{h("notes", "Notes")}
          </tr></thead>
          <tbody className="divide-y divide-gold-soft">
            {visible.map((r) => {
              const c = costs[r.id];
              const profit = c && r.sale_price !== null ? num(r.sale_price) - num(c.purchase_price) : null;
              return (
                <tr key={r.id} className="group hover:bg-ivory">
                  <td data-col="sr_no" className={`px-2 py-1.5 ${CELL_FIRST}`}>{canEdit ? <Link href={`/dashboard/trading/${r.id}`} className="font-medium text-forest underline underline-offset-4">{r.sr_no}</Link> : r.sr_no}</td>
                  <td data-col="trade_date" className="px-2 py-1.5 whitespace-nowrap">{fmtDate(r.trade_date)}</td>
                  <td data-col="item" className="px-2 py-1.5">{r.item}</td>
                  {owner && <><td data-col="vendor" className="px-2 py-1.5">{c?.vendor ?? "—"}</td><td data-col="purchase_price" className="px-2 py-1.5 text-right">{c ? usd.format(num(c.purchase_price)) : "—"}</td></>}
                  <td data-col="sale_price" className="px-2 py-1.5 text-right">{r.sale_price !== null ? usd.format(num(r.sale_price)) : "—"}</td>
                  <td data-col="date_sold" className="px-2 py-1.5 whitespace-nowrap">{fmtDate(r.date_sold)}</td>
                  <td data-col="sold_to" className="px-2 py-1.5">{r.sold_to ?? "—"}</td>
                  <td data-col="memo" className="px-2 py-1.5">{r.memo_id ? <Link href={`/dashboard/memos/${r.memo_id}`} className="underline underline-offset-4">{r.memo_no}</Link> : "—"}</td>
                  <td data-col="memo_paid" className="px-2 py-1.5 text-right">{r.memo_paid !== null ? usd.format(num(r.memo_paid)) : "—"}</td>
                  <td data-col="memo_balance" className="px-2 py-1.5 text-right">{r.memo_balance !== null ? usd.format(num(r.memo_balance)) : "—"}</td>
                  <td data-col="payment_status" className="px-2 py-1.5">{badge(effective(r, holds))}</td>
                  <td data-col="out_with" className="px-2 py-1.5">{outWith(holds[r.id])}</td>
                  {owner && <td data-col="profit" className={`px-2 py-1.5 text-right ${profit !== null && profit < 0 ? "text-danger" : ""}`}>{profit !== null ? usd.format(profit) : "—"}</td>}
                  <td data-col="notes" className="px-2 py-1.5">{r.notes ?? ""}</td>
                </tr>
              );
            })}
            {visible.length === 0 && <tr><td colSpan={owner ? 15 : 11} className="px-3 py-10 text-center text-ink-soft">{rows.length === 0 ? "No items yet." : "No items match. Try clearing the filters."}</td></tr>}
          </tbody>
        </table>
      </div>

      <ul className="space-y-3 lg:hidden" aria-label="Trading items">
        {visible.map((r) => {
          const c = costs[r.id];
          const profit = c && r.sale_price !== null ? num(r.sale_price) - num(c.purchase_price) : null;
          const facts: Fact[] = [["Date", fmtDate(r.trade_date)]];
          if (owner) facts.push(["Vendor", c?.vendor ?? "—"], ["Purchase Price", c ? usd.format(num(c.purchase_price)) : "—"], ["Profit/Loss", profit !== null ? usd.format(profit) : "—"]);
          facts.push(
            ["Date Sold", fmtDate(r.date_sold)], ["Sold To", r.sold_to ?? "—"],
            ["Memo", r.memo_id ? <Link key="m" href={`/dashboard/memos/${r.memo_id}`} className="underline underline-offset-4">{r.memo_no}</Link> : "—"],
            ["Memo Paid", r.memo_paid !== null ? usd.format(num(r.memo_paid)) : "—"], ["Memo Balance", r.memo_balance !== null ? usd.format(num(r.memo_balance)) : "—"],
            ["Out with", outWith(holds[r.id])],
            ["Notes", r.notes ?? "—"],
          );
          return (
            <Tile key={r.id} title={`#${r.sr_no} · ${r.item}`} subtitle={fmtDate(r.trade_date)}
              right={<><p className="font-medium">{r.sale_price !== null ? usd.format(num(r.sale_price)) : "Not sold"}</p>{badge(effective(r, holds))}</>}
              facts={facts} href={canEdit ? `/dashboard/trading/${r.id}` : undefined} hrefLabel="Open / edit" />
          );
        })}
        {visible.length === 0 && <TileEmpty>{rows.length === 0 ? "No items yet." : "No items match."}</TileEmpty>}
      </ul>

      {pages > 1 && (
        <nav aria-label="Pages" className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <span className="text-ink-soft">Page {current} of {pages}</span>
          <div className="flex flex-wrap items-center gap-1.5">
            {step("«", "First page", 1, current > 1)}
            {step("‹", "Previous page", current - 1, current > 1)}
            <div className="hidden items-center gap-1.5 sm:flex">
              {pageWindow(current, pages).map((n, i) =>
                n === "…" ? <span key={`gap-${i}`} aria-hidden className="px-1 text-ink-soft">…</span> : (
                  <button key={n} type="button" onClick={() => setPage(n)} aria-current={n === current ? "page" : undefined} aria-label={`Page ${n}`}
                    className={clsx(box, n === current ? "border-forest bg-forest font-semibold text-ivory" : "border-gold-soft bg-white hover:bg-parchment")}>{n}</button>
                ),
              )}
            </div>
            {step("›", "Next page", current + 1, current < pages)}
            {step("»", "Last page", pages, current < pages)}
          </div>
        </nav>
      )}
    </>
  );
}
