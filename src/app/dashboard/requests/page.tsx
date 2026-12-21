import type { Metadata } from "next";
import { Banner } from "@astryxdesign/core/Banner";
import { Card } from "@astryxdesign/core/Card";
import { Link } from "@astryxdesign/core/Link";
import { VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { LinkTabs } from "@/components/link-tabs";
import { PageHeader } from "@/components/page-header";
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
    <VStack gap={5} className="max-w-5xl">
      <PageHeader
        title="Buyer requests"
        description={<>Lists that approved buyers send from the catalogue. Nothing is reserved automatically: put a piece on hold from <Link href="/dashboard/out">Out with customers</Link> or make a memo as usual, then mark the request done and add a short reply the buyer will see.</>}
      />

      <LinkTabs label="Filter by status" value={status} tabs={TABS.map((t) => ({ ...t, href: t.value === "new" ? "/dashboard/requests" : `/dashboard/requests?status=${t.value}` }))} />

      {error ? (
        <Banner status="error" collapsible={false} title={missing ? "This page needs its database update first (supabase/migrations/20261218000029_buyer_portal.sql)." : "Could not load the requests. Please refresh the page."} />
      ) : rows.length === 0 ? (
        <Card padding={6}><Text color="secondary" justify="center" display="block">{status === "new" ? "No new requests." : "Nothing here."}</Text></Card>
      ) : (
        <VStack gap={3} as="ul" aria-label="Requests">
          {rows.map((r) => <BuyerRequestRow key={r.id} row={r} canManage={can(session.role, "requests.manage")} canDelete={can(session.role, "requests.delete")} />)}
        </VStack>
      )}
    </VStack>
  );
}
