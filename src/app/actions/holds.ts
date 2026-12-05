"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/app/actions/auth";

const UUID = /^[0-9a-f-]{36}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const MEMO = /^[A-Za-z0-9._-]{1,20}$/;

function friendly(error: { code?: string; message: string }): string {
  if (error.code === "42501" || error.code === "P0001" || error.code === "P0002") return error.message;
  if (error.code === "42883" || error.code === "PGRST202") return "This feature needs its database update first (supabase/migrations/20261205000016_holds_memo_trades.sql).";
  return error.message.length < 200 ? error.message : "Something went wrong. Please try again.";
}

type HoldInput = { held_by: string; since?: string; note?: string; memo?: string };

/** Checks what was typed. Returns the cleaned values, or an error message. */
function clean(values: HoldInput): { error: string } | { held_by: string; since: string | null; note: string | null; memo: string | null } {
  const held_by = (values.held_by ?? "").trim();
  if (held_by.length < 1 || held_by.length > 120) return { error: "Enter who has the piece (up to 120 characters)." };
  const since = (values.since ?? "").trim();
  if (since && !DATE.test(since)) return { error: "The date is not valid." };
  const note = (values.note ?? "").trim();
  if (note.length > 300) return { error: "The note is too long (300 characters at most)." };
  const memo = (values.memo ?? "").trim();
  if (memo && !MEMO.test(memo)) return { error: "Memo: letters, numbers and . _ - only (up to 20)." };
  return { held_by, since: since || null, note: note || null, memo: memo || null };
}

/** Marks an unsold piece as out with a customer. It stays in stock and is not counted as a sale. The memo number is optional. */
export async function setOrderHold(values: HoldInput & { order_id: string }): Promise<ActionResult> {
  await requirePermission("orders.hold");
  if (!UUID.test(values.order_id)) return { error: "That order does not exist." };
  const c = clean(values);
  if ("error" in c) return { error: c.error };
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_order_hold", { p_order: values.order_id, p_held_by: c.held_by, p_since: c.since, p_note: c.note, p_memo: c.memo });
  if (error) return { error: friendly(error) };
  revalidatePath("/dashboard", "layout");
  return { success: "Saved." };
}

export async function clearOrderHold(values: { order_id: string }): Promise<ActionResult> {
  await requirePermission("orders.hold");
  if (!UUID.test(values.order_id)) return { error: "That order does not exist." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("clear_order_hold", { p_order: values.order_id });
  if (error) return { error: friendly(error) };
  revalidatePath("/dashboard", "layout");
  return { success: "Back in stock." };
}

/** The same for a trading item. */
export async function setTradeHold(values: HoldInput & { trade_id: string }): Promise<ActionResult> {
  await requirePermission("orders.hold");
  if (!UUID.test(values.trade_id)) return { error: "That trading item does not exist." };
  const c = clean(values);
  if ("error" in c) return { error: c.error };
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_trade_hold", { p_trade: values.trade_id, p_held_by: c.held_by, p_since: c.since, p_note: c.note, p_memo: c.memo });
  if (error) return { error: friendly(error) };
  revalidatePath("/dashboard", "layout");
  return { success: "Saved." };
}

export async function clearTradeHold(values: { trade_id: string }): Promise<ActionResult> {
  await requirePermission("orders.hold");
  if (!UUID.test(values.trade_id)) return { error: "That trading item does not exist." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("clear_trade_hold", { p_trade: values.trade_id });
  if (error) return { error: friendly(error) };
  revalidatePath("/dashboard", "layout");
  return { success: "Back in stock." };
}
