import { z } from "zod";

export type InvoiceSettings = { sellerName: string; address: string; email: string; taxRate: number; termsDays: number; notes: string; terms: string };

/** Used only until the database update has been run. */
export const DEFAULT_INVOICE_SETTINGS: InvoiceSettings = {
  sellerName: "VINÈRE Jewellery", address: "", email: "", taxRate: 0, termsDays: 14, notes: "Thank you for your business!", terms: "",
};

export const invoiceSettingsSchema = z.object({
  seller_name: z.string().trim().min(1, "Enter the business name.").max(120, "The business name is too long."),
  address: z.string().trim().max(300, "The address is too long (300 characters at most)."),
  email: z.string().trim().max(120, "The email is too long.").refine((v) => v === "" || /^\S+@\S+\.\S+$/.test(v), "Enter a valid email or leave it empty."),
  tax_rate: z.string().trim().refine((v) => v === "" || (/^\d{1,3}(\.\d{1,2})?$/.test(v) && Number(v) <= 100), "Tax: a number from 0 to 100."),
  terms_days: z.string().trim().refine((v) => v === "" || (/^\d{1,3}$/.test(v) && Number(v) <= 365), "Days: a whole number from 0 to 365."),
  notes: z.string().trim().max(500, "Notes are too long (500 characters at most)."),
  terms: z.string().trim().max(500, "Terms are too long (500 characters at most)."),
});
export type InvoiceSettingsValues = z.infer<typeof invoiceSettingsSchema>;

const round2 = (n: number) => Math.round(n * 100) / 100;

export function invoiceTotals(amounts: number[], taxRate: number, paid: number) {
  const subtotal = round2(amounts.reduce((a, b) => a + b, 0));
  const tax = round2((subtotal * taxRate) / 100);
  const total = round2(subtotal + tax);
  return { subtotal, tax, total, paid: round2(paid), balance: round2(total - paid) };
}

/** Adds days to an ISO date (YYYY-MM-DD) without time-zone shifts. */
export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** True for a real calendar date written as YYYY-MM-DD. */
export function isIsoDate(v: string | undefined): v is string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v ?? "");
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
}

/** A tax percentage from 0 to 100 with up to 2 decimals, or null when empty or invalid. */
export function parseTax(v: string | undefined): number | null {
  const s = (v ?? "").trim();
  return /^\d{1,3}(\.\d{1,2})?$/.test(s) && Number(s) <= 100 ? Number(s) : null;
}
