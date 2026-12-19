"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { orderSchema } from "@/lib/validation";
import type { SaveResult } from "@/app/actions/ledger";

function friendly(error: { code?: string; message: string }): string {
  if (error.code === "42883" || error.code === "PGRST202") return "This feature needs its database update first (supabase/migrations/20261208000021_pv_staff_access.sql).";
  if (error.code === "23514") return "One of the values is outside the allowed range. Check the weights, prices and dates.";
  if (error.code === "42501" || error.code === "P0001" || error.code === "P0002") return error.message;
  return error.message.length < 200 ? error.message : "That did not save. Check your internet connection and try again; if it keeps happening, refresh the page.";
}

/** Adds or edits a P-Vinere piece. Same fields and rules as an order, numbered on its own. */
export async function savePOrder(values: unknown): Promise<SaveResult> {
  await requirePermission("pvinere.edit");
  const parsed = orderSchema.safeParse(values);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form and try again." };
  const { cost, ...order } = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("save_p_order", { p: order, p_cost: cost ?? null });
  if (error) return { error: friendly(error) };
  revalidatePath("/dashboard", "layout");
  return { id: data as string, success: "Saved." };
}
