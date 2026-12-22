import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { CatalogueItem, MediaItem } from "@/components/inventory-browser";
import type { Range } from "@/lib/inventory";

/** One design as buyer_catalogue() and public_catalogue() return it. */
export type RawCatalogueItem = {
  title: string; kind: "Order" | "Trading"; type: string | null; shapes: string[]; ct_min: number | null; ct_max: number | null;
  in_stock: number; price: number | null; photo: string | null; added?: string | null;
  made_to_order?: boolean; metal?: string | null;
  specs?: { gross: Range; net: Range; dia: Range; colour: Range };
};
export type CataloguePayload = { label: string; show_prices: boolean; items: RawCatalogueItem[] } | null;
/** style_gallery(): extra photos and videos per style key. */
export type Gallery = Record<string, { kind: "photo" | "video"; path: string; thumb: string | null }[]>;

async function sign(sb: SupabaseClient, bucket: string, paths: string[], seconds: number): Promise<Record<string, string>> {
  const urls: Record<string, string> = {};
  const unique = [...new Set(paths)];
  for (let i = 0; i < unique.length; i += 200) {
    const { data } = await sb.storage.from(bucket).createSignedUrls(unique.slice(i, i + 200), seconds);
    (data ?? []).forEach((x) => { if (x.path && x.signedUrl) urls[x.path] = x.signedUrl; });
  }
  return urls;
}

/** Extra photos and videos for the catalogue; an empty gallery when the database update is not in yet. */
export async function loadGallery(sb: SupabaseClient, token?: string): Promise<Gallery> {
  const { data, error } = await sb.rpc("style_gallery", token ? { p_token: token } : {});
  return error || !data ? {} : (data as Gallery);
}

/** Turns the catalogue payload into cards, with signed links for every photo and video. */
export async function buildCatalogueItems(sb: SupabaseClient, raw: RawCatalogueItem[], gallery: Gallery, seconds: number): Promise<CatalogueItem[]> {
  const galleryOf = (i: RawCatalogueItem) => (i.kind === "Order" ? gallery[i.title.toUpperCase()] ?? [] : []);
  const photoPaths: string[] = [];
  const videoPaths: string[] = [];
  for (const i of raw) {
    if (i.photo) photoPaths.push(i.photo);
    for (const m of galleryOf(i)) {
      if (m.kind === "video") videoPaths.push(m.path); else photoPaths.push(m.path);
      if (m.thumb) photoPaths.push(m.thumb);
    }
  }
  const [photos, videos] = await Promise.all([sign(sb, "style-photos", photoPaths, seconds), videoPaths.length ? sign(sb, "style-videos", videoPaths, seconds) : ({} as Record<string, string>)]);

  return raw
    .map((i) => {
      const imageUrl = i.photo ? photos[i.photo] ?? null : null;
      const media: MediaItem[] = [];
      if (imageUrl) media.push({ kind: "photo", url: imageUrl });
      for (const m of galleryOf(i)) {
        const url = m.kind === "video" ? videos[m.path] : photos[m.path];
        if (url) media.push({ kind: m.kind, url, thumb: m.thumb ? photos[m.thumb] ?? null : null });
      }
      return {
        key: `${i.kind}:${i.title.toUpperCase()}`, kind: i.kind, title: i.title, type: i.type, shapes: i.shapes ?? [],
        ctMin: i.ct_min, ctMax: i.ct_max, count: i.in_stock, styleKey: null, added: i.added ?? null, madeToOrder: !!i.made_to_order, metal: i.metal ?? null,
        specs: i.specs ?? { gross: [null, null], net: [null, null], dia: [null, null], colour: [null, null] },
        imageUrl: imageUrl ?? media.find((m) => m.kind === "photo")?.url ?? null, price: i.price, media,
      } satisfies CatalogueItem;
    })
    .sort((a, b) => a.title.localeCompare(b.title, undefined, { numeric: true, sensitivity: "base" }));
}

/** Adds the extra photos and videos to cards that are already built (the staff inventory), matched by style key. */
export async function withGallery(sb: SupabaseClient, items: CatalogueItem[], gallery: Gallery, seconds: number): Promise<CatalogueItem[]> {
  const of = (i: CatalogueItem) => (i.styleKey ? gallery[i.styleKey] ?? [] : []);
  const photoPaths = items.flatMap((i) => of(i).flatMap((m) => [m.kind === "photo" ? m.path : null, m.thumb]).filter((p): p is string => !!p));
  const videoPaths = items.flatMap((i) => of(i).filter((m) => m.kind === "video").map((m) => m.path));
  if (!photoPaths.length && !videoPaths.length) return items;
  const [photos, videos] = await Promise.all([sign(sb, "style-photos", photoPaths, seconds), sign(sb, "style-videos", videoPaths, seconds)]);
  return items.map((i) => {
    const extra = of(i).flatMap((m): MediaItem[] => {
      const url = m.kind === "video" ? videos[m.path] : photos[m.path];
      return url ? [{ kind: m.kind, url, thumb: m.thumb ? photos[m.thumb] ?? null : null }] : [];
    });
    if (!extra.length) return i;
    const media: MediaItem[] = i.imageUrl ? [{ kind: "photo", url: i.imageUrl }, ...extra] : extra;
    return { ...i, media, imageUrl: i.imageUrl ?? extra.find((m) => m.kind === "photo")?.url ?? null };
  });
}
