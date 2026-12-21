import type { Metadata } from "next";
import { Banner } from "@astryxdesign/core/Banner";
import { VStack } from "@astryxdesign/core/Stack";
import { BackLink } from "@/components/back-link";
import { PageHeader } from "@/components/page-header";
import { requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fetchAllRows } from "@/lib/fetch-all";
import { PriceEditor, type PriceRow } from "@/components/price-editor";

export const metadata: Metadata = { title: "Style prices" };
const s = (v: unknown) => (v === null || v === undefined ? "" : String(v));

export default async function StylePricesPage() {
  await requirePermission("styles.edit");
  const supabase = await createClient();
  const [styles, prices] = await Promise.all([
    fetchAllRows(supabase, "style_overview", "style_key", true),
    fetchAllRows(supabase, "style_prices", "style_id", true),
  ]);
  const priceOf = new Map(prices.rows.map((p) => [String(p.style_id), String(p.list_price)]));

  const paths = [...new Set(styles.rows.map((r) => r.thumb_path).filter((p): p is string => typeof p === "string" && !!p))];
  const urls: Record<string, string> = {};
  for (let i = 0; i < paths.length; i += 200) {
    const { data: signed } = await supabase.storage.from("style-photos").createSignedUrls(paths.slice(i, i + 200), 3600);
    (signed ?? []).forEach((x) => { if (x.path && x.signedUrl) urls[x.path] = x.signedUrl; });
  }
  const rows: PriceRow[] = styles.rows.map((r) => ({
    id: String(r.id), style_no: s(r.style_no), type: s(r.jewelry_type), shape: s(r.diamond_shape),
    thumb: r.thumb_path ? urls[String(r.thumb_path)] ?? null : null, orders: Number(r.orders_count ?? 0), price: priceOf.get(String(r.id)) ?? "",
  }));

  return (
    <VStack gap={5} className="max-w-4xl">
      <BackLink href="/dashboard/styles" label="All styles" />
      <PageHeader title="Style prices" description="One list price per piece, in US dollars. Buyers see it only on share links that have prices switched on. Leave a price empty to remove it." />
      {(styles.failed || prices.failed) && <Banner status="error" collapsible={false} title="Could not load everything. Please refresh the page." />}
      <PriceEditor rows={rows} />
    </VStack>
  );
}
