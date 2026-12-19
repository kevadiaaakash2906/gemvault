import type { Metadata } from "next";
import Link from "next/link";
import { requirePermission } from "@/lib/auth";
import { getInvoiceSettings } from "@/lib/invoice-settings";
import { InvoiceSettingsForm } from "./invoice-form";

export const metadata: Metadata = { title: "Invoice settings" };

export default async function InvoiceSettingsPage() {
  await requirePermission("settings.edit");
  const s = await getInvoiceSettings();
  return (
    <div className="max-w-xl space-y-6">
      <div>
        <Link href="/dashboard/settings" className="text-sm text-gold-deep underline underline-offset-4">← Rates</Link>
        <h1 className="mt-1 font-display text-3xl text-forest">Invoice settings</h1>
        <p className="mt-1 max-w-prose text-ink-soft">These appear on every invoice. You can still change the date, due date, tax and notes on a single invoice before printing it.</p>
      </div>
      <InvoiceSettingsForm initial={{ seller_name: s.sellerName, address: s.address, email: s.email, tax_rate: String(s.taxRate), terms_days: String(s.termsDays), notes: s.notes, terms: s.terms }} />
    </div>
  );
}
