import type { Metadata } from "next";
import { VStack } from "@astryxdesign/core/Stack";
import { BackLink } from "@/components/back-link";
import { PageHeader } from "@/components/page-header";
import { requirePermission } from "@/lib/auth";
import { getInvoiceSettings } from "@/lib/invoice-settings";
import { InvoiceSettingsForm } from "./invoice-form";

export const metadata: Metadata = { title: "Invoice settings" };

export default async function InvoiceSettingsPage() {
  await requirePermission("settings.edit");
  const s = await getInvoiceSettings();
  return (
    <VStack gap={5} className="max-w-xl">
      <BackLink href="/dashboard/settings" label="Rates" />
      <PageHeader title="Invoice settings" description="These appear on every invoice. You can still change the date, due date, tax and notes on a single invoice before printing it." />
      <InvoiceSettingsForm initial={{ seller_name: s.sellerName, address: s.address, email: s.email, tax_rate: String(s.taxRate), terms_days: String(s.termsDays), notes: s.notes, terms: s.terms }} />
    </VStack>
  );
}
