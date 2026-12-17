import type { Metadata } from "next";
import Image from "next/image";
import { createClient } from "@supabase/supabase-js";
import { supabaseEnv } from "@/lib/env";
import { TOKEN_RE } from "@/lib/share";
import { InventoryBrowser, type CatalogueItem } from "@/components/inventory-browser";
import { LUX } from "@/lib/lux-theme";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Catalogue" };

type Range = [number | null, number | null];
type Raw = { title: string; kind: "Order" | "Trading"; type: string | null; shapes: string[]; ct_min: number | null; ct_max: number | null; in_stock: number; price: number | null; photo: string | null; added?: string | null; specs?: { gross: Range; net: Range; dia: Range; colour: Range } };
type Payload = { label: string; show_prices: boolean; items: Raw[] } | null;

export default async function CataloguePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  // A plain client with no login cookies: this page only ever acts as an anonymous visitor.
  const { url, key } = supabaseEnv();
  const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const cat = TOKEN_RE.test(token) ? ((await sb.rpc("public_catalogue", { p_token: token })).data as Payload) : null;

  if (!cat) {
    return (
      <main className={`${LUX} grid min-h-dvh place-items-center bg-pearl px-6 text-center`}>
        <div className="max-w-sm space-y-2">
          <p className="font-display text-3xl font-light text-forest">This catalogue is no longer available</p>
          <p className="text-ink-soft">The link has expired or was switched off. Please ask us for a new one.</p>
        </div>
      </main>
    );
  }

  const paths = [...new Set(cat.items.map((i) => i.photo).filter((p): p is string => !!p))];
  const urls: Record<string, string> = {};
  for (let i = 0; i < paths.length; i += 200) {
    const { data: signed } = await sb.storage.from("style-photos").createSignedUrls(paths.slice(i, i + 200), 21600);
    (signed ?? []).forEach((x) => { if (x.path && x.signedUrl) urls[x.path] = x.signedUrl; });
  }
  const items: CatalogueItem[] = cat.items
    .map((i) => ({
      key: `${i.kind}:${i.title.toUpperCase()}`, kind: i.kind, title: i.title, type: i.type, shapes: i.shapes ?? [],
      ctMin: i.ct_min, ctMax: i.ct_max, count: i.in_stock, styleKey: null, added: i.added ?? null,
      specs: i.specs ?? { gross: [null, null], net: [null, null], dia: [null, null], colour: [null, null] },
      imageUrl: i.photo ? urls[i.photo] ?? null : null, price: i.price,
    }))
    .sort((a, b) => a.title.localeCompare(b.title, undefined, { numeric: true, sensitivity: "base" }));

  return (
    <div className={`${LUX} min-h-dvh bg-pearl`}>
      <header className="lux-bar px-5 py-4 print:hidden">
        <Image src="/vinere-logo-white.png" alt="Vinere Jewellery" width={212} height={92} priority className="mx-auto h-12 w-auto sm:mx-0 sm:h-14" />
      </header>
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <div className="text-center sm:text-left print:hidden">
          <p className="text-[0.7rem] font-medium uppercase tracking-[0.32em] text-rose-deep">Catalogue</p>
          <h1 className="mt-2 font-display text-4xl font-light text-forest sm:text-5xl">Available <em className="rose-text-dark">now</em></h1>
          <p className="mt-2 font-light text-ink-soft">{items.length} designs in stock. Stock changes daily, so please confirm availability with us before ordering.</p>
        </div>
        <InventoryBrowser items={items} />
      </main>
    </div>
  );
}
