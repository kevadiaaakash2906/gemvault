import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { emptyAdornet } from "@/lib/adornet";
import { AdornetForm } from "../adornet-form";

export const metadata: Metadata = { title: "Add ADORNET piece" };

export default async function NewAdornetPage() {
  await requirePermission("orders.edit");
  const supabase = await createClient();
  const [{ data: buyers }, { data: types }] = await Promise.all([
    supabase.from("buyers").select("name").order("name").limit(500),
    supabase.from("orders").select("jewelry_type").not("jewelry_type", "is", null).limit(2000),
  ]);
  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl text-forest">Add ADORNET piece</h1>
      <AdornetForm initial={emptyAdornet()} buyers={(buyers ?? []).map((b) => b.name)}
        types={[...new Set((types ?? []).map((t) => t.jewelry_type as string))].sort()} />
    </div>
  );
}
