import { z } from "zod";

export const registerBuyerSchema = z
  .object({
    company: z.string().trim().min(2, "Enter your company name.").max(100, "The name is too long (100 characters at most)."),
    email: z.string().trim().pipe(z.email("Enter a valid email address.")),
    password: z
      .string()
      .min(10, "Use at least 10 characters.")
      .regex(/[A-Za-z]/, "Include at least one letter.")
      .regex(/[0-9]/, "Include at least one number."),
    confirm: z.string(),
    /** What they tapped on the website, if anything. */
    interest: z.string().trim().max(80).optional(),
  })
  .refine((v) => v.password === v.confirm, { message: "The two passwords do not match.", path: ["confirm"] });
export type RegisterBuyerValues = z.infer<typeof registerBuyerSchema>;

export const approveBuyerSchema = z.object({ userId: z.uuid("This person could not be found. Refresh the page and try again."), show_prices: z.boolean() });
export const revokeBuyerSchema = z.object({ userId: z.uuid("This person could not be found. Refresh the page and try again.") });
/** Ties a buyer's login to a buyer in the books, so they see their own memos and balance. Null unlinks. */
export const linkBuyerSchema = z.object({ userId: z.uuid("This person could not be found. Refresh the page and try again."), buyerId: z.uuid("Choose a buyer.").nullable() });
