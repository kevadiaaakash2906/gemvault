import type { Metadata } from "next";
import Link from "next/link";
import clsx from "clsx";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { REQUEST_STATUSES, type RequestRow, type RequestStatus } from "@/lib/buyer-requests";
import { BuyerRequestRow } from "@/components/buyer-request-row";

export const metadata: Metadata = { title: "Buyer requests" };

const TABS: { value: RequestStatus | "all"; label: string }[] = [
  { value: "new", label: "New" }, { value: "done", label: "Done" }, { value: "declined", label: "Declined" }, { value: "all", label: "All" },
];

/** Enquiries and hold or memo requests that approved buyers send from the catalogue. Staff act on them with the usual tools. */
export default async function BuyerRequestsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const session = await requirePermission("requests.view");
  const sp = await searchParams;
  const status = (REQUEST_STATUSES as readonly string[]).includes(sp.status ?? "") ? (sp.status as RequestStatus) : sp.status === "all" ? "all" : "new";
  const { data, error } = await (await createClient()).rpc("buyer_request_list", status === "all" ? {} : { p_status: status });
  const rows = (data ?? []) as RequestRow[];
  const missing = error && (error.code === "PGRST202" || error.code === "42883" || error.code === "42P01");

  return (
    <div className="max-w-5xl space-y-6">
      <div>
        <h1 className="font-display text-3xl text-forest">Buyer requests</h1>
        <p className="mt-1 max-w-prose text-ink-soft">Lists that approved buyers send from the catalogue. Nothing is reserved automatically: put a piece on hold from <Link href="/dashboard/out" className="underline underline-offset-4">Out with customers</Link> or make a memo as usual, then mark the request done and add a short reply the buyer will see.</p>
      </div>

      <nav aria-label="Filter by status" className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Link key={t.value} href={t.value === "new" ? "/dashboard/requests" : `/dashboard/requests?status=${t.value}`} aria-current={status === t.value ? "page" : undefined}
            className={clsx("inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium", status === t.value ? "border-forest bg-forest text-ivory" : "border-gold-soft bg-white hover:bg-parchment")}>
            {t.label}
          </Link>
        ))}
      </nav>

      {error ? (
        <p role="alert" className="rounded-md border border-danger/40 bg-red-50 p-3 text-danger">
          {missing ? "This page needs its database update first (supabase/migrations/20261218000029_buyer_portal.sql)." : "Could not load the requests. Please refresh the page."}
        </p>
      ) : (
        <ul className="space-y-3">
          {rows.map((r) => <BuyerRequestRow key={r.id} row={r} canManage={can(session.role, "requests.manage")} canDelete={can(session.role, "requests.delete")} />)}
          {rows.length === 0 && <li className="rounded-md border border-gold-soft bg-white p-8 text-center text-ink-soft">{status === "new" ? "No new requests." : "Nothing here."}</li>}
        </ul>
      )}
    </div>
  );
}
