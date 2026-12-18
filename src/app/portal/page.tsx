import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { BuyerCatalogue } from "@/components/buyer-catalogue";
import { buildCatalogueItems, loadGallery, type CataloguePayload } from "@/lib/catalogue-load";
import { PortalHeading, PortalShell } from "./portal-shell";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Catalogue" };

/** Where an approved buyer lands after signing in. Staff go to the dashboard instead. */
export default async function PortalPage() {
  const session = await requireSession();
  if (session.role) redirect("/dashboard");
  const supabase = await createClient();
  const cat = ((await supabase.rpc("buyer_catalogue")).data ?? null) as CataloguePayload;

  if (!cat) {
    return (
      <PortalShell tabs={false}>
        <div className="mx-auto max-w-md space-y-2 py-16 text-center">
          <h1 className="font-display text-4xl font-light text-forest">Waiting for approval</h1>
          <p className="text-ink-soft">Your account ({session.email}) has been created. We review every request, and you will see our catalogue here as soon as you are approved. Please check back later.</p>
        </div>
      </PortalShell>
    );
  }

  const items = await buildCatalogueItems(supabase, cat.items, await loadGallery(supabase), 3600);
  return (
    <PortalShell active="/portal">
      <div className="print:hidden">
        <PortalHeading eyebrow="Buyer catalogue" title="Available" accent="now">
          <p>{items.filter((i) => i.count > 0).length} designs in stock. Tap <span aria-hidden>+</span><span className="sr-only">the plus button</span> to add designs to your list, then send it to ask about them or to request a hold or memo.</p>
        </PortalHeading>
      </div>
      <BuyerCatalogue items={items} from={session.fullName ? `${session.fullName} (${session.email})` : session.email} />
    </PortalShell>
  );
}
