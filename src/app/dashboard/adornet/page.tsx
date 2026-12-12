import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Plus } from "lucide-react";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { fetchAllRows } from "@/lib/fetch-all";
import { num, parsePage } from "@/lib/ledger";
import { KpiStrip } from "@/components/kpi";
import { adornetIds, ordersCards } from "@/lib/company-orders";
import { AdornetBrowser, type AdornetRow } from "@/components/adornet-browser";
import type { HoldInfo } from "@/components/orders-browser";

export const metadata: Metadata = { title: "ADORNET Jewels.in" };
const STATUSES = ["Not Sold", "Out", "Unpaid", "Partial", "Paid"];

export default async function AdornetPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; page?: string }> }) {
  const session = await requirePermission("orders.view");
  if (session.role === "pv_staff") redirect("/dashboard");
  const sp = await searchParams;
  const owner = can(session.role, "costs.view");
  const supabase = await createClient();

  const [orders, costs, kRes, stockRes, holdRes, ids] = await Promise.all([
    fetchAllRows(supabase, "order_overview", "sr_no"),
    owner ? fetchAllRows(supabase, "order_costs", "order_id") : Promise.resolve({ rows: [] as Record<string, unknown>[], failed: false }),
    Promise.resolve(supabase.from("company_orders_kpi").select("*").eq("company", "adornet").maybeSingle()),
    Promise.resolve(supabase.rpc("live_stock_value_company", { p_company: "adornet" })),
    Promise.resolve(supabase.from("held_pieces").select("piece_id,held_by,memo_no,memo_id").eq("kind", "Order").limit(5000)),
    adornetIds(supabase),
  ]);
  const rows = (orders.rows as unknown as AdornetRow[]).filter((r) => ids.has(String(r.id)));
  const purchase: Record<string, number> = {};
  costs.rows.forEach((c) => { if (num(c.usd_cost) > 0) purchase[String(c.order_id)] = num(c.usd_cost); });
  const holds: Record<string, HoldInfo> = {};
  (holdRes.data ?? []).forEach((h) => { holds[String(h.piece_id)] = { held_by: String(h.held_by), memo_no: h.memo_no ? String(h.memo_no) : null, memo_id: h.memo_id ? String(h.memo_id) : null }; });
  const k = kRes.data;
  const cards = ordersCards(k, owner, num(stockRes.data ?? k?.stock_value), false, "purchase price");

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl text-forest">ADORNET Jewels.in</h1>
          <p className="text-ink-soft">Pieces of ADORNET. They can share a memo with the other tabs.</p>
        </div>
        {can(session.role, "orders.edit") && (
          <Link href="/dashboard/adornet/new" className="inline-flex min-h-11 items-center gap-2 rounded-md bg-forest px-4 text-sm font-semibold text-ivory hover:bg-forest-deep"><Plus className="size-4" aria-hidden /> Add piece</Link>
        )}
      </div>
      {cards.length > 0 && <KpiStrip cards={cards} label="ADORNET summary" />}
      {(orders.failed || costs.failed) && <p role="alert" className="rounded-md border border-danger/40 bg-red-50 p-3 text-danger">Could not load all pieces. Please refresh the page.</p>}
      <AdornetBrowser rows={rows} purchase={purchase} holds={holds}
        initial={{ q: (sp.q ?? "").slice(0, 80), status: STATUSES.includes(sp.status ?? "") ? (sp.status as string) : "", page: parsePage(sp.page) }} />
    </div>
  );
}
