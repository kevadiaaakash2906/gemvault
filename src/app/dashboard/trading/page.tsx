import type { Metadata } from "next";
import Link from "next/link";
import { Download, Plus } from "lucide-react";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { PAGE_SIZE, cleanSearch, fmtDate, num, parsePage, usd } from "@/lib/ledger";
import { Tile, TileEmpty, type Fact } from "@/components/tiles";
import { KpiStrip, type Kpi } from "@/components/kpi";
import { Pagination } from "@/components/pagination";
import { signedUsd } from "@/lib/reports";
import { ColumnPicker } from "@/components/column-picker";
import { COLUMNS } from "@/lib/columns";
import { getHiddenColumns } from "@/lib/column-prefs";

export const metadata: Metadata = { title: "Trading" };
const STATUSES = ["Not Sold", "Out", "Unpaid", "Partial", "Paid"];
const NO_ID = "00000000-0000-0000-0000-000000000000";
type SP = { q?: string; status?: string; page?: string };
type StockRow = { id: string; trade_costs: { purchase_price: number } | { purchase_price: number }[] | null };
type HeldRow = { piece_id: string; held_by: string; memo_no: string | null };
// The table scrolls inside its own box, so the header row stays at the top and Sr. No. stays at the left.
const HEAD = "sticky top-0 z-20 bg-parchment";
const HEAD_FIRST = "sticky left-0 top-0 z-30 bg-parchment shadow-[1px_0_0_var(--color-gold-soft)]";
const CELL_FIRST = "sticky left-0 z-10 bg-white shadow-[1px_0_0_var(--color-gold-soft)] group-hover:bg-ivory";

