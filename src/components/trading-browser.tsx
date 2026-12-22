"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Button as AxButton } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { List, ListItem } from "@astryxdesign/core/List";
import { Pagination } from "@astryxdesign/core/Pagination";
import { Selector } from "@astryxdesign/core/Selector";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { PAGE_SIZE, buildQuery, fmtDate, num, usd } from "@/lib/ledger";
import { matchText } from "@/lib/order-search";
import { MemoRef, badge, type HoldInfo } from "@/components/orders-browser";
import { PieceStateKey, STATE_EDGE, STATUS_OPTIONS, pieceState } from "@/components/piece-state";

export type TradeRow = {
  id: string; sr_no: number; trade_date: string | null; item: string; notes: string | null; sale_price: number | null; date_sold: string | null;
  memo_id: string | null; memo_no: string | null; sold_to: string | null; memo_paid: number | null; memo_balance: number | null; payment_status: string;
};
export type TradeCost = { vendor: string | null; purchase_price: number };
export type TradeInitial = { q: string; status: string; page: number };

// Like Orders: the spreadsheet keeps its markup (the column picker hides columns through data-col), drawn with the
// Astryx theme's tokens; everything around it is Astryx components.
const HEAD = "sticky top-0 z-20 border-b border-ax-border bg-ax-muted text-ax-text-secondary";
const HEAD_FIRST = "sticky left-0 top-0 z-30 border-b border-r border-ax-border bg-ax-muted text-ax-text-secondary";
const CELL_FIRST = "sticky left-0 z-10 border-r border-ax-border bg-ax-card group-hover:bg-ax-muted";
const effective = (r: TradeRow, holds: Record<string, HoldInfo>) => (r.payment_status === "Not Sold" && holds[r.id] ? "Out" : r.payment_status);
const outWith = (h: HoldInfo | undefined) => (h ? h.held_by : "—");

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
  const h = (key: string, label: string, right?: boolean) => <th key={key} data-col={key} scope="col" className={`px-2 py-1.5 font-medium whitespace-nowrap ${key === "sr_no" ? HEAD_FIRST : HEAD} ${right ? "text-right" : "text-left"}`}>{label}</th>;

  return (
    <>
      <Card padding={4}>
        <form role="search" onSubmit={(e) => e.preventDefault()} className="grid gap-3 sm:grid-cols-4 sm:items-end">
          <VStack className="sm:col-span-2"><TextInput type="search" label="Search" placeholder="Item, sold to, memo, vendor, notes" value={q} hasClear onChange={(v) => change(() => setQ(v))} /></VStack>
          <Selector label="Payment status" value={status || "all"} options={[{ value: "all", label: "All" }, ...STATUS_OPTIONS]} onChange={(v) => change(() => setStatus(!v || v === "all" ? "" : v))} />
          <AxButton label="Clear filters" variant="ghost" onClick={clear} isDisabled={!anyFilter} />
        </form>
      </Card>

      <HStack gap={4} justify="between" vAlign="center" wrap="wrap">
        <Text type="supporting" color="secondary" role="status" aria-live="polite">{filtered.length === rows.length ? `${rows.length} ${rows.length === 1 ? "item" : "items"}` : `Showing ${filtered.length} of ${rows.length} items`}</Text>
        <PieceStateKey />
      </HStack>

      {/* The spreadsheet scrolls in its own box, so its header row and Sr. No. column stay in view. */}
      <div className="hidden max-h-dvh overflow-auto rounded-ax-element border border-ax-border bg-ax-card lg:block">
        <table data-table="trading" className="w-full text-xs tabular-nums text-ax-text">
          <caption className="sr-only">Trading</caption>
          <thead><tr>
            {h("sr_no", "Sr. No.")}{h("trade_date", "Date")}{h("item", "Item")}{owner && <>{h("vendor", "Vendor")}{h("purchase_price", "Purchase Price", true)}</>}{h("sale_price", "Sale Price", true)}{h("date_sold", "Date Sold")}{h("sold_to", "Sold To")}{h("memo", "Memo")}{h("memo_paid", "Memo Paid", true)}{h("memo_balance", "Memo Balance", true)}{h("payment_status", "Payment Status")}{h("out_with", "Out With")}{owner && h("profit", "Profit/Loss", true)}{h("notes", "Notes")}
          </tr></thead>
          <tbody className="divide-y divide-ax-border whitespace-nowrap">
            {visible.map((r) => {
              const c = costs[r.id];
              const profit = c && r.sale_price !== null ? num(r.sale_price) - num(c.purchase_price) : null;
              return (
                <tr key={r.id} className="group h-11 hover:bg-ax-muted">
                  <td data-col="sr_no" className={`px-2 py-1.5 ${CELL_FIRST} ${STATE_EDGE[pieceState(r.payment_status, !!holds[r.id])]}`}>{canEdit ? <Link href={`/dashboard/trading/${r.id}`} className="font-semibold text-ax-accent hover:underline">{r.sr_no}</Link> : r.sr_no}</td>
                  <td data-col="trade_date" className="px-2 py-1.5 whitespace-nowrap">{fmtDate(r.trade_date)}</td>
                  <td data-col="item" className="px-2 py-1.5">{r.item}</td>
                  {owner && <><td data-col="vendor" className="px-2 py-1.5">{c?.vendor ?? "—"}</td><td data-col="purchase_price" className="px-2 py-1.5 text-right">{c ? usd.format(num(c.purchase_price)) : "—"}</td></>}
                  <td data-col="sale_price" className="px-2 py-1.5 text-right">{r.sale_price !== null ? usd.format(num(r.sale_price)) : "—"}</td>
                  <td data-col="date_sold" className="px-2 py-1.5 whitespace-nowrap">{fmtDate(r.date_sold)}</td>
                  <td data-col="sold_to" className="px-2 py-1.5">{r.sold_to ?? "—"}</td>
                  <td data-col="memo" className="px-2 py-1.5"><MemoRef memoId={r.memo_id} memoNo={r.memo_no} hold={holds[r.id]} /></td>
                  <td data-col="memo_paid" className="px-2 py-1.5 text-right">{r.memo_paid !== null ? usd.format(num(r.memo_paid)) : "—"}</td>
                  <td data-col="memo_balance" className="px-2 py-1.5 text-right">{r.memo_balance !== null ? usd.format(num(r.memo_balance)) : "—"}</td>
                  <td data-col="payment_status" className="px-2 py-1.5">{badge(effective(r, holds))}</td>
                  <td data-col="out_with" className="px-2 py-1.5">{outWith(holds[r.id])}</td>
                  {owner && <td data-col="profit" className={`px-2 py-1.5 text-right ${profit !== null && profit < 0 ? "text-ax-error" : ""}`}>{profit !== null ? usd.format(profit) : "—"}</td>}
                  <td data-col="notes" className="px-2 py-1.5">{r.notes ?? ""}</td>
                </tr>
              );
            })}
            {visible.length === 0 && <tr><td colSpan={owner ? 15 : 11} className="px-3 py-10 text-center text-ax-text-secondary">{rows.length === 0 ? "No items yet." : "No items match. Try clearing the filters."}</td></tr>}
          </tbody>
        </table>
      </div>

      <Card padding={0} className="lg:hidden">
        {visible.length === 0 ? (
          <VStack padding={6}><Text color="secondary" justify="center" display="block">{rows.length === 0 ? "No items yet." : "No items match. Try clearing the filters."}</Text></VStack>
        ) : (
          <List hasDividers edge="padded" aria-label="Trading items">
            {visible.map((r) => {
              const c = costs[r.id];
              const profit = c && r.sale_price !== null ? num(r.sale_price) - num(c.purchase_price) : null;
              return (
                <ListItem
                  key={r.id}
                  href={canEdit ? `/dashboard/trading/${r.id}` : undefined}
                  align="start"
                  label={`#${r.sr_no} · ${r.item}`}
                  description={
                    <VStack gap={1} as="span">
                      <Text type="supporting" color="secondary">{fmtDate(r.trade_date)}{owner && c?.vendor ? ` · from ${c.vendor}` : ""}</Text>
                      {badge(effective(r, holds))}
                      {(r.sold_to || holds[r.id]) && <Text type="supporting" color="secondary">{r.sold_to ? `Sold to ${r.sold_to}` : `Out with ${outWith(holds[r.id])}`}</Text>}
                      {owner && profit !== null && <Text type="supporting" color="secondary">Profit {usd.format(profit)}</Text>}
                    </VStack>
                  }
                  endContent={<Text type="label" hasTabularNumbers color={r.sale_price !== null ? "primary" : "secondary"}>{r.sale_price !== null ? usd.format(num(r.sale_price)) : "Not sold"}</Text>}
                />
              );
            })}
          </List>
        )}
      </Card>

      {pages > 1 && (
        <HStack gap={3} justify="between" vAlign="center" wrap="wrap">
          <Text type="supporting" color="secondary">Page {current} of {pages}</Text>
          <Pagination page={current} totalPages={pages} onChange={setPage} label="Trading pages" />
        </HStack>
      )}
    </>
  );
}
