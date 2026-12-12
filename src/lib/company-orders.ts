import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Kpi } from "@/components/kpi";
import { num, usd } from "@/lib/ledger";
import { signedUsd } from "@/lib/reports";

type Client = Awaited<ReturnType<typeof createClient>>;

/** The ids of all pieces of one company. Empty if the database update has not been run yet. */
async function idsOf(supabase: Client, company: string): Promise<Set<string>> {
  const ids = new Set<string>();
  for (let from = 0; from < 20000; from += 1000) {
    const { data, error } = await supabase.from("orders").select("id").eq("company", company).order("id").range(from, from + 999);
    if (error) break;
    (data ?? []).forEach((r) => ids.add(String(r.id)));
    if ((data ?? []).length < 1000) break;
  }
  return ids;
}

/** The ids of all P-Vinere pieces. */
export const pvineIds = (supabase: Client) => idsOf(supabase, "pvinere");
/** The ids of all ADORNET Jewels.in pieces. */
export const adornetIds = (supabase: Client) => idsOf(supabase, "adornet");

/** The summary cards of the Orders, P-Vinere and ADORNET tabs (same cards for all). `k` is one row of company_orders_kpi.
 *  `hidePayments` drops the two payment cards (P-Vinere staff never see payments). */
export function ordersCards(k: Record<string, unknown> | null | undefined, owner: boolean, stockValue: number, hidePayments = false, costNote = "manufacturing + labor"): Kpi[] {
  if (!k) return [];
  const all: Kpi[] = owner ? [
    { label: "Total revenue", value: usd.format(num(k.revenue)), sub: `from ${num(k.sold_items)} sold items` },
    { label: "Total cost", value: usd.format(num(k.cost)), sub: costNote },
    { label: "Gross profit / loss", value: signedUsd(num(k.profit)), sub: "sold pieces with a cost on file", tone: num(k.profit) < 0 ? "bad" : "good" },
    { label: "Amount collected", value: usd.format(num(k.collected)), sub: "payments received" },
    { label: "Outstanding balance", value: usd.format(num(k.outstanding)), sub: "across all orders", tone: "warn" },
    { label: "Stock on hand", value: String(num(k.stock_items)), sub: `unsold items worth ${usd.format(stockValue)} at cost` },
  ] : [
    { label: "Total revenue", value: usd.format(num(k.revenue)), sub: `from ${num(k.sold_items)} sold items` },
    { label: "Amount collected", value: usd.format(num(k.collected)), sub: "payments received" },
    { label: "Outstanding balance", value: usd.format(num(k.outstanding)), sub: "across all orders", tone: "warn" },
    { label: "Stock on hand", value: String(num(k.stock_items)), sub: "pieces not sold yet" },
  ];
  return hidePayments ? all.filter((c) => c.label !== "Amount collected" && c.label !== "Outstanding balance") : all;
}
