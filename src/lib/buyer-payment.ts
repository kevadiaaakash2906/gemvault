import { z } from "zod";

const cents = (n: number) => Math.round(n * 100);

/** Spreads `total` over memos in the order given (pass them oldest first), never more than each balance. Also returns what could not be placed. */
export function allocateOldestFirst(memos: { id: string; balance: number }[], total: number): { amounts: Record<string, string>; left: number } {
  let left = cents(total);
  const amounts: Record<string, string> = {};
  for (const m of memos) {
    if (left <= 0) break;
    const take = Math.min(left, cents(m.balance));
    if (take > 0) { amounts[m.id] = (take / 100).toFixed(2); left -= take; }
  }
  return { amounts, left: left / 100 };
}

const money = z.string().trim()
  .regex(/^\d{1,12}(\.\d{1,2})?$/, "Amounts: a number like 500 or 500.50.")
  .refine((v) => Number(v) > 0, "Every amount must be above zero.");

export const buyerPaymentSchema = z.object({
  buyerId: z.uuid("Invalid buyer."),
  paidOn: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter the date paid."),
  key: z.string().max(80).optional(),
  allocations: z.array(z.object({ memoId: z.uuid("Invalid memo."), amount: money })).min(1, "Enter an amount for at least one memo.").max(200, "Too many memos at once."),
});
export type BuyerPaymentValues = z.infer<typeof buyerPaymentSchema>;
