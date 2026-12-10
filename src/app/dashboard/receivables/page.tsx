import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fetchAllRows } from "@/lib/fetch-all";
import { num, parsePage, pickSort, usd } from "@/lib/ledger";
import { daysWaiting, waitingLabel } from "@/lib/reports";
import { ReceivablesBrowser, type ReceivableRow } from "@/components/receivables-browser";

export const metadata: Metadata = { title: "Who owes me" };
const SORTS = ["balance", "oldest", "buyer"] as const;

export default async function ReceivablesPage({ searchParams }: { searchParams: Promise<{ q?: string; show?: string; sort?: string; page?: string }> }) {
  await requirePermission("receivables.view");
  const sp = await searchParams;
  const supabase = await createClient();
  const [list, { data: totals }] = await Promise.all([
    fetchAllRows(supabase, "buyer_receivables", "buyer", true),
    Promise.resolve(supabase.from("receivables_summary").select("*").maybeSingle()),
  ]);
  const longest = daysWaiting(totals?.oldest_unpaid_on);
  const cards = [
    { label: "Billed to buyers", value: usd.format(num(totals?.total_billed)) },
    { label: "Collected", value: usd.format(num(totals?.total_paid)) },
    { label: "Still owed to you", value: usd.format(num(totals?.balance_due)) },
    { label: "Buyers who owe you", value: String(num(totals?.buyers_owing)) },
    { label: "Longest wait", value: waitingLabel(longest) },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-3xl text-forest">Who owes me</h1>
        <p className="text-ink-soft">Each buyer&apos;s total billed, total paid and balance due, and how long their oldest unpaid bill has been waiting.</p>
      </div>
      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((c) => (
          <div key={c.label} className="rounded-md border border-gold-soft bg-white p-4"><dt className="text-sm text-ink-soft">{c.label}</dt><dd className="font-display text-2xl text-forest">{c.value}</dd></div>
        ))}
      </dl>
      {list.failed && <p role="alert" className="rounded-md border border-danger/40 bg-red-50 p-3 text-danger">Could not load buyers. Please refresh the page.</p>}
      <ReceivablesBrowser rows={list.rows as unknown as ReceivableRow[]}
        initial={{ q: (sp.q ?? "").slice(0, 80), show: sp.show === "all" ? "all" : "owing", sort: pickSort(sp.sort, SORTS, "balance"), page: parsePage(sp.page) }} />
    </div>
  );
}
