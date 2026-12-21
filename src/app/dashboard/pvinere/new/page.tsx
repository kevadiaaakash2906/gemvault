import type { Metadata } from "next";
import { VStack } from "@astryxdesign/core/Stack";
import { BackLink } from "@/components/back-link";
import { PageHeader } from "@/components/page-header";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { getRates } from "@/lib/rates";
import { OrderForm, emptyOrder } from "../../orders/order-form";

export const metadata: Metadata = { title: "Add P-Vinere order" };

export default async function NewPOrderPage() {
  const session = await requirePermission("pvinere.edit");
  const owner = can(session.role, "costs.view");
  const supabase = await createClient();
  const [rates, { data: buyers }, { data: last }] = await Promise.all([
    owner ? getRates() : Promise.resolve(null),
    supabase.from("buyers").select("name").order("name").limit(500),
    supabase.from("orders").select("sr_no").eq("company", "pvinere").order("sr_no", { ascending: false }).limit(1),   // P-Vinere has its own numbers
  ]);
  const suggested = String(Number(last?.[0]?.sr_no ?? 0) + 1);
  return (
    <VStack gap={5} className="max-w-4xl">
      <BackLink href="/dashboard/pvinere" label="All P-Vinere orders" />
      <PageHeader title="Add P-Vinere order" />
      <OrderForm company="pvinere" initial={emptyOrder(rates, suggested)} isOwner={owner} usdRate={rates?.usdRate ?? null}
        buyers={(buyers ?? []).map((b) => b.name)} />
    </VStack>
  );
}
