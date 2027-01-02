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
  // The database opens photos only for the link named in this header (share_photo_ok).
  const headers: Record<string, string> = TOKEN_RE.test(token) ? { "x-share-token": token } : {};
  const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false }, global: { headers } });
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
      <header className="border-b border-noir/10 px-5 py-2 print:hidden">
        <Image src="/vinere-logo-white.png" alt="Vinere Jewellery" width={212} height={92} priority className="mx-auto h-10 w-auto brightness-0" />
      </header>
      <main className="mx-auto max-w-screen-2xl space-y-5 px-5 py-5 sm:px-6">
        <InventoryBrowser items={items} title="The catalogue" note="Please confirm availability with us before ordering." />
      </main>
    </div>
  );
}
