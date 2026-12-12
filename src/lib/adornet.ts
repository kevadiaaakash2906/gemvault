import { z } from "zod";

const dec = (places: number, label: string, maxInt: number) =>
  z.string().trim().refine((v) => v === "" || new RegExp(`^\\d{1,${maxInt}}(\\.\\d{1,${places}})?$`).test(v), `${label}: enter a number like 12 or 12.5 (up to ${places} decimals).`);
const date = z.string().trim().refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), "Enter a valid date.");

export const adornetSchema = z
  .object({
    id: z.string().optional(),
    sr_no: z.union([z.literal(""), z.string().trim().regex(/^[1-9]\d{0,5}$/, "Sr. No.: a whole number, for example 12.")]).optional(),
    style_no: z.string().trim().min(1, "Enter the style number.").max(120),
    jewelry_type: z.string().trim().max(40, "Jewelry type is too long."),
    diamond_shape: z.string().trim().max(60, "Diamond shape is too long."),
    in_ct: dec(3, "Carat weight", 7),
    purchase_price: dec(2, "Purchase price", 12),
    sold_to: z.string().trim().max(120, "Sold to is too long."),
    memo_no: z.string().trim().refine((v) => v === "" || /^[A-Za-z0-9._-]{1,20}$/.test(v), "Memo: letters, numbers and . _ - only (max 20)."),
    sale_price: dec(2, "Sale price", 12),
    date_sold: date,
  })
  .refine((v) => (v.sold_to === "") === (v.memo_no === "") && (v.memo_no === "") === (v.sale_price === ""), {
    message: "To record a sale, fill in Sold To, Memo and Sale Price together.",
    path: ["sale_price"],
  });
export type AdornetValues = z.infer<typeof adornetSchema>;

export const emptyAdornet = (srNo = ""): AdornetValues => ({
  sr_no: srNo, style_no: "", jewelry_type: "", diamond_shape: "", in_ct: "", purchase_price: "", sold_to: "", memo_no: "", sale_price: "", date_sold: "",
});
