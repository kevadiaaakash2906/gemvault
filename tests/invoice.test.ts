import { describe, expect, it } from "vitest";
import { addDays, invoiceSettingsSchema, invoiceTotals, isIsoDate, parseTax } from "@/lib/invoice";

describe("invoice", () => {
  it("adds up lines, with no tax by default", () => {
    expect(invoiceTotals([2400, 900, 180], 0, 0)).toEqual({ subtotal: 3480, tax: 0, total: 3480, paid: 0, balance: 3480 });
  });
  it("adds tax and subtracts payments without cent drift", () => {
    expect(invoiceTotals([2400, 900, 180], 8.5, 1000)).toEqual({ subtotal: 3480, tax: 295.8, total: 3775.8, paid: 1000, balance: 2775.8 });
    expect(invoiceTotals([0.1, 0.2], 0, 0).subtotal).toBe(0.3);
  });
  it("adds days across month and year ends", () => {
    expect(addDays("2026-12-03", 14)).toBe("2026-12-17");
    expect(addDays("2026-12-25", 14)).toBe("2027-01-08");
  });
  it("accepts only real dates and sensible tax values from the address bar", () => {
    expect(isIsoDate("2026-12-03")).toBe(true);
    for (const v of ["2026-02-30", "03/12/2026", "", undefined]) expect(isIsoDate(v), String(v)).toBe(false);
    expect(parseTax("8.5")).toBe(8.5);
    expect(parseTax("0")).toBe(0);
    for (const v of ["101", "-1", "abc", "1.234", "", undefined]) expect(parseTax(v), String(v)).toBeNull();
  });
});

describe("invoice settings form", () => {
  const ok = { seller_name: "VINERE LLC", address: "1 Main St\nMiami, FL", email: "a@b.com", tax_rate: "8.5", terms_days: "30", notes: "Thanks", terms: "Wire" };
  it("accepts a normal form, and empty optional fields", () => {
    expect(invoiceSettingsSchema.safeParse(ok).success).toBe(true);
    expect(invoiceSettingsSchema.safeParse({ ...ok, address: "", email: "", tax_rate: "", terms_days: "", notes: "", terms: "" }).success).toBe(true);
  });
  it("rejects a missing name, bad email, tax over 100 and days over 365", () => {
    expect(invoiceSettingsSchema.safeParse({ ...ok, seller_name: " " }).success).toBe(false);
    expect(invoiceSettingsSchema.safeParse({ ...ok, email: "nope" }).success).toBe(false);
    expect(invoiceSettingsSchema.safeParse({ ...ok, tax_rate: "150" }).success).toBe(false);
    expect(invoiceSettingsSchema.safeParse({ ...ok, terms_days: "400" }).success).toBe(false);
  });
});
