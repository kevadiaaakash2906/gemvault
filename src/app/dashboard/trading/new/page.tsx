import type { Metadata } from "next";
import { VStack } from "@astryxdesign/core/Stack";
import { BackLink } from "@/components/back-link";
import { PageHeader } from "@/components/page-header";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { TradeForm, emptyTrade } from "../trade-form";

export const metadata: Metadata = { title: "Add trading item" };

export default async function NewTradePage() {
  const session = await requirePermission("trades.edit");
  const owner = can(session.role, "costs.view");
  const supabase = await createClient();
  const { data: buyers } = await supabase.from("buyers").select("name").order("name").limit(500);
  return (
    <VStack gap={5} className="max-w-3xl">
      <BackLink href="/dashboard/trading" label="All trading items" />
      <PageHeader title="Add trading item" />
      <TradeForm initial={emptyTrade(owner)} isOwner={owner} buyers={(buyers ?? []).map((b) => b.name)} />
    </VStack>
  );
}
