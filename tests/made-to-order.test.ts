import { describe, expect, it } from "vitest";
import { buildInventory, totalPieces, withMadeToOrder, type MadeToOrder } from "@/lib/inventory";
import { madeToOrderSchema } from "@/lib/share";

const mto = (style_no: string, photo_path: string | null = "x/p.jpg"): MadeToOrder =>
  ({ ct_min: "1.700", ct_max: "2.430", metal: "14K white gold", styles: { style_no, style_key: style_no.toUpperCase(), jewelry_type: "Ring", diamond_shape: null, photo_path } });

describe("made to order", () => {
  const stock = buildInventory([{ id: "1", style_no: "rg1", jewelry_type: "Ring", diamond_shape: null, in_ct: 4 }], [], new Set());

  it("adds designs without counting them as stock", () => {
    const all = withMadeToOrder(stock, [mto("RG1"), mto("RG2"), mto("RG3", null)]);
    expect(all.map((i) => [i.title, i.count, i.madeToOrder, i.ctMin])).toEqual([["rg1", 1, true, 4], ["RG2", 0, true, 1.7]]);
    expect(totalPieces(all)).toBe(1);
  });

  it("checks the form", () => {
    const v = { style_id: "11111111-1111-4111-8111-111111111111", on: true, ct_min: "4.25", ct_max: "", metal: "" };
    expect(madeToOrderSchema.safeParse(v).success).toBe(true);
    for (const ct_min of ["0", "abc", "-1"]) expect(madeToOrderSchema.safeParse({ ...v, ct_min }).success).toBe(false);
  });
});
