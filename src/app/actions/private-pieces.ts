"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { setHiddenSchema } from "@/lib/private-pieces";
import type { ActionResult } from "@/app/actions/auth";

/** The owner keeps pieces out of the buyer catalogue and share links, or shows them again. */
export async function setCatalogueHidden(values: unknown): Promise<ActionResult> {
  await requirePermission("catalogue.private");
  const p = setHiddenSchema.safeParse(values);
  if (!p.success) return { error: p.error.issues[0]?.message ?? "This page is out of date. Refresh it and try again." };
  const { error } = await (await createClient()).rpc("set_catalogue_hidden", { p_kind: p.data.kind, p_ids: p.data.ids, p_hidden: p.data.hidden });
  if (error) {
    if (error.code === "42883" || error.code === "PGRST202" || error.code === "42703") return { error: "This needs its database update first (supabase/migrations/20261219000032_private_pieces.sql)." };
    return { error: error.code === "42501" || error.code === "P0001" ? error.message : "That did not save. Check your internet connection and try again; if it keeps happening, refresh the page." };
  }
  revalidatePath("/dashboard/private");
  const n = p.data.ids.length;
  return { success: p.data.hidden ? `${n === 1 ? "Piece" : `${n} pieces`} kept private.` : `${n === 1 ? "Piece" : `${n} pieces`} back in the catalogue.` };
}
