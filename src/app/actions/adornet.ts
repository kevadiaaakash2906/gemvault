"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { adornetSchema } from "@/lib/adornet";
import type { SaveResult } from "@/app/actions/ledger";

function friendly(error: { code?: string; message: string }): string {
  if (error.code === "42883" || error.code === "PGRST202") return "This feature needs its database update first (supabase/migrations/20261211000024_adornet.sql).";
  if (error.code === "23514") return "One of the values is outside the allowed range. Check the weights, prices and dates.";
  if (error.code === "42501" || error.code === "P0001" || error.code === "P0002") return error.message;
  return error.message.length < 200 ? error.message : "That did not save. Check your internet connection and try again; if it keeps happening, refresh the page.";
}

/** Adds or edits an ADORNET Jewels piece (owner and staff). */
export async function saveAdornet(values: unknown): Promise<SaveResult> {
  await requirePermission("orders.edit");
  const parsed = adornetSchema.safeParse(values);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form and try again." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("save_adornet_order", { p: parsed.data });
  if (error) return { error: friendly(error) };
  revalidatePath("/dashboard", "layout");
  return { id: data as string, success: "Saved." };
}
