import type { Metadata } from "next";
import { Banner } from "@astryxdesign/core/Banner";
import { VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { PageHeader } from "@/components/page-header";
import { requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fetchAllRows } from "@/lib/fetch-all";
import { num } from "@/lib/ledger";
import { PvExpenseForm, PvExpensesTable, type PvExpenseRow as Row } from "@/components/pv-expense-form";

export const metadata: Metadata = { title: "My expenses" };
const rupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 });

export default async function PvExpensesPage() {
  await requirePermission("pvexpenses.manage");
  const list = await fetchAllRows(await createClient(), "pv_expenses", "sr_no");
  const rows = list.rows as unknown as Row[];
  rows.sort((a, b) => String(b.expense_date).localeCompare(String(a.expense_date)) || b.sr_no - a.sr_no);

  const total = rows.reduce((n, r) => n + num(r.amount_inr), 0);
  return (
    <VStack gap={5} className="max-w-4xl">
      <PageHeader title="My expenses" description="Delivery charges and similar costs, in rupees. A private log only you can see." />
      <PvExpenseForm />
      {list.failed && <Banner status="error" collapsible={false} title="Could not load the log. If you have not run the database update 20261210000023_pv_expenses.sql yet, run it first, then refresh." />}
      <Text type="supporting" color="secondary" hasTabularNumbers>{rows.length} {rows.length === 1 ? "entry" : "entries"}{rows.length > 0 ? ` · ${rupees.format(total)} in all` : ""}</Text>
      <PvExpensesTable rows={rows} />
    </VStack>
  );
}
