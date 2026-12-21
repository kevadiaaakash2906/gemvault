import type { Metadata } from "next";
import { VStack } from "@astryxdesign/core/Stack";
import { BackLink } from "@/components/back-link";
import { PageHeader } from "@/components/page-header";
import { requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { emptyAdornet } from "@/lib/adornet";
import { AdornetForm } from "../adornet-form";

export const metadata: Metadata = { title: "Add ADORNET piece" };

export default async function NewAdornetPage() {
  await requirePermission("orders.edit");
  const supabase = await createClient();
  const [{ data: buyers }] = await Promise.all([
    supabase.from("buyers").select("name").order("name").limit(500),
  ]);
  return (
    <VStack gap={5} className="max-w-4xl">
      <BackLink href="/dashboard/adornet" label="All ADORNET pieces" />
      <PageHeader title="Add ADORNET piece" />
      <AdornetForm initial={emptyAdornet()} buyers={(buyers ?? []).map((b) => b.name)} />
    </VStack>
  );
}
