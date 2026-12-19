/** Helpers for the "Who owes me" and Profit pages. Pure functions, so they are easy to test. */
import { usd } from "@/lib/ledger";

/** A bill waiting this long (or longer) is shown in amber / red. Change the numbers to suit your business. */
export const AMBER_AFTER_DAYS = 30;
export const RED_AFTER_DAYS = 60;

const MS_PER_DAY = 86_400_000;

/** Whole days from an ISO date (YYYY-MM-DD) up to `today`. Null when there is no date. Never negative. */
export function daysWaiting(since: string | null | undefined, today: Date = new Date()): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(since ?? "");
  if (!m) return null;
  const start = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const end = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  return Math.max(0, Math.round((end - start) / MS_PER_DAY));
}

export function waitingLabel(days: number | null): string {
  if (days === null) return "—";
  if (days === 0) return "Today";
  return days === 1 ? "1 day" : `${days} days`;
}

export type AgeTone = "ok" | "amber" | "red";
export function ageTone(days: number | null): AgeTone {
  if (days === null) return "ok";
  if (days >= RED_AFTER_DAYS) return "red";
  return days >= AMBER_AFTER_DAYS ? "amber" : "ok";
}

/** Profit as a percentage of sales. Null when there are no sales to measure against. */
export function marginPct(profit: number, sales: number): number | null {
  return sales > 0 ? (profit / sales) * 100 : null;
}

export function fmtPct(value: number | null): string {
  return value === null ? "—" : `${value.toFixed(1)}%`;
}

/** "Aug 2026" for a month start date; "No sale date" for sales that never had a Date Sold. */
export function monthLabel(month: string | null | undefined): string {
  if (!month) return "No sale date";
  return new Date(month.slice(0, 10) + "T00:00:00Z").toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });
}

/** "+$1,234.50" for gains and "-$300.00" for losses (used on profit cards). */
export function signedUsd(n: number): string {
  return (n > 0 ? "+" : "") + usd.format(n);
}

/** Money that must go back to the buyer when a piece is returned: what they have paid above the reduced memo bill. */
export function refundDue(memoPaid: number, memoBill: number, salePrice: number): number {
  return Math.max(0, Math.round((memoPaid - (memoBill - salePrice)) * 100) / 100);
}

/** What a memo's bill and balance become once this piece is saved at `newPrice` (it may already be on the memo at `currentPrice`). */
export function memoAfterSale(bill: number, paid: number, currentPrice: number, newPrice: number): { bill: number; balance: number } {
  const next = Math.round((bill - currentPrice + newPrice) * 100) / 100;
  return { bill: next, balance: Math.round((next - paid) * 100) / 100 };
}

/* ---------- Profit tab: Vinere + Trading (from the database views) plus P-Vinere and ADORNET, added in here ---------- */

export type Company = "pvinere" | "adornet";
/** The Type filter of the per-piece list: Vinere orders, trades, or one of the other companies.
 *  Kept here, not in the "use client" browser file: a server page gets only a reference to values exported from such a file, never the array itself. */
export const PIECE_KINDS = ["Order", "Trade", "pvinere", "adornet"] as const;
export const COMPANY_LABEL: Record<Company, string> = { pvinere: "P-Vinere", adornet: "ADORNET" };

/** One sold P-Vinere or ADORNET piece (a row of company_piece_profit). */
export type CompanyPiece = {
  company: string; buyer_id: string; buyer: string; date_sold: string | null;
  sale_price: number | string | null; cost_known: boolean; profit: number | string | null;
};
type Row = Record<string, unknown>;
export type MonthTotals = {
  month: string | null; pieces_sold: number; sales: number; costed_sales: number; order_profit: number; trade_profit: number;
  pv_profit: number; ad_profit: number; expenses: number; net_profit: number; no_cost_pieces: number; no_cost_sales: number;
};
export type BuyerTotals = {
  buyer_id: string; buyer: string; pieces_sold: number; sales: number; costed_sales: number; order_profit: number; trade_profit: number;
  pv_profit: number; ad_profit: number; profit: number; no_cost_pieces: number;
};

