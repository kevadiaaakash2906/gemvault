import type { Metadata } from "next";
import Link from "next/link";
import { Download, Plus } from "lucide-react";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { fetchAllRows } from "@/lib/fetch-all";
import { num, parsePage, usd } from "@/lib/ledger";
import { KpiStrip, type Kpi } from "@/components/kpi";
import { ExpensesBrowser, type ExpenseRow } from "@/components/expenses-browser";

export const metadata: Metadata = { title: "Expenses" };

export default async function ExpensesPage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string; page?: string }> }) {
  const session = await requirePermission("expenses.view");
  const manage = can(session.role, "expenses.manage");
  const sp = await searchParams;
  const supabase = await createClient();
  const [exp, { data: k }] = await Promise.all([
    fetchAllRows(supabase, "expenses", "sr_no"),
    Promise.resolve(supabase.from("expenses_kpi").select("*").maybeSingle()),
  ]);
  const rows = exp.rows as unknown as ExpenseRow[];
  const grand = rows.reduce((n, e) => n + num(e.amount), 0);
  const cards: Kpi[] = !k ? [] : [
    { label: "Total expenses", value: usd.format(num(k.total)), sub: "all time spend" },
    { label: "Record count", value: String(num(k.entries)), sub: "expense entries" },
    { label: "Top category", value: k.top_category ?? "—", sub: "highest spend area" },
    { label: "Avg per entry", value: usd.format(num(k.avg_amount)), sub: "mean expense size" },
  ];
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="font-display text-3xl text-forest">Expenses</h1><p className="text-ink-soft">{rows.length} {rows.length === 1 ? "entry" : "entries"} · all entries total {usd.format(grand)}</p></div>
        <div className="flex gap-2">
          <a href="/dashboard/export?sheet=expenses" className="inline-flex min-h-11 items-center gap-2 rounded-md border border-gold-soft bg-white px-4 text-sm font-semibold hover:bg-parchment"><Download className="size-4" aria-hidden /> Download Excel</a>
          {manage && <Link href="/dashboard/expenses/new" className="inline-flex min-h-11 items-center gap-2 rounded-md bg-forest px-4 text-sm font-semibold text-ivory hover:bg-forest-deep"><Plus className="size-4" aria-hidden /> Add expense</Link>}
        </div>
      </div>
      {cards.length > 0 && <KpiStrip cards={cards} label="Expenses summary" />}
      {exp.failed && <p role="alert" className="rounded-md border border-danger/40 bg-red-50 p-3 text-danger">Could not load all expenses. Please refresh the page.</p>}
      <ExpensesBrowser rows={rows} manage={manage} initial={{ q: (sp.q ?? "").slice(0, 80), category: sp.category ?? "", page: parsePage(sp.page) }} />
    </div>
  );
}
