"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { invoiceSettingsSchema } from "@/lib/invoice";
import type { ActionResult } from "@/app/actions/auth";

function friendly(error: { code?: string; message: string }): string {
  if (error.code === "42883" || error.code === "PGRST202") return "This feature needs its database update first (supabase/migrations/20261203000015_invoice_settings.sql).";
  if (error.code === "23514") return "One of the values is outside the allowed range.";
  if (error.code === "42501" || error.code === "P0001") return error.message;
  return error.message.length < 200 ? error.message : "That did not save. Check your internet connection and try again; if it keeps happening, refresh the page.";
}

export async function saveInvoiceSettings(values: unknown): Promise<ActionResult> {
  await requirePermission("settings.edit");
  const p = invoiceSettingsSchema.safeParse(values);
  if (!p.success) return { error: p.error.issues[0]?.message ?? "Check the form and try again." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("save_invoice_settings", { p: p.data });
  if (error) return { error: friendly(error) };
  revalidatePath("/dashboard", "layout");
  return { success: "Invoice settings saved." };
}
