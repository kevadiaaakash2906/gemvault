import { z } from "zod";

export const pvExpenseSchema = z.object({
  expense_date: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a date."),
  description: z.string().trim().min(1, "Enter a description.").max(200, "The description is too long (200 characters at most)."),
  amount: z.string().trim().refine((v) => /^\d{1,12}(\.\d{1,2})?$/.test(v) && Number(v) > 0, "Amount (₹): a number above zero, like 150 or 150.50."),
  notes: z.string().trim().max(300, "Notes are too long (300 characters at most)."),
});
export type PvExpenseValues = z.infer<typeof pvExpenseSchema>;
export const pvExpenseIdSchema = z.object({ id: z.uuid() });
