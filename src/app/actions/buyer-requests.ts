"use server";

import { revalidatePath } from "next/cache";
import { requirePermission, requireSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { deleteRequestSchema, requestSchema, requestStatusSchema } from "@/lib/buyer-requests";
import type { ActionResult } from "@/app/actions/auth";
import { sendRequestAlert } from "@/lib/alerts";
import { siteUrl } from "@/lib/site-url";

const MIGRATION = "supabase/migrations/20261218000029_buyer_portal.sql";

function friendly(error: { code?: string; message: string }): string {
  if (error.code === "42883" || error.code === "PGRST202" || error.code === "42P01") return `This feature needs its database update first (${MIGRATION}).`;
  if (error.code === "42501" || error.code === "P0001" || error.code === "P0002" || error.code === "22023") return error.message;
  return error.message.length < 200 ? error.message : "That did not save. Check your internet connection and try again; if it keeps happening, refresh the page.";
}

/** An approved buyer sends their list: an enquiry, or a request to hold or memo the pieces. Staff act on it by hand. */
export async function submitBuyerRequest(values: unknown): Promise<ActionResult> {
  const session = await requireSession();
  if (session.role) return { error: "Requests are sent from a buyer account." };
  const p = requestSchema.safeParse(values);
  if (!p.success) return { error: p.error.issues[0]?.message ?? "Check your list and try again." };
  const { error } = await (await createClient()).rpc("submit_buyer_request", { p_kind: p.data.kind, p_items: p.data.items, p_note: p.data.note ?? null });
  if (error) return { error: friendly(error) };
  revalidatePath("/portal/requests");
  revalidatePath("/dashboard", "layout");
  await sendRequestAlert({ kind: p.data.kind, items: p.data.items, note: p.data.note, buyerName: session.fullName, buyerEmail: session.email, siteUrl: await siteUrl() });
  return { success: "Sent. We will get back to you shortly." };
}

export async function setBuyerRequestStatus(values: unknown): Promise<ActionResult> {
  await requirePermission("requests.manage");
  const p = requestStatusSchema.safeParse(values);
  if (!p.success) return { error: p.error.issues[0]?.message ?? "This page is out of date. Refresh it and try again." };
  const { error } = await (await createClient()).rpc("set_buyer_request_status", { p_id: p.data.id, p_status: p.data.status, p_staff_note: p.data.staffNote || null });
  if (error) return { error: friendly(error) };
  revalidatePath("/dashboard/requests");
  revalidatePath("/dashboard", "layout");
  return { success: p.data.status === "new" ? "Moved back to new." : p.data.status === "done" ? "Marked done." : "Marked declined." };
}

/** The owner deletes a request for good (a test, spam or a duplicate). The audit log keeps a note of it. */
export async function deleteBuyerRequest(values: unknown): Promise<ActionResult> {
  await requirePermission("requests.delete");
  const p = deleteRequestSchema.safeParse(values);
  if (!p.success) return { error: "This page is out of date. Refresh it and try again." };
  const { error } = await (await createClient()).rpc("delete_buyer_request", { p_id: p.data.id });
  if (error) {
    if (error.code === "42883" || error.code === "PGRST202") return { error: "Deleting needs its database update first (supabase/migrations/20261218000030_delete_buyer_request.sql)." };
    return { error: friendly(error) };
  }
  revalidatePath("/dashboard/requests");
  revalidatePath("/dashboard", "layout");
  return { success: "Request deleted." };
}
