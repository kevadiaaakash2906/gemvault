import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fetchAllRows } from "@/lib/fetch-all";
import { num, parsePage, usd } from "@/lib/ledger";
import { KpiStrip } from "@/components/kpi";
import { Notice } from "@/components/ui";
import { Banner } from "@astryxdesign/core/Banner";
import { VStack } from "@astryxdesign/core/Stack";
import { PageHeader } from "@/components/page-header";
import { ReturnsBrowser, type ReturnRow } from "@/components/returns-browser";

export const metadata: Metadata = { title: "Returns" };

export default async function ReturnsPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string; done?: string }> }) {
  await requirePermission("returns.view");
  const sp = await searchParams;
  const done = /^[0-9a-f-]{36}$/i.test(sp.done ?? "") ? sp.done : undefined;
  const supabase = await createClient();

  const [list, { data: totals }, { data: just }] = await Promise.all([
    fetchAllRows(supabase, "returns", "created_at"),
    Promise.resolve(supabase.from("returns_summary").select("*").maybeSingle()),
    done ? Promise.resolve(supabase.from("returns").select("label,buyer,refund").eq("id", done).maybeSingle()) : Promise.resolve({ data: null }),
  ]);
  const cards = [
    { label: "Pieces returned", value: String(num(totals?.returns)), sub: "all time" },
    { label: "Sales reversed", value: usd.format(num(totals?.sales_reversed)), sub: "taken out of sales and profit" },
    { label: "Refunds given", value: usd.format(num(totals?.refunds)), sub: "money handed back to buyers", tone: num(totals?.refunds) > 0 ? ("warn" as const) : undefined },
  ];

  return (
    <VStack gap={5}>
      <PageHeader title="Returns" description="Pieces that came back after being sold. To record a return, open the piece and choose Return this piece." />
      {just && (
        <Notice tone="success">
          Return recorded: {just.label} from {just.buyer}. {num(just.refund) > 0 ? `Hand back ${usd.format(num(just.refund))} to the buyer.` : "No refund is due."}
        </Notice>
      )}
      <KpiStrip cards={cards} label="Returns summary" />
      {list.failed && <Banner status="error" collapsible={false} title="Could not load all returns. Please refresh the page." />}
      <ReturnsBrowser rows={list.rows as unknown as ReturnRow[]} initial={{ q: (sp.q ?? "").slice(0, 80), page: parsePage(sp.page) }} />
    </VStack>
  );
}
