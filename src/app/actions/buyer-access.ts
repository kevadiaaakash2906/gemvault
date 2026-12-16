"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { approveBuyerSchema, revokeBuyerSchema } from "@/lib/buyer-access";
import type { ActionResult } from "@/app/actions/auth";

function friendly(error: { code?: string; message: string }): string {
  if (error.code === "42883" || error.code === "PGRST202" || error.code === "42P01") return "This feature needs its database update first (supabase/migrations/20261214000027_buyer_accounts.sql).";
  if (error.code === "42501" || error.code === "P0001" || error.code === "P0002") return error.message;
  return error.message.length < 200 ? error.message : "Something went wrong. Please try again.";
}

/** The owner lets a signed-up buyer see the catalogue (and optionally the list prices). */
export async function approveBuyer(values: unknown): Promise<ActionResult> {
  await requirePermission("team.manage");
  const p = approveBuyerSchema.safeParse(values);
  if (!p.success) return { error: "Invalid request." };
  const { error } = await (await createClient()).rpc("approve_buyer", { p_user: p.data.userId, p_show_prices: p.data.show_prices });
  if (error) return { error: friendly(error) };
  revalidatePath("/dashboard/buyer-access");
  return { success: "Buyer approved." };
}

export async function revokeBuyer(values: unknown): Promise<ActionResult> {
  await requirePermission("team.manage");
  const p = revokeBuyerSchema.safeParse(values);
  if (!p.success) return { error: "Invalid request." };
  const { error } = await (await createClient()).rpc("revoke_buyer", { p_user: p.data.userId });
  if (error) return { error: friendly(error) };
  revalidatePath("/dashboard/buyer-access");
  return { success: "Access removed." };
}
