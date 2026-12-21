import type { Metadata } from "next";
import { VStack } from "@astryxdesign/core/Stack";
import { BackLink } from "@/components/back-link";
import { PageHeader } from "@/components/page-header";
import { requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ExpenseForm, emptyExpense } from "../expense-form";

export const metadata: Metadata = { title: "Add expense" };

export default async function NewExpensePage() {
  await requirePermission("expenses.manage");
  const supabase = await createClient();
  const { data } = await supabase.from("expenses").select("category").limit(2000);
  return (
    <VStack gap={5} className="max-w-2xl">
      <BackLink href="/dashboard/expenses" label="All expenses" />
      <PageHeader title="Add expense" />
      <ExpenseForm initial={emptyExpense} categories={[...new Set((data ?? []).map((c) => c.category as string))].sort()} />
    </VStack>
  );
}
