import type { Metadata } from "next";
import { VStack } from "@astryxdesign/core/Stack";
import { BackLink } from "@/components/back-link";
import { PageHeader } from "@/components/page-header";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { getRates } from "@/lib/rates";
import { OrderForm, emptyOrder } from "../order-form";

export const metadata: Metadata = { title: "Add order" };

export default async function NewOrderPage() {
  const session = await requirePermission("orders.edit");
  const owner = can(session.role, "costs.view");
  const supabase = await createClient();
  const [rates, { data: buyers }, { data: last }] = await Promise.all([
    owner ? getRates() : Promise.resolve(null),
    supabase.from("buyers").select("name").order("name").limit(500),
    supabase.from("orders").select("sr_no").order("sr_no", { ascending: false }).limit(1),   // the last Sr. No., to suggest the next one
  ]);
  const suggested = String(Number(last?.[0]?.sr_no ?? 0) + 1);
  return (
    <VStack gap={5} className="max-w-4xl">
      <BackLink href="/dashboard/orders" label="All orders" />
      <PageHeader title="Add order" />
      <OrderForm initial={emptyOrder(rates, suggested)} isOwner={owner} usdRate={rates?.usdRate ?? null}
        buyers={(buyers ?? []).map((b) => b.name)} />
    </VStack>
  );
}