export default async function TradingPage({ searchParams }: { searchParams: Promise<SP> }) {
  const session = await requirePermission("trades.view");
  const sp = await searchParams;
  const owner = can(session.role, "costs.view");
  const q = cleanSearch(sp.q);
  const page = parsePage(sp.page);
  const status = STATUSES.includes(sp.status ?? "") ? sp.status : undefined;
  const supabase = await createClient();
  const kpiRequest = Promise.resolve(supabase.from("trades_kpi").select("*").maybeSingle());   // starts now, so it runs alongside the list
  // Unsold pieces with their purchase price (a returned piece is unsold again, so it is included).
  const stockRequest = Promise.resolve(supabase.from("trades").select("id,trade_costs(purchase_price)").is("sale_price", null).limit(5000));
  const heldRequest = Promise.resolve(supabase.from("held_pieces").select("piece_id,held_by,memo_no").eq("kind", "Trade").limit(5000));   // items out with a customer

  const hiddenRequest = getHiddenColumns(supabase, "trading");   // the person's saved column choices, fetched alongside the list
  const { data: heldData } = await heldRequest;
  const holds = new Map(((heldData ?? []) as HeldRow[]).map((h) => [String(h.piece_id), h] as const));
  const heldIds = [...holds.keys()];
  const outWith = (id: string) => { const h = holds.get(id); return h ? `${h.held_by}${h.memo_no ? ` · Memo ${h.memo_no}` : ""}` : "—"; };
  const stat = (r: { id: string; payment_status: string }) => (r.payment_status === "Not Sold" && holds.has(r.id) ? "Out" : r.payment_status);

  let query = supabase.from("trade_overview").select("*", { count: "exact" });
  if (status === "Out") query = query.in("id", heldIds.length ? heldIds : [NO_ID]);
  else if (status === "Not Sold") {
    query = query.eq("payment_status", "Not Sold");
    if (heldIds.length) query = query.not("id", "in", `(${heldIds.join(",")})`);
  } else if (status) query = query.eq("payment_status", status);
  if (q) query = query.or(`item.ilike.%${q}%,sold_to.ilike.%${q}%,memo_no.ilike.%${q}%,notes.ilike.%${q}%`);
  const from = (page - 1) * PAGE_SIZE;
  const { data: rows, count, error } = await query.order("sr_no", { ascending: false }).range(from, from + PAGE_SIZE - 1);

  const costs = new Map<string, { vendor: string | null; purchase_price: number }>();
  if (owner && rows?.length) {
    const { data } = await supabase.from("trade_costs").select("*").in("trade_id", rows.map((r) => r.id));
    (data ?? []).forEach((c) => costs.set(c.trade_id, c));
  }
  const [{ data: k }, { data: unsold }] = await Promise.all([kpiRequest, stockRequest]);
  const stockRows = (unsold ?? []) as unknown as StockRow[];
  const stockCount = stockRows.length;
  const stockValue = stockRows.reduce((sum, r) => {
    const c = Array.isArray(r.trade_costs) ? r.trade_costs[0] : r.trade_costs;
    return sum + num(c?.purchase_price);
  }, 0);
  const cards: Kpi[] = !k ? [] : owner ? [
    { label: "Total trades", value: String(num(k.total_trades)), sub: "buy & sell records" },
    { label: "Total invested", value: usd.format(num(k.invested)), sub: "capital deployed" },
    { label: "Total sales", value: usd.format(num(k.sales)), sub: "revenue from sold items" },
    { label: "Net P/L", value: signedUsd(num(k.net_pl)), sub: "closed trades only", tone: num(k.net_pl) < 0 ? "bad" : "good" },
    { label: "Collected", value: usd.format(num(k.collected)), sub: "payments received" },
    { label: "Outstanding", value: usd.format(num(k.outstanding)), sub: "balance due across all", tone: "warn" },
    { label: "Stock on hand", value: String(stockCount), sub: "pieces bought, not sold yet" },
    { label: "Stock value", value: usd.format(stockValue), sub: "unsold pieces at purchase price" },
  ] : [
    { label: "Total trades", value: String(num(k.total_trades)), sub: "buy & sell records" },
    { label: "Total sales", value: usd.format(num(k.sales)), sub: "revenue from sold items" },
    { label: "Collected", value: usd.format(num(k.collected)), sub: "payments received" },
    { label: "Outstanding", value: usd.format(num(k.outstanding)), sub: "balance due across all", tone: "warn" },
    { label: "Stock on hand", value: String(stockCount), sub: "pieces bought, not sold yet" },
  ];
  const hidden = await hiddenRequest;
  const total = count ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const base = { q: q || undefined, status };
  const badge = (s: string) => {
    const c = s === "Paid" ? "bg-emerald-100 text-emerald-900" : s === "Partial" ? "bg-amber-100 text-amber-900" : s === "Unpaid" ? "bg-red-100 text-red-900" : s === "Out" ? "bg-sky-100 text-sky-900" : "bg-parchment text-ink-soft";
    return <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${c}`}>{s}</span>;
  };
  const h = (key: string, label: string, right?: boolean) => <th key={key} data-col={key} scope="col" className={`px-2 py-1.5 font-medium whitespace-nowrap ${key === "sr_no" ? HEAD_FIRST : HEAD} ${right ? "text-right" : "text-left"}`}>{label}</th>;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="font-display text-3xl text-forest">Trading</h1><p className="text-ink-soft">{total} {total === 1 ? "item" : "items"}</p></div>
        <div className="flex flex-wrap gap-2">
          <div className="hidden lg:block"><ColumnPicker table="trading" columns={COLUMNS.trading.filter((c) => owner || !c.ownerOnly)} initialHidden={hidden} /></div>
          <a href="/dashboard/export?sheet=trading" className="inline-flex min-h-11 items-center gap-2 rounded-md border border-gold-soft bg-white px-4 text-sm font-semibold hover:bg-parchment"><Download className="size-4" aria-hidden /> Download Excel</a>
          {can(session.role, "trades.edit") && <Link href="/dashboard/trading/new" className="inline-flex min-h-11 items-center gap-2 rounded-md bg-forest px-4 text-sm font-semibold text-ivory hover:bg-forest-deep"><Plus className="size-4" aria-hidden /> Add item</Link>}
        </div>
      </div>
      {cards.length > 0 && <KpiStrip cards={cards} label="Trading summary" />}
      <form method="get" className="grid gap-3 rounded-md border border-gold-soft bg-white p-4 sm:grid-cols-[2fr_1fr_auto]">
        <div><label htmlFor="q" className="block text-sm font-medium">Search</label><input id="q" name="q" defaultValue={q} placeholder="Item, sold to, memo, notes" className="mt-1 min-h-11 w-full rounded-md border border-gold-soft px-3" /></div>
        <div><label htmlFor="status" className="block text-sm font-medium">Payment status</label>
          <select id="status" name="status" defaultValue={status ?? ""} className="mt-1 min-h-11 w-full rounded-md border border-gold-soft bg-white px-3"><option value="">All</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></div>
        <button className="min-h-11 self-end rounded-md bg-forest px-5 text-sm font-semibold text-ivory hover:bg-forest-deep">Apply</button>
      </form>
      {error && <p role="alert" className="rounded-md border border-danger/40 bg-red-50 p-3 text-danger">Could not load trades. Please refresh the page.</p>}
      <div className="hidden max-h-[calc(100dvh-2rem)] overflow-auto rounded-md border border-gold-soft bg-white lg:block">
        <table data-table="trading" className="w-full text-xs">
          <caption className="sr-only">Trading</caption>
          <thead><tr>
            {h("sr_no", "Sr. No.")}{h("trade_date", "Date")}{h("item", "Item")}{owner && <>{h("vendor", "Vendor")}{h("purchase_price", "Purchase Price", true)}</>}{h("sale_price", "Sale Price", true)}{h("date_sold", "Date Sold")}{h("sold_to", "Sold To")}{h("memo", "Memo")}{h("memo_paid", "Memo Paid", true)}{h("memo_balance", "Memo Balance", true)}{h("payment_status", "Payment Status")}{h("out_with", "Out With")}{owner && h("profit", "Profit/Loss", true)}{h("notes", "Notes")}
          </tr></thead>
          <tbody className="divide-y divide-gold-soft">
            {(rows ?? []).map((r) => {
              const c = costs.get(r.id);
              const profit = c && r.sale_price !== null ? num(r.sale_price) - num(c.purchase_price) : null;
              return (
                <tr key={r.id} className="group hover:bg-ivory">
                  <td data-col="sr_no" className={`px-2 py-1.5 ${CELL_FIRST}`}>{can(session.role, "trades.edit") ? <Link href={`/dashboard/trading/${r.id}`} className="font-medium text-forest underline underline-offset-4">{r.sr_no}</Link> : r.sr_no}</td>
                  <td data-col="trade_date" className="px-2 py-1.5 whitespace-nowrap">{fmtDate(r.trade_date)}</td>
                  <td data-col="item" className="px-2 py-1.5">{r.item}</td>
                  {owner && <><td data-col="vendor" className="px-2 py-1.5">{c?.vendor ?? "—"}</td><td data-col="purchase_price" className="px-2 py-1.5 text-right">{c ? usd.format(num(c.purchase_price)) : "—"}</td></>}
                  <td data-col="sale_price" className="px-2 py-1.5 text-right">{r.sale_price !== null ? usd.format(num(r.sale_price)) : "—"}</td>
                  <td data-col="date_sold" className="px-2 py-1.5 whitespace-nowrap">{fmtDate(r.date_sold)}</td>
                  <td data-col="sold_to" className="px-2 py-1.5">{r.sold_to ?? "—"}</td>
                  <td data-col="memo" className="px-2 py-1.5">{r.memo_id ? <Link href={`/dashboard/memos/${r.memo_id}`} className="underline underline-offset-4">{r.memo_no}</Link> : "—"}</td>
                  <td data-col="memo_paid" className="px-2 py-1.5 text-right">{r.memo_paid !== null ? usd.format(num(r.memo_paid)) : "—"}</td>
                  <td data-col="memo_balance" className="px-2 py-1.5 text-right">{r.memo_balance !== null ? usd.format(num(r.memo_balance)) : "—"}</td>
                  <td data-col="payment_status" className="px-2 py-1.5">{badge(stat(r))}</td>
                  <td data-col="out_with" className="px-2 py-1.5">{outWith(r.id)}</td>
                  {owner && <td data-col="profit" className={`px-2 py-1.5 text-right ${profit !== null && profit < 0 ? "text-danger" : ""}`}>{profit !== null ? usd.format(profit) : "—"}</td>}
                  <td data-col="notes" className="px-2 py-1.5">{r.notes ?? ""}</td>
                </tr>
              );
            })}
            {(rows ?? []).length === 0 && !error && <tr><td colSpan={owner ? 15 : 11} className="px-3 py-10 text-center text-ink-soft">No items yet.</td></tr>}
          </tbody>
        </table>
      </div>

      <ul className="space-y-3 lg:hidden" aria-label="Trading items">
        {(rows ?? []).map((r) => {
          const c = costs.get(r.id);
          const profit = c && r.sale_price !== null ? num(r.sale_price) - num(c.purchase_price) : null;
          const facts: Fact[] = [["Date", fmtDate(r.trade_date)]];
          if (owner) facts.push(["Vendor", c?.vendor ?? "—"], ["Purchase Price", c ? usd.format(num(c.purchase_price)) : "—"], ["Profit/Loss", profit !== null ? usd.format(profit) : "—"]);
          facts.push(
            ["Date Sold", fmtDate(r.date_sold)], ["Sold To", r.sold_to ?? "—"],
            ["Memo", r.memo_id ? <Link key="m" href={`/dashboard/memos/${r.memo_id}`} className="underline underline-offset-4">{r.memo_no}</Link> : "—"],
            ["Memo Paid", r.memo_paid !== null ? usd.format(num(r.memo_paid)) : "—"], ["Memo Balance", r.memo_balance !== null ? usd.format(num(r.memo_balance)) : "—"],
            ["Out with", outWith(r.id)],
            ["Notes", r.notes ?? "—"],
          );
          return (
            <Tile key={r.id} title={`#${r.sr_no} · ${r.item}`} subtitle={fmtDate(r.trade_date)}
              right={<><p className="font-medium">{r.sale_price !== null ? usd.format(num(r.sale_price)) : "Not sold"}</p>{badge(stat(r))}</>}
              facts={facts} href={can(session.role, "trades.edit") ? `/dashboard/trading/${r.id}` : undefined} hrefLabel="Open / edit" />
          );
        })}
        {(rows ?? []).length === 0 && !error && <TileEmpty>No items yet.</TileEmpty>}
      </ul>
      <Pagination basePath="/dashboard/trading" params={base} page={page} pages={pages} />
    </div>
  );
}
