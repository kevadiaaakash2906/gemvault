import { describe, expect, it } from "vitest";
import { pvExpenseIdSchema, pvExpenseSchema } from "@/lib/pv-expense";

const ok = { expense_date: "2026-12-01", description: "Courier", amount: "150.50", notes: "" };

describe("P-Vinere expense log", () => {
  it("accepts a normal entry, with or without paise", () => {
    for (const amount of ["150", "150.5", "150.50", "0.01"]) expect(pvExpenseSchema.safeParse({ ...ok, amount }).success, amount).toBe(true);
  });
  it("rejects zero, negatives, three decimals, letters, a missing date or description", () => {
    for (const amount of ["0", "-5", "5.555", "abc", "1,000", ""]) expect(pvExpenseSchema.safeParse({ ...ok, amount }).success, amount).toBe(false);
    expect(pvExpenseSchema.safeParse({ ...ok, expense_date: "" }).success).toBe(false);
    expect(pvExpenseSchema.safeParse({ ...ok, description: " " }).success).toBe(false);
    expect(pvExpenseSchema.safeParse({ ...ok, notes: "x".repeat(301) }).success).toBe(false);
  });
  it("needs a real id to delete", () => {
    expect(pvExpenseIdSchema.safeParse({ id: "11111111-1111-4111-8111-111111111111" }).success).toBe(true);
    expect(pvExpenseIdSchema.safeParse({ id: "nope" }).success).toBe(false);
  });
});
