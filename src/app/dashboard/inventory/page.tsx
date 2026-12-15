import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { fetchAllRows } from "@/lib/fetch-all";
import { buildInventory, totalPieces, type StockOrder, type StockTrade } from "@/lib/inventory";
import { InventoryBrowser, type CatalogueItem } from "@/components/inventory-browser";

export const metadata: Metadata = { title: "Inventory" };
type Client = Awaited<ReturnType<typeof createClient>>;

/** Reads every unsold row of a table, 1000 at a time. Only the listed columns are ever requested (never costs). */
async function unsold<T>(supabase: Client, table: string, columns: string): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; from < 20000; from += 1000) {
    const { data, error } = await supabase.from(table).select(columns).is("sale_price", null).order("id").range(from, from + 999);
    if (error) break;
    out.push(...((data ?? []) as unknown as T[]));
    if ((data ?? []).length < 1000) break;
  }
  return out;
}

export default async function InventoryPage() {
  const session = await requirePermission("orders.view");
  if (session.role === "pv_staff") redirect("/dashboard");
  const supabase = await createClient();

  const [orders, trades, heldRes, styles] = await Promise.all([
    unsold<StockOrder>(supabase, "orders", "id,style_no,jewelry_type,diamond_shape,in_ct"),
    can(session.role, "trades.view") ? unsold<StockTrade>(supabase, "trades", "id,item") : Promise.resolve([] as StockTrade[]),
    supabase.from("held_pieces").select("piece_id").limit(5000),
    fetchAllRows(supabase, "styles", "style_key", true),
  ]);
  const held = new Set((heldRes.data ?? []).map((h) => String(h.piece_id)));
  const items = buildInventory(orders, trades, held);

  // One photo per style, signed for an hour.
  const photoOf = new Map(styles.rows.map((s) => [String(s.style_key), (s.photo_path ?? s.thumb_path) as string | null]));
  const paths = [...new Set(items.map((i) => (i.styleKey ? photoOf.get(i.styleKey) : null)).filter((p): p is string => !!p))];
  const urls: Record<string, string> = {};
  for (let i = 0; i < paths.length; i += 200) {
    const { data: signed } = await supabase.storage.from("style-photos").createSignedUrls(paths.slice(i, i + 200), 3600);
    (signed ?? []).forEach((x) => { if (x.path && x.signedUrl) urls[x.path] = x.signedUrl; });
  }
  const catalogue: CatalogueItem[] = items.map((i) => {
    const p = i.styleKey ? photoOf.get(i.styleKey) : null;
    return { ...i, imageUrl: p ? urls[p] ?? null : null };
  });

  return (
    <div className="space-y-6">
      <div className="print:hidden">
        <h1 className="font-display text-3xl text-forest">Inventory</h1>
        <p className="text-ink-soft">{catalogue.length} designs · {totalPieces(items)} pieces in stock. Pieces out with a customer are not counted. Show this page to buyers or print it as a PDF.</p>
      </div>
      <InventoryBrowser items={catalogue} />
    </div>
  );
}
