import type { Metadata } from "next";
import Image from "next/image";
import { createClient } from "@supabase/supabase-js";
import { supabaseEnv } from "@/lib/env";
import { TOKEN_RE } from "@/lib/share";
import { InventoryBrowser } from "@/components/inventory-browser";
import { buildCatalogueItems, loadGallery, type CataloguePayload } from "@/lib/catalogue-load";
import { LUX } from "@/lib/lux-theme";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Catalogue" };

export default async function CataloguePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  // A plain client with no login cookies: this page only ever acts as an anonymous visitor.
  const { url, key } = supabaseEnv();
  const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const cat = TOKEN_RE.test(token) ? ((await sb.rpc("public_catalogue", { p_token: token })).data as CataloguePayload) : null;

  if (!cat) {
    return (
      <main className={`${LUX} grid min-h-dvh place-items-center bg-white px-6 text-center`}>
        <div className="max-w-sm space-y-2">
          <p className="font-display text-3xl font-light text-forest">This catalogue is no longer available</p>
          <p className="text-ink-soft">The link has expired or was switched off. Please ask us for a new one.</p>
        </div>
      </main>
    );
  }

  const items = await buildCatalogueItems(sb, cat.items, await loadGallery(sb, token), 21600);

  return (
    <div className={`${LUX} min-h-dvh bg-white text-noir`}>
      <header className="border-b border-noir/10 px-5 py-3 print:hidden">
        <Image src="/vinere-logo-white.png" alt="Vinere Jewellery" width={212} height={92} priority className="mx-auto h-10 w-auto brightness-0 sm:h-12" />
      </header>
      <main className="mx-auto max-w-7xl space-y-6 px-5 py-10 sm:px-6 sm:py-14">
        <div className="pb-4 print:hidden">
          <h1 className="font-display text-5xl font-light leading-tight text-forest sm:text-6xl">The catalogue</h1>
          <p className="mt-4 max-w-xl font-light text-ink-soft sm:text-lg">{items.filter((i) => i.count > 0).length} designs in stock. All diamonds are lab-grown. Stock changes daily, so please confirm availability with us before ordering.</p>
        </div>
        <InventoryBrowser items={items} />
      </main>
    </div>
  );
}
