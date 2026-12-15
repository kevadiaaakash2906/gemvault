import type { Metadata } from "next";
import Link from "next/link";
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
    <div className="max-w-4xl space-y-5">
      <div>
        <Link href="/dashboard/styles" className="text-sm text-gold-deep underline underline-offset-4">← Styles</Link>
        <h1 className="mt-1 font-display text-3xl text-forest">Style prices</h1>
        <p className="text-ink-soft">One list price per piece, in US dollars. Buyers see it only on share links that have prices switched on. Leave a price empty to remove it.</p>
      </div>
      {(styles.failed || prices.failed) && <p role="alert" className="rounded-md border border-danger/40 bg-red-50 p-3 text-danger">Could not load everything. Please refresh the page.</p>}
      <PriceEditor rows={rows} />
    </div>
  );
}
