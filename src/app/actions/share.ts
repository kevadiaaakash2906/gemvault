"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { bulkPricesSchema, madeToOrderSchema, shareIdSchema, shareLinkSchema, stylePriceSchema } from "@/lib/share";
import type { ActionResult } from "@/app/actions/auth";

function friendly(error: { code?: string; message: string }): string {
  if (error.code === "42883" || error.code === "PGRST202" || error.code === "42P01") return "This feature needs its database update first (supabase/migrations/20261212000025_share_and_prices.sql, then 20261213000026_share_more.sql).";
  if (error.code === "42501" || error.code === "P0001" || error.code === "P0002") return error.message;
  return error.message.length < 200 ? error.message : "That did not save. Check your internet connection and try again; if it keeps happening, refresh the page.";
}

/** Makes a private link buyers can open without logging in. */
export async function createShareLink(values: unknown): Promise<ActionResult> {
  await requirePermission("share.manage");
  const p = shareLinkSchema.safeParse(values);
  if (!p.success) return { error: p.error.issues[0]?.message ?? "Check the form and try again." };
  const { error } = await (await createClient()).rpc("create_share_link", {
    p_label: p.data.label, p_show_prices: p.data.show_prices, p_days: p.data.days ? Number(p.data.days) : null,
  });
  if (error) return { error: friendly(error) };
  revalidatePath("/dashboard/inventory");
  return { success: "Link created." };
}

export async function revokeShareLink(values: unknown): Promise<ActionResult> {
  await requirePermission("share.manage");
  const p = shareIdSchema.safeParse(values);
  if (!p.success) return { error: "This page is out of date. Refresh it and try again." };
  const { error } = await (await createClient()).rpc("revoke_share_link", { p_id: p.data.id });
  if (error) return { error: friendly(error) };
  revalidatePath("/dashboard/inventory");
  return { success: "Link revoked. It no longer works." };
}

/** Sets (or, when empty, removes) the list price of a style. */
export async function setStylePrice(values: unknown): Promise<ActionResult> {
  await requirePermission("styles.edit");
  const p = stylePriceSchema.safeParse(values);
  if (!p.success) return { error: p.error.issues[0]?.message ?? "Check the price and try again." };
  const { error } = await (await createClient()).rpc("set_style_price", { p_style: p.data.style_id, p_price: p.data.price ? Number(p.data.price) : null });
  if (error) return { error: friendly(error) };
  revalidatePath("/dashboard", "layout");
  return { success: p.data.price ? "Price saved." : "Price removed." };
}

/** Offers a style to buyers as made to order, or stops offering it. */
export async function setMadeToOrder(values: unknown): Promise<ActionResult> {
  await requirePermission("styles.edit");
  const p = madeToOrderSchema.safeParse(values);
  if (!p.success) return { error: p.error.issues[0]?.message ?? "Check the form and try again." };
  const { style_id, on, ct_min, ct_max, metal } = p.data;
  const { error } = await (await createClient()).rpc("set_made_to_order", {
    p_style: style_id, p_on: on, p_ct_min: ct_min ? Number(ct_min) : null, p_ct_max: ct_max ? Number(ct_max) : null, p_metal: metal || null,
  });
  if (error) return { error: friendly(error) };
  revalidatePath("/dashboard", "layout");
  return { success: on ? "Buyers can now ask for this style." : "No longer offered as made to order." };
}

/** Removes a link that is switched off or expired. */
export async function deleteShareLink(values: unknown): Promise<ActionResult> {
  await requirePermission("share.manage");
  const p = shareIdSchema.safeParse(values);
  if (!p.success) return { error: "This page is out of date. Refresh it and try again." };
  const { error } = await (await createClient()).rpc("delete_share_link", { p_id: p.data.id });
  if (error) return { error: friendly(error) };
  revalidatePath("/dashboard/inventory");
  return { success: "Link deleted." };
}

/** Saves many style prices at once (all or nothing). An empty price removes it. */
export async function setStylePrices(values: unknown): Promise<ActionResult> {
  await requirePermission("styles.edit");
  const p = bulkPricesSchema.safeParse(values);
  if (!p.success) return { error: p.error.issues[0]?.message ?? "Check the prices and try again." };
  const { data, error } = await (await createClient()).rpc("set_style_prices", { p_items: p.data.items });
  if (error) return { error: friendly(error) };
  revalidatePath("/dashboard", "layout");
  const n = Number(data);
  return { success: `Saved ${n} ${n === 1 ? "price" : "prices"}.` };
}