const n = (v: unknown): number => { const x = Number(v); return Number.isFinite(x) ? x : 0; };
const cents = (v: number) => Math.round(v * 100) / 100;

function addPiece<T extends { pieces_sold: number; sales: number; costed_sales: number; pv_profit: number; ad_profit: number; no_cost_pieces: number }>(t: T, p: CompanyPiece): number {
  const profit = p.cost_known ? n(p.profit) : 0;
  t.pieces_sold += 1;
  t.sales = cents(t.sales + n(p.sale_price));
  if (p.cost_known) t.costed_sales = cents(t.costed_sales + n(p.sale_price)); else t.no_cost_pieces += 1;
  if (p.company === "adornet") t.ad_profit = cents(t.ad_profit + profit); else t.pv_profit = cents(t.pv_profit + profit);
  return profit;
}

/** monthly_profit rows with the P-Vinere and ADORNET sales added to the month they were sold in. Newest first; "no sale date" last. */
export function mergeMonths(months: Row[], pieces: CompanyPiece[]): MonthTotals[] {
  const map = new Map<string, MonthTotals>();
  const key = (m: string | null) => m ?? "";
  for (const m of months) {
    const month = m.month ? String(m.month).slice(0, 10) : null;
    map.set(key(month), {
      month, pieces_sold: n(m.pieces_sold), sales: n(m.sales), costed_sales: n(m.costed_sales), order_profit: n(m.order_profit), trade_profit: n(m.trade_profit),
      pv_profit: 0, ad_profit: 0, expenses: n(m.expenses), net_profit: n(m.net_profit), no_cost_pieces: n(m.no_cost_pieces), no_cost_sales: n(m.no_cost_sales),
    });
  }
  for (const p of pieces) {
    const month = p.date_sold ? `${p.date_sold.slice(0, 7)}-01` : null;
    let t = map.get(key(month));
    if (!t) {
      t = { month, pieces_sold: 0, sales: 0, costed_sales: 0, order_profit: 0, trade_profit: 0, pv_profit: 0, ad_profit: 0, expenses: 0, net_profit: 0, no_cost_pieces: 0, no_cost_sales: 0 };
      map.set(key(month), t);
    }
    t.net_profit = cents(t.net_profit + addPiece(t, p));
    if (!p.cost_known) t.no_cost_sales = cents(t.no_cost_sales + n(p.sale_price));
  }
  return [...map.values()].sort((a, b) => (a.month === b.month ? 0 : !a.month ? 1 : !b.month ? -1 : b.month.localeCompare(a.month)));
}

/** buyer_profit rows with each buyer's P-Vinere and ADORNET pieces added in. Biggest profit first. */
export function mergeBuyers(buyers: Row[], pieces: CompanyPiece[]): BuyerTotals[] {
  const map = new Map<string, BuyerTotals>();
  for (const b of buyers) {
    map.set(String(b.buyer_id), {
      buyer_id: String(b.buyer_id), buyer: String(b.buyer ?? ""), pieces_sold: n(b.pieces_sold), sales: n(b.sales), costed_sales: n(b.costed_sales),
      order_profit: n(b.order_profit), trade_profit: n(b.trade_profit), pv_profit: 0, ad_profit: 0, profit: n(b.profit), no_cost_pieces: n(b.no_cost_pieces),
    });
  }
  for (const p of pieces) {
    let t = map.get(String(p.buyer_id));
    if (!t) {
      t = { buyer_id: String(p.buyer_id), buyer: p.buyer, pieces_sold: 0, sales: 0, costed_sales: 0, order_profit: 0, trade_profit: 0, pv_profit: 0, ad_profit: 0, profit: 0, no_cost_pieces: 0 };
      map.set(t.buyer_id, t);
    }
    t.profit = cents(t.profit + addPiece(t, p));
  }
  return [...map.values()].sort((a, b) => b.profit - a.profit || a.buyer.localeCompare(b.buyer));
}
