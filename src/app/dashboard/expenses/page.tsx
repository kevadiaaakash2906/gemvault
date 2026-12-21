import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { VStack } from "@astryxdesign/core/Stack";
import { DownloadButton } from "@/components/download-button";
import { PageHeader } from "@/components/page-header";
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
    <VStack gap={5}>
      <PageHeader
        title="Expenses"
        description={`${rows.length} ${rows.length === 1 ? "entry" : "entries"} · all entries total ${usd.format(grand)}`}
        actions={<>
          <DownloadButton href="/dashboard/export?sheet=expenses" />
          {manage && <Button href="/dashboard/expenses/new" label="Add expense" variant="primary" icon={<Plus className="size-4" aria-hidden />} />}
        </>}
      />
      {cards.length > 0 && <KpiStrip cards={cards} label="Expenses summary" />}
      {exp.failed && <Banner status="error" collapsible={false} title="Could not load all expenses. Please refresh the page." />}
      <ExpensesBrowser rows={rows} manage={manage} initial={{ q: (sp.q ?? "").slice(0, 80), category: sp.category ?? "", page: parsePage(sp.page) }} />
    </VStack>
  );
}
