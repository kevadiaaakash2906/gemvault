"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { approveBuyerSchema, linkBuyerSchema, revokeBuyerSchema } from "@/lib/buyer-access";
import type { ActionResult } from "@/app/actions/auth";

function friendly(error: { code?: string; message: string }, migration = "20261214000027_buyer_accounts.sql"): string {
  if (error.code === "42883" || error.code === "PGRST202" || error.code === "42P01" || error.code === "42703") return `This feature needs its database update first (supabase/migrations/${migration}).`;
  if (error.code === "42501" || error.code === "P0001" || error.code === "P0002") return error.message;
  return error.message.length < 200 ? error.message : "That did not save. Check your internet connection and try again; if it keeps happening, refresh the page.";
}

/** The owner lets a signed-up buyer see the catalogue (and optionally the list prices). */
export async function approveBuyer(values: unknown): Promise<ActionResult> {
  await requirePermission("team.manage");
  const p = approveBuyerSchema.safeParse(values);
  if (!p.success) return { error: "This page is out of date. Refresh it and try again." };
  const { error } = await (await createClient()).rpc("approve_buyer", { p_user: p.data.userId, p_show_prices: p.data.show_prices });
  if (error) return { error: friendly(error) };
  revalidatePath("/dashboard/buyer-access");
  return { success: "Buyer approved." };
}

export async function revokeBuyer(values: unknown): Promise<ActionResult> {
  await requirePermission("team.manage");
  const p = revokeBuyerSchema.safeParse(values);
  if (!p.success) return { error: "This page is out of date. Refresh it and try again." };
  const { error } = await (await createClient()).rpc("revoke_buyer", { p_user: p.data.userId });
  if (error) return { error: friendly(error) };
  revalidatePath("/dashboard/buyer-access");
  return { success: "Access removed." };
}

/** Links a buyer's login to their name in the books, so "My account" shows their memos, payments and balance. */
export async function linkBuyerAccount(values: unknown): Promise<ActionResult> {
  await requirePermission("team.manage");
  const p = linkBuyerSchema.safeParse(values);
  if (!p.success) return { error: p.error.issues[0]?.message ?? "This page is out of date. Refresh it and try again." };
  const { error } = await (await createClient()).rpc("link_buyer_account", { p_user: p.data.userId, p_buyer: p.data.buyerId });
  if (error) return { error: friendly(error, "20261218000029_buyer_portal.sql") };
  revalidatePath("/dashboard/buyer-access");
  return { success: p.data.buyerId ? "Linked." : "Unlinked." };
}
