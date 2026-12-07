import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Kpi } from "@/components/kpi";
import { num, usd } from "@/lib/ledger";
import { signedUsd } from "@/lib/reports";

type Client = Awaited<ReturnType<typeof createClient>>;

/** The ids of all P-Vinere pieces. Empty if the database update has not been run yet. */
export async function pvineIds(supabase: Client): Promise<Set<string>> {
  const ids = new Set<string>();
  for (let from = 0; from < 20000; from += 1000) {
    const { data, error } = await supabase.from("orders").select("id").eq("company", "pvinere").order("id").range(from, from + 999);
    if (error) break;
    (data ?? []).forEach((r) => ids.add(String(r.id)));
    if ((data ?? []).length < 1000) break;
  }
  return ids;
}

/** The summary cards of the Orders and P-Vinere tabs (same cards for both). `k` is one row of company_orders_kpi.
 *  `hidePayments` drops the two payment cards (P-Vinere staff never see payments). */
export function ordersCards(k: Record<string, unknown> | null | undefined, owner: boolean, stockValue: number, hidePayments = false): Kpi[] {
  if (!k) return [];
  const all: Kpi[] = owner ? [
    { label: "Total revenue", value: usd.format(num(k.revenue)), sub: `from ${num(k.sold_items)} sold items` },
    { label: "Total cost", value: usd.format(num(k.cost)), sub: "manufacturing + labor" },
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
