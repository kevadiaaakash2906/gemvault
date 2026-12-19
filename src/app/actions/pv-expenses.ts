"use server";

import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/app/actions/auth";
import { requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { pvExpenseIdSchema, pvExpenseSchema } from "@/lib/pv-expense";

function friendly(error: { code?: string; message: string }): string {
  if (error.code === "42883" || error.code === "PGRST202") return "This feature needs its database update first (supabase/migrations/20261210000023_pv_expenses.sql).";
  if (error.code === "23514") return "One of the values is outside the allowed range.";
  if (error.code === "42501" || error.code === "P0001" || error.code === "P0002") return error.message;
  return error.message.length < 200 ? error.message : "That did not save. Check your internet connection and try again; if it keeps happening, refresh the page.";
}

/** P-Vinere staff log an expense in rupees. It is only a record: no total or report uses it. */
export async function addPvExpense(values: unknown): Promise<ActionResult> {
  await requirePermission("pvexpenses.manage");
  const p = pvExpenseSchema.safeParse(values);
  if (!p.success) return { error: p.error.issues[0]?.message ?? "Check the form and try again." };
  const { error } = await (await createClient()).rpc("add_pv_expense", { p: p.data });
  if (error) return { error: friendly(error) };
  revalidatePath("/dashboard/pv-expenses");
  return { success: "Expense logged." };
}

export async function deletePvExpense(values: unknown): Promise<ActionResult> {
  await requirePermission("pvexpenses.manage");
  const p = pvExpenseIdSchema.safeParse(values);
  if (!p.success) return { error: "This page is out of date. Refresh it and try again." };
  const { error } = await (await createClient()).rpc("delete_pv_expense", { p_id: p.data.id });
  if (error) return { error: friendly(error) };
  revalidatePath("/dashboard/pv-expenses");
  return { success: "Deleted." };
}
