import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PortalShell, PortalTitle, buyerName } from "../portal-shell";
import { RequestsList, type RequestRowView } from "./requests-list";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Requests" };

/** A buyer's own enquiries and hold or memo requests: one quiet line each, tap for the designs, their note and our reply. */
export default async function RequestsPage() {
  const session = await requireSession();
  if (session.role) redirect("/dashboard");
  const supabase = await createClient();
  if (!(await supabase.rpc("is_approved_buyer")).data) redirect("/portal");
  const { data, error } = await supabase.from("buyer_requests")
    .select("id,kind,items,note,status,staff_note,created_at,handled_at").order("created_at", { ascending: false }).limit(100);
  const rows = (data ?? []) as RequestRowView[];
  const waiting = rows.filter((r) => r.status === "new").length;

  return (
    <PortalShell active="/portal/requests" name={buyerName(session.fullName, session.email)}>
      <PortalTitle title="Requests" sub={rows.length ? (waiting ? `${waiting} waiting for our reply` : "All answered") : undefined} />

      <RequestsList rows={rows} error={!!error} />
    </PortalShell>
  );
}
