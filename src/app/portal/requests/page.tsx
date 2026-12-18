import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import clsx from "clsx";
import { requireSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { REQUEST_KIND_SHORT, REQUEST_STATUS_LABEL, type RequestKind, type RequestLine, type RequestStatus } from "@/lib/buyer-requests";
import { PortalHeading, PortalShell } from "../portal-shell";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My requests" };

type Row = { id: string; kind: RequestKind; items: RequestLine[]; note: string | null; status: RequestStatus; staff_note: string | null; created_at: string; handled_at: string | null };
const when = (ts: string) => new Date(ts).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
const TONE: Record<RequestStatus, string> = { new: "bg-amber-100 text-amber-900", done: "bg-emerald-100 text-emerald-900", declined: "bg-parchment text-ink-soft" };

/** A buyer's own enquiries and hold or memo requests, with our reply. */
export default async function MyRequestsPage() {
  const session = await requireSession();
  if (session.role) redirect("/dashboard");
  const supabase = await createClient();
  if (!(await supabase.rpc("is_approved_buyer")).data) redirect("/portal");
  const { data, error } = await supabase.from("buyer_requests")
    .select("id,kind,items,note,status,staff_note,created_at,handled_at").order("created_at", { ascending: false }).limit(100);
  const rows = (data ?? []) as Row[];

  return (
    <PortalShell active="/portal/requests">
      <PortalHeading eyebrow="Your enquiries" title="My" accent="requests">
        <p>Lists you have sent us from the catalogue, newest first. A hold or memo is only in place once we confirm it with you.</p>
      </PortalHeading>
      {error ? (
        <p role="alert" className="rounded-md border border-gold-soft bg-white p-6 text-ink-soft">Requests are not available yet. Please contact us directly.</p>
      ) : rows.length === 0 ? (
        <div className="rounded-md border border-gold-soft bg-white p-10 text-center text-ink-soft">
          You have not sent any requests yet. <Link href="/portal" className="font-medium text-forest underline underline-offset-4">Browse the catalogue</Link> and tap + to start a list.
        </div>
      ) : (
        <ul className="space-y-4">
          {rows.map((r) => (
            <li key={r.id} className="space-y-3 rounded-xl border border-gold-soft bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-display text-xl text-forest">{REQUEST_KIND_SHORT[r.kind]} <span className="font-sans text-sm text-ink-soft">· {when(r.created_at)}</span></p>
                <span className={clsx("rounded-full px-3 py-1 text-xs font-semibold", TONE[r.status])}>{REQUEST_STATUS_LABEL[r.status]}</span>
              </div>
              <ul className="flex flex-wrap gap-2 text-sm">
                {r.items.map((i) => <li key={`${i.kind}:${i.title}`} className="rounded-full border border-gold-soft px-3 py-1">{i.title}{i.qty > 1 && <span className="text-ink-soft"> × {i.qty}</span>}</li>)}
              </ul>
              {r.note && <p className="whitespace-pre-line text-sm"><span className="text-ink-soft">Your note: </span>{r.note}</p>}
              {r.staff_note && <p className="whitespace-pre-line rounded-md bg-parchment p-3 text-sm"><span className="font-medium">Our reply: </span>{r.staff_note}</p>}
            </li>
          ))}
        </ul>
      )}
    </PortalShell>
  );
}
