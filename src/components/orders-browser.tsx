"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp } from "lucide-react";
import { Button as AxButton } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { List, ListItem } from "@astryxdesign/core/List";
import { Pagination } from "@astryxdesign/core/Pagination";
import { Selector } from "@astryxdesign/core/Selector";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { PAGE_SIZE, buildQuery, fmtDate, inr, num, usd } from "@/lib/ledger";
import { matchCt, matchText } from "@/lib/order-search";
import { PieceStateKey, PieceStateTag, STATE_EDGE, STATUS_OPTIONS, pieceState } from "@/components/piece-state";

export type OrderRow = {
  id: string; sr_no: number; customer: string | null; style_no: string; jewelry_type: string | null; diamond_shape: string | null;
  order_date: string | null; gross_wt: number | null; dia_qty: number | null; in_ct: number | null; colour_stone: number | null;
  net_wt: number | null; multiplier: number | null; pg_wt: number | null; sold_to: string | null; sale_price: number | null;
  date_sold: string | null; memo_id: string | null; memo_no: string | null; memo_paid: number | null; memo_balance: number | null;
  payment_status: string; style_thumb_path: string | null;
};
export type CostRow = Record<string, number>;
export type HoldInfo = { held_by: string; memo_no: string | null; memo_id: string | null };
export type SortKey = "sr_no" | "order_date" | "style_no" | "in_ct" | "sale_price" | "date_sold";
export type Dir = "asc" | "desc";
export type Initial = { q: string; ct: string; status: string; type: string; sort: SortKey; dir: Dir; page: number };

// The spreadsheet keeps its own markup (the column picker hides columns through each cell's data-col), drawn
// with the Astryx theme's surfaces and hairlines; everything around it is Astryx components.
const HEAD = "sticky top-0 z-20 border-b border-ax-border bg-ax-muted text-ax-text-secondary";
const HEAD_FIRST = "sticky left-0 top-0 z-30 border-b border-r border-ax-border bg-ax-muted text-ax-text-secondary";
const CELL_FIRST = "sticky left-0 z-10 border-r border-ax-border bg-ax-card group-hover:bg-ax-muted";

/**
 * A piece's status: its state as a coloured tag (blue in stock, amber out, green sold), and for a sold piece how far
 * it is paid as a dot and a word. Shared with Trading and ADORNET.
 */
export const badge = (s: string) => {
  const state = pieceState(s, s === "Out");
  if (state !== "sold") return <PieceStateTag state={state} />;
  const v = s === "Paid" ? "success" : s === "Partial" ? "warning" : "error";
  return (
    <HStack gap={2} vAlign="center" as="span">
      <PieceStateTag state="sold" />
      <HStack gap={1.5} vAlign="center" as="span">
        <StatusDot variant={v} label={s} />
        <Text type="supporting" weight="medium">{s}</Text>
      </HStack>
    </HStack>
  );
};

/** An unsold piece that is out with a customer shows "Out" instead of "Not Sold". */
const effective = (r: OrderRow, holds: Record<string, HoldInfo>) => (r.payment_status === "Not Sold" && holds[r.id] ? "Out" : r.payment_status);
const outWith = (h: HoldInfo | undefined) => (h ? h.held_by : "—");

/** The memo of a sale, or the memo a piece is out on. A link when the memo page is known. */
export function MemoRef({ memoId, memoNo, hold }: { memoId: string | null; memoNo: string | null; hold?: HoldInfo }) {
  const id = memoId ?? hold?.memo_id ?? null;
  const no = memoId ? memoNo : hold?.memo_no ?? null;
  if (!no) return <>—</>;
  return id ? <Link href={`/dashboard/memos/${id}`} className="font-medium text-ax-accent hover:underline">{no}</Link> : <>{no}</>;
}

