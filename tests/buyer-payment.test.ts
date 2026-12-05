import { describe, expect, it } from "vitest";
import { allocateOldestFirst, buyerPaymentSchema } from "@/lib/buyer-payment";

const id = "11111111-1111-4111-8111-111111111111";

describe("allocateOldestFirst", () => {
  const memos = [{ id: "a", balance: 100 }, { id: "b", balance: 50.5 }, { id: "c", balance: 200 }];
  it("fills the oldest memos first", () => {
    expect(allocateOldestFirst(memos, 120)).toEqual({ amounts: { a: "100.00", b: "20.00" }, left: 0 });
  });
  it("never goes above a balance and reports what is left over", () => {
    expect(allocateOldestFirst(memos, 400)).toEqual({ amounts: { a: "100.00", b: "50.50", c: "200.00" }, left: 49.5 });
  });
  it("handles cents without drift", () => {
    expect(allocateOldestFirst([{ id: "a", balance: 0.1 }, { id: "b", balance: 0.2 }], 0.3)).toEqual({ amounts: { a: "0.10", b: "0.20" }, left: 0 });
  });
  it("places nothing for zero", () => {
    expect(allocateOldestFirst(memos, 0)).toEqual({ amounts: {}, left: 0 });
  });
});

describe("buyer payment form", () => {
  const ok = { buyerId: id, paidOn: "2026-10-10", allocations: [{ memoId: id, amount: "50.5" }] };
  it("accepts a normal payment", () => expect(buyerPaymentSchema.safeParse(ok).success).toBe(true));
  it("rejects no memos, zero, three decimals, letters, a bad date and bad ids", () => {
    expect(buyerPaymentSchema.safeParse({ ...ok, allocations: [] }).success).toBe(false);
    for (const amount of ["0", "-5", "5.555", "abc", ""]) expect(buyerPaymentSchema.safeParse({ ...ok, allocations: [{ memoId: id, amount }] }).success, amount).toBe(false);
    expect(buyerPaymentSchema.safeParse({ ...ok, paidOn: "yesterday" }).success).toBe(false);
    expect(buyerPaymentSchema.safeParse({ ...ok, buyerId: "nope" }).success).toBe(false);
    expect(buyerPaymentSchema.safeParse({ ...ok, allocations: [{ memoId: "nope", amount: "5" }] }).success).toBe(false);
  });
});
