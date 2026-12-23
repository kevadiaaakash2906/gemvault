import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { fetchAllRows } from "@/lib/fetch-all";
import { buildInventory, totalPieces, withMadeToOrder, type MadeToOrder, type StockOrder, type StockTrade } from "@/lib/inventory";
import { loadGallery, withGallery } from "@/lib/catalogue-load";
import { InventoryBrowser, type CatalogueItem } from "@/components/inventory-browser";
import { SharePanel, type ShareLink } from "@/components/share-panel";
import { VStack } from "@astryxdesign/core/Stack";
import { Heading, Text } from "@astryxdesign/core/Text";
import { LUX } from "@/lib/lux-theme";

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
  const canShare = can(session.role, "share.manage");
  const supabase = await createClient();

  const [orders, trades, heldRes, styles, priceRes, linkRes, mtoRes] = await Promise.all([
    unsold<StockOrder>(supabase, "orders", "id,style_no,jewelry_type,diamond_shape,in_ct,gross_wt,net_wt,dia_qty,colour_stone,created_at"),
    can(session.role, "trades.view") ? unsold<StockTrade>(supabase, "trades", "id,item,created_at") : Promise.resolve([] as StockTrade[]),
    supabase.from("held_pieces").select("piece_id").limit(5000),
    fetchAllRows(supabase, "styles", "style_key", true),
    Promise.resolve(supabase.from("style_prices").select("style_id,list_price").limit(5000)),   // empty if the database update has not been run
    canShare
      ? Promise.resolve(supabase.from("share_links").select("id,token,label,show_prices,expires_at,revoked_at,created_at").order("created_at", { ascending: false }).limit(50))
      : Promise.resolve({ data: null }),
    Promise.resolve(supabase.from("made_to_order").select("ct_min,ct_max,metal,styles(style_no,style_key,jewelry_type,diamond_shape,photo_path)").limit(5000)),   // empty if the database update has not been run
  ]);
  const held = new Set((heldRes.data ?? []).map((h) => String(h.piece_id)));
  const items = withMadeToOrder(buildInventory(orders, trades, held), (mtoRes.data ?? []) as unknown as MadeToOrder[]);
  const inStock = items.filter((i) => i.count > 0).length;

  const priceById = new Map((priceRes.data ?? []).map((p) => [String(p.style_id), Number(p.list_price)]));
  const photoOf = new Map(styles.rows.map((s) => [String(s.style_key), (s.photo_path ?? s.thumb_path) as string | null]));
  const priceOf = new Map(styles.rows.map((s) => [String(s.style_key), priceById.get(String(s.id)) ?? null]));

  // One photo per style, signed for an hour.
  const paths = [...new Set(items.map((i) => (i.styleKey ? photoOf.get(i.styleKey) : null)).filter((p): p is string => !!p))];
  const urls: Record<string, string> = {};
  for (let i = 0; i < paths.length; i += 200) {
    const { data: signed } = await supabase.storage.from("style-photos").createSignedUrls(paths.slice(i, i + 200), 3600);
    (signed ?? []).forEach((x) => { if (x.path && x.signedUrl) urls[x.path] = x.signedUrl; });
  }
  const numberOf = new Map(styles.rows.map((s) => [String(s.style_key), s.buyer_no as string | null | undefined]));
  const withPhotos: CatalogueItem[] = await withGallery(supabase, items.map((i) => {
    const p = i.styleKey ? photoOf.get(i.styleKey) : null;
    return { ...i, imageUrl: p ? urls[p] ?? null : null, price: i.styleKey ? priceOf.get(i.styleKey) ?? null : null };
  }), await loadGallery(supabase), 3600);
  // Buyers know a supplier's design by our number, so staff see that first and can find it by either.
  const catalogue = withPhotos.map((i) => { const no = i.styleKey && numberOf.get(i.styleKey); return no ? { ...i, title: no, styleNo: i.title } : i; });

  return (
    <VStack gap={5}>
      <VStack gap={1} className="print:hidden">
        <Heading level={1} type="display-2">Inventory</Heading>
        <Text color="secondary">{inStock} designs · {totalPieces(items)} pieces in stock{items.length > inStock && `, and ${items.length - inStock} designs made to order`}. Pieces out with a customer are not counted. Set each style&apos;s price on the Styles page.</Text>
      </VStack>
      {canShare && <SharePanel links={(linkRes.data ?? []) as ShareLink[]} site={process.env.NEXT_PUBLIC_SITE_URL ?? ""} />}
      {/* The design grid is shared with the buyer catalogue and share links, so it keeps the website's own look. */}
      <VStack gap={5} className={LUX}><InventoryBrowser items={catalogue} canSetShape={can(session.role, "styles.edit")} /></VStack>
    </VStack>
  );
}
