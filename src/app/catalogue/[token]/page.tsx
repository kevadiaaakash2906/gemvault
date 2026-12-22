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
      <main className={`${LUX} grid min-h-dvh place-items-center bg-pearl px-6 text-center`}>
        <div className="max-w-sm space-y-2">
          <p className="font-display text-3xl font-light text-forest">This catalogue is no longer available</p>
          <p className="text-ink-soft">The link has expired or was switched off. Please ask us for a new one.</p>
        </div>
      </main>
    );
  }

  const items = await buildCatalogueItems(sb, cat.items, await loadGallery(sb, token), 21600);

  return (
    <div className={`${LUX} min-h-dvh bg-pearl`}>
      <header className="lux-bar px-5 py-4 print:hidden">
        <Image src="/vinere-logo-white.png" alt="Vinere Jewellery" width={212} height={92} priority className="mx-auto h-12 w-auto sm:mx-0 sm:h-14" />
      </header>
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <div className="text-center sm:text-left print:hidden">
          <p className="text-[0.7rem] font-medium uppercase tracking-[0.32em] text-rose-deep">Catalogue</p>
          <h1 className="mt-2 font-display text-4xl font-light text-forest sm:text-5xl">Available <em className="rose-text-dark">now</em></h1>
          <p className="mt-2 font-light text-ink-soft">{items.filter((i) => i.count > 0).length} designs in stock. All diamonds are lab-grown. Stock changes daily, so please confirm availability with us before ordering.</p>
        </div>
        <InventoryBrowser items={items} />
      </main>
    </div>
  );
}