/** The Orders (or P-Vinere) list. All rows are loaded once; search, filters, sorting and paging happen here in the browser, so they are instant. */
export function OrdersBrowser({ rows, costs, thumbs, holds, owner, initial, basePath = "/dashboard/orders" }: {
  rows: OrderRow[]; costs: Record<string, CostRow>; thumbs: Record<string, string>; holds: Record<string, HoldInfo>; owner: boolean; initial: Initial; basePath?: string;
}) {
  const [q, setQ] = useState(initial.q);
  const [ct, setCt] = useState(initial.ct);
  const [status, setStatus] = useState(initial.status);
  const [type, setType] = useState(initial.type);
  const [sort, setSort] = useState<SortKey>(initial.sort);
  const [dir, setDir] = useState<Dir>(initial.dir);
  const [page, setPage] = useState(initial.page);

  const types = useMemo(() => [...new Set(rows.map((r) => r.jewelry_type).filter((t): t is string => !!t))].sort(), [rows]);

  const filtered = useMemo(() => {
    const list = rows.filter((r) =>
      (!status || effective(r, holds) === status) &&
      (!type || r.jewelry_type === type) &&
      matchCt(r.in_ct === null ? null : num(r.in_ct), ct) &&
      matchText([r.style_no, r.customer, r.sold_to, r.memo_no, holds[r.id]?.held_by, holds[r.id]?.memo_no], q));
    const sign = dir === "asc" ? 1 : -1;
    return [...list].sort((a, b) => {
      const x = a[sort], y = b[sort];
      if (x === null && y === null) return 0;
      if (x === null) return 1;     // empty values always go last
      if (y === null) return -1;
      const c = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y));
      return c * sign;
    });
  }, [rows, holds, q, ct, status, type, sort, dir]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const anyFilter = !!(q || ct || status || type);
  // The Photo column only shows when a piece on this page has a photo, so it is never a blank strip.
  const hasPhotos = visible.some((r) => r.style_thumb_path && thumbs[r.style_thumb_path]);

  // Keep the address bar in step (no server call), so a refresh or a shared link shows the same view.
  useEffect(() => {
    const defaultDir: Dir = sort === "sr_no" ? "desc" : "asc";
    const qs = buildQuery({
      q: q.trim() || undefined, ct: ct.trim() || undefined, status: status || undefined, type: type || undefined,
      sort: sort !== "sr_no" ? sort : undefined, dir: dir !== defaultDir ? dir : undefined, page: current > 1 ? String(current) : undefined,
    });
    window.history.replaceState(null, "", `${basePath}${qs}`);
  }, [q, ct, status, type, sort, dir, current, basePath]);

  const change = (fn: () => void) => { fn(); setPage(1); };
  const toggle = (k: SortKey) => { if (sort === k && dir === "asc") setDir("desc"); else { setSort(k); setDir("asc"); } setPage(1); };
  const clear = () => change(() => { setQ(""); setCt(""); setStatus(""); setType(""); });

  const sortTh = (k: SortKey, label: string, right?: boolean) => (
    <th key={k} data-col={k} scope="col" aria-sort={sort === k ? (dir === "asc" ? "ascending" : "descending") : "none"}
      className={`px-2 py-1.5 font-medium whitespace-nowrap ${k === "sr_no" ? HEAD_FIRST : HEAD} ${right ? "text-right" : "text-left"}`}>
      <button type="button" onClick={() => toggle(k)} className="inline-flex items-center gap-1 hover:text-ax-accent">
        {label}
        {sort === k && (dir === "asc" ? <ArrowUp className="size-3" aria-hidden /> : <ArrowDown className="size-3" aria-hidden />)}
      </button>
    </th>
  );
  const plain = (key: string, label: string, right?: boolean) => <th key={key} data-col={key} scope="col" className={`px-2 py-1.5 font-medium whitespace-nowrap ${HEAD} ${right ? "text-right" : "text-left"}`}>{label}</th>;


  return (
    <>
      <Card padding={4}>
        <form role="search" onSubmit={(e) => e.preventDefault()} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6 lg:items-end">
          <VStack className="sm:col-span-2"><TextInput type="search" label="Search" placeholder="Style no, customer, sold to, memo" value={q} hasClear onChange={(v) => change(() => setQ(v))} /></VStack>
          <TextInput label="IN CT" placeholder="5.15 or 3-5" inputMode="decimal" value={ct} hasClear onChange={(v) => change(() => setCt(v))} />
          <Selector label="Payment status" value={status || "all"} options={[{ value: "all", label: "All" }, ...STATUS_OPTIONS]} onChange={(v) => change(() => setStatus(!v || v === "all" ? "" : v))} />
          <Selector label="Jewelry type" value={type || "all"} options={[{ value: "all", label: "All" }, ...types.map((x) => ({ value: x, label: x }))]} onChange={(v) => change(() => setType(!v || v === "all" ? "" : v))} />
          <AxButton label="Clear filters" variant="ghost" onClick={clear} isDisabled={!anyFilter} />
        </form>
      </Card>

      <HStack gap={4} justify="between" vAlign="center" wrap="wrap">
        <Text type="supporting" color="secondary" role="status" aria-live="polite">{filtered.length === rows.length ? `${rows.length} ${rows.length === 1 ? "piece" : "pieces"}` : `Showing ${filtered.length} of ${rows.length} pieces`}</Text>
        <PieceStateKey />
      </HStack>

      {/* The spreadsheet scrolls in its own box, so its header row and Sr. No. column stay in view. */}
      <div className="hidden max-h-dvh overflow-auto rounded-ax-element border border-ax-border bg-ax-card lg:block">
        <table data-table="orders" className="w-full text-xs tabular-nums text-ax-text">
          <caption className="sr-only">Orders</caption>
          <thead>
            <tr>
              {hasPhotos && plain("photo", "Photo")}{sortTh("sr_no", "Sr. No.")}{plain("customer", "Customer")}{sortTh("style_no", "Style No.")}{plain("jewelry_type", "Jewelry Type")}{plain("diamond_shape", "Diamond Shape")}{sortTh("order_date", "Date")}
              {plain("gross_wt", "Gross Wt", true)}{plain("dia_qty", "Dia Qty", true)}{sortTh("in_ct", "IN CT", true)}{plain("colour_stone", "Colour Stone", true)}{plain("net_wt", "Net Wt", true)}{plain("multiplier", "Multiplier", true)}{plain("pg_wt", "Pg Wt", true)}
              {owner && <>{plain("gold_amount", "Gold Amount", true)}{plain("diam_amount", "Diam Amount", true)}{plain("l_charges", "L Charges", true)}{plain("labor_amount", "Labor Amount", true)}{plain("sub_total", "Sub Total", true)}{plain("usd_cost", "$", true)}</>}
              {plain("sold_to", "Sold To")}{sortTh("sale_price", "Sale Price", true)}{sortTh("date_sold", "Date Sold")}{plain("memo", "Memo")}{plain("memo_paid", "Memo Paid", true)}{plain("memo_balance", "Memo Balance", true)}{plain("payment_status", "Payment Status")}{plain("out_with", "Out With")}
            </tr>
          </thead>
          <tbody className="divide-y divide-ax-border whitespace-nowrap">
            {visible.map((r) => {
              const c = costs[r.id];
              const thumb = r.style_thumb_path ? thumbs[r.style_thumb_path] : undefined;
              return (
                <tr key={r.id} className="group h-11 hover:bg-ax-muted">
                  {hasPhotos && (
                    <td data-col="photo" className="px-2 py-1.5">
                      {thumb
                        // eslint-disable-next-line @next/next/no-img-element
                        ? <img src={thumb} alt="" loading="lazy" className="size-8 rounded object-cover" />
                        : null}
                    </td>
                  )}
                  <td data-col="sr_no" className={`px-2 py-1.5 ${CELL_FIRST} ${STATE_EDGE[pieceState(r.payment_status, !!holds[r.id])]}`}><Link href={`${basePath}/${r.id}`} className="font-semibold text-ax-accent hover:underline">{r.sr_no}</Link></td>
                  <td data-col="customer" className="px-2 py-1.5">{r.customer ?? "—"}</td>
                  <td data-col="style_no" className="px-2 py-1.5 whitespace-nowrap">{r.style_no}</td>
                  <td data-col="jewelry_type" className="px-2 py-1.5">{r.jewelry_type ?? "—"}</td>
                  <td data-col="diamond_shape" className="px-2 py-1.5">{r.diamond_shape ?? "—"}</td>
                  <td data-col="order_date" className="px-2 py-1.5 whitespace-nowrap">{fmtDate(r.order_date)}</td>
                  <td data-col="gross_wt" className="px-2 py-1.5 text-right">{r.gross_wt ?? "—"}</td>
                  <td data-col="dia_qty" className="px-2 py-1.5 text-right">{r.dia_qty ?? "—"}</td>
                  <td data-col="in_ct" className="px-2 py-1.5 text-right">{r.in_ct ?? "—"}</td>
                  <td data-col="colour_stone" className="px-2 py-1.5 text-right">{r.colour_stone ?? "—"}</td>
                  <td data-col="net_wt" className="px-2 py-1.5 text-right">{r.net_wt ?? "—"}</td>
                  <td data-col="multiplier" className="px-2 py-1.5 text-right">{r.multiplier ?? "—"}</td>
                  <td data-col="pg_wt" className="px-2 py-1.5 text-right">{r.pg_wt ?? "—"}</td>
                  {owner && (<>
                    <td data-col="gold_amount" className="px-2 py-1.5 text-right">{c ? inr.format(num(c.gold_amount)) : "—"}</td>
                    <td data-col="diam_amount" className="px-2 py-1.5 text-right">{c ? inr.format(num(c.diam_amount)) : "—"}</td>
                    <td data-col="l_charges" className="px-2 py-1.5 text-right">{c ? num(c.l_charges) : "—"}</td>
                    <td data-col="labor_amount" className="px-2 py-1.5 text-right">{c ? inr.format(num(c.labor_amount)) : "—"}</td>
                    <td data-col="sub_total" className="px-2 py-1.5 text-right">{c ? inr.format(num(c.sub_total)) : "—"}</td>
                    <td data-col="usd_cost" className="px-2 py-1.5 text-right">{c ? usd.format(num(c.usd_cost)) : "—"}</td>
                  </>)}
                  <td data-col="sold_to" className="px-2 py-1.5">{r.sold_to ?? "—"}</td>
                  <td data-col="sale_price" className="px-2 py-1.5 text-right">{r.sale_price !== null ? usd.format(num(r.sale_price)) : "—"}</td>
                  <td data-col="date_sold" className="px-2 py-1.5 whitespace-nowrap">{fmtDate(r.date_sold)}</td>
                  <td data-col="memo" className="px-2 py-1.5"><MemoRef memoId={r.memo_id} memoNo={r.memo_no} hold={holds[r.id]} /></td>
                  <td data-col="memo_paid" className="px-2 py-1.5 text-right">{r.memo_paid !== null ? usd.format(num(r.memo_paid)) : "—"}</td>
                  <td data-col="memo_balance" className="px-2 py-1.5 text-right">{r.memo_balance !== null ? usd.format(num(r.memo_balance)) : "—"}</td>
                  <td data-col="payment_status" className="px-2 py-1.5">{badge(effective(r, holds))}</td>
                  <td data-col="out_with" className="px-2 py-1.5">{outWith(holds[r.id])}</td>
                </tr>
              );
            })}
            {visible.length === 0 && (
              <tr><td colSpan={(owner ? 28 : 22) - (hasPhotos ? 0 : 1)} className="px-3 py-10 text-center text-ax-text-secondary">No orders match. {rows.length === 0 ? "Add your first order to begin." : "Try clearing the filters."}</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Card padding={0} className="lg:hidden">
        {visible.length === 0 ? (
          <VStack padding={6}><Text color="secondary" justify="center" display="block">No orders match. {rows.length === 0 ? "Add your first order to begin." : "Try clearing the filters."}</Text></VStack>
        ) : (
          <List hasDividers edge="padded" aria-label="Orders">
            {visible.map((r) => {
              const thumb = r.style_thumb_path ? thumbs[r.style_thumb_path] : undefined;
              const sub = [r.jewelry_type, r.diamond_shape, r.in_ct !== null ? `${r.in_ct} ct` : null, fmtDate(r.order_date)].filter((x) => x && x !== "—").join(" · ");
              return (
                <ListItem
                  key={r.id}
                  href={`${basePath}/${r.id}`}
                  align="start"
                  startContent={thumb
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={thumb} alt="" loading="lazy" className="size-12 rounded-ax-element object-cover" />
                    : undefined}
                  label={`#${r.sr_no} · ${r.style_no}`}
                  description={
                    <VStack gap={1} as="span">
                      <Text type="supporting" color="secondary">{sub}</Text>
                      {badge(effective(r, holds))}
                      {(r.sold_to || holds[r.id]) && <Text type="supporting" color="secondary">{r.sold_to ? `Sold to ${r.sold_to}` : `Out with ${outWith(holds[r.id])}`}</Text>}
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
          <Pagination page={current} totalPages={pages} onChange={setPage} label="Order pages" />
        </HStack>
      )}
    </>
  );
}
