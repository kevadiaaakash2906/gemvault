import "server-only";
import { createClient } from "@/lib/supabase/server";
import { DEFAULT_INVOICE_SETTINGS, type InvoiceSettings } from "@/lib/invoice";

/** The saved invoice details. Falls back to plain defaults if the database update has not been run yet. */
export async function getInvoiceSettings(): Promise<InvoiceSettings> {
  const supabase = await createClient();
  const { data } = await supabase.from("invoice_settings").select("seller_name,address,email,tax_rate,terms_days,notes,terms").maybeSingle();
  if (!data) return DEFAULT_INVOICE_SETTINGS;
  return {
    sellerName: data.seller_name, address: data.address ?? "", email: data.email ?? "", taxRate: Number(data.tax_rate),
    termsDays: Number(data.terms_days), notes: data.notes ?? "", terms: data.terms ?? "",
  };
}
