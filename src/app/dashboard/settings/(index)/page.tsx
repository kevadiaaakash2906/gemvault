import type { Metadata } from "next";
import { Card } from "@astryxdesign/core/Card";
import { Link } from "@astryxdesign/core/Link";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { PageHeader } from "@/components/page-header";
import { requirePermission } from "@/lib/auth";
import { getRates } from "@/lib/rates";
import { RatesForm } from "../rates-form";

export const metadata: Metadata = { title: "Rates" };

export default async function SettingsPage() {
  await requirePermission("settings.edit");
  const rates = await getRates();
  return (
    <VStack gap={5} className="max-w-xl">
      <PageHeader
        title="Rates"
        description="New orders use these to work out Gold Amount, Labor Amount and the dollar cost. Old orders keep the amounts they were saved with."
      />
      <HStack gap={5} wrap="wrap">
        <Link href="/dashboard/settings/invoice" type="label">Invoice settings</Link>
        <Link href="/dashboard/speed" type="label">Speed check</Link>
      </HStack>
      {rates && (
        <Card padding={6}>
          <RatesForm initial={{ gold_rate: String(rates.goldRate), usd_rate: String(rates.usdRate), default_multiplier: String(rates.defaultMultiplier), default_labor: String(rates.defaultLabor) }} />
        </Card>
      )}
    </VStack>
  );
}
