import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth";
import { logout } from "@/app/actions/auth";
import { createClient } from "@/lib/supabase/server";
import { InventoryBrowser, type CatalogueItem } from "@/components/inventory-browser";
import { LUX } from "@/lib/lux-theme";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Catalogue" };

type Range = [number | null, number | null];
type Raw = { title: string; kind: "Order" | "Trading"; type: string | null; shapes: string[]; ct_min: number | null; ct_max: number | null; in_stock: number; price: number | null; photo: string | null; added?: string | null; specs?: { gross: Range; net: Range; dia: Range; colour: Range } };
type Payload = { label: string; show_prices: boolean; items: Raw[] } | null;

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${LUX} min-h-dvh bg-pearl`}>
      <header className="lux-bar flex items-center justify-between px-5 py-4 print:hidden">
        <Image src="/vinere-logo-white.png" alt="Vinere Jewellery" width={212} height={92} priority className="h-12 w-auto sm:h-14" />
        <form action={logout}><button type="submit" className="min-h-11 rounded-full px-4 text-[0.72rem] font-medium uppercase tracking-[0.2em] text-rose-soft hover:bg-white/10 hover:text-white">Sign out</button></form>
      </header>
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}

/** Where an approved buyer lands after signing in. Staff go to the dashboard instead. */
export default async function PortalPage() {
  const session = await requireSession();
  if (session.role) redirect("/dashboard");
  const supabase = await createClient();
  const cat = ((await supabase.rpc("buyer_catalogue")).data ?? null) as Payload;

  if (!cat) {
    return (
      <Shell>
        <div className="mx-auto max-w-md space-y-2 py-16 text-center">
          <h1 className="font-display text-4xl font-light text-forest">Waiting for approval</h1>
          <p className="text-ink-soft">Your account ({session.email}) has been created. We review every request, and you will see our catalogue here as soon as you are approved. Please check back later.</p>
        </div>
      </Shell>
    );
  }

  const paths = [...new Set(cat.items.map((i) => i.photo).filter((p): p is string => !!p))];
  const urls: Record<string, string> = {};
  for (let i = 0; i < paths.length; i += 200) {
    const { data: signed } = await supabase.storage.from("style-photos").createSignedUrls(paths.slice(i, i + 200), 3600);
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
    <Shell>
      <div className="text-center sm:text-left print:hidden">
        <p className="text-[0.7rem] font-medium uppercase tracking-[0.32em] text-rose-deep">Buyer catalogue</p>
        <h1 className="mt-2 font-display text-4xl font-light text-forest sm:text-5xl">Available <em className="rose-text-dark">now</em></h1>
        <p className="mt-2 font-light text-ink-soft">{items.length} designs in stock. Stock changes daily, so please confirm availability with us before ordering.</p>
      </div>
      <InventoryBrowser items={items} />
    </Shell>
  );
}
