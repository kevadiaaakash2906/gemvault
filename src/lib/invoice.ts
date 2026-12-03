/** Edit these to change what every invoice shows. */
export const INVOICE = {
  seller: { name: "VINÈRE Jewellery", lines: ["Your address line 1", "City, State ZIP"], email: "hello@yourdomain.com" },
  taxRate: 0,            // percent. 0 hides the tax row. Ledger bills have no tax, so leave 0 unless you add tax on top.
  termsDays: 14,         // due date = invoice date + this many days
  notes: "Thank you for your business!",
  terms: "Payment due within 14 days. Bank transfer to: Your Bank · Account details here",
};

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
