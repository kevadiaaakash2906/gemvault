import type { Metadata } from "next";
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
  const [rates, { data: buyers }, { data: types }, { data: last }] = await Promise.all([
    owner ? getRates() : Promise.resolve(null),
    supabase.from("buyers").select("name").order("name").limit(500),
    supabase.from("orders").select("jewelry_type").not("jewelry_type", "is", null).limit(2000),
    supabase.from("orders").select("sr_no").eq("company", "pvinere").order("sr_no", { ascending: false }).limit(1),   // P-Vinere has its own numbers
  ]);
  const suggested = String(Number(last?.[0]?.sr_no ?? 0) + 1);
  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl text-forest">Add P-Vinere order</h1>
      <OrderForm company="pvinere" initial={emptyOrder(rates, suggested)} isOwner={owner} usdRate={rates?.usdRate ?? null}
        buyers={(buyers ?? []).map((b) => b.name)} types={[...new Set((types ?? []).map((t) => t.jewelry_type as string))].sort()} />
    </div>
  );
}
