import { describe, expect, it } from "vitest";
import { addDays, invoiceTotals } from "@/lib/invoice";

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
});
