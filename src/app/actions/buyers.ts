"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { buyerPaymentSchema } from "@/lib/buyer-payment";
import type { ActionResult } from "@/app/actions/auth";

const UUID = /^[0-9a-f-]{36}$/i;

function friendly(error: { code?: string; message: string }): string {
  if (error.code === "42501" || error.code === "P0001" || error.code === "P0002") return error.message;
  if (error.code === "23505") return "This payment was already recorded.";
  if (error.code === "23503") return "Something else still points to this buyer, so it could not be changed.";
  if (error.code === "42883" || error.code === "PGRST202") return "This feature needs its database update first (supabase/migrations/20261205000017_buyer_payments.sql).";
  return error.message.length < 200 ? error.message : "That did not save. Check your internet connection and try again; if it keeps happening, refresh the page.";
}

export async function renameBuyer(values: { id: string; name: string }): Promise<ActionResult> {
  await requirePermission("buyers.manage");
  if (!UUID.test(values.id)) return { error: "That buyer does not exist." };
  const name = (values.name ?? "").trim();
  if (name.length < 1 || name.length > 120) return { error: "Enter a name of up to 120 characters." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("rename_buyer", { p_id: values.id, p_name: name });
  if (error) return { error: friendly(error) };
  revalidatePath("/dashboard", "layout");
  return { success: "Renamed." };
}

/** Moves all memos of `from` to `into` and removes `from`. */
export async function mergeBuyers(values: { from: string; into: string }): Promise<ActionResult> {
  await requirePermission("buyers.manage");
  if (!UUID.test(values.from) || !UUID.test(values.into)) return { error: "That buyer does not exist." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("merge_buyers", { p_from: values.from, p_into: values.into });
  if (error) return { error: friendly(error) };
  revalidatePath("/dashboard", "layout");
  return { success: "Merged." };
}

/** One payment from a buyer, spread over several of their memos. All memos are paid, or none (the database checks every amount). */
export async function recordBuyerPayment(values: unknown): Promise<ActionResult> {
  await requirePermission("payments.record");
  const p = buyerPaymentSchema.safeParse(values);
  if (!p.success) return { error: p.error.issues[0]?.message ?? "Check the payment and try again." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("record_buyer_payment", {
    p_buyer: p.data.buyerId,
    p_paid_on: p.data.paidOn,
    p_allocations: p.data.allocations.map((a) => ({ memo_id: a.memoId, amount: Number(a.amount) })),
    p_key: p.data.key ?? null,
  });
  if (error) return { error: friendly(error) };
  revalidatePath("/dashboard", "layout");
  const n = p.data.allocations.length;
  return { success: `Payment recorded on ${n} ${n === 1 ? "memo" : "memos"}.` };
}
