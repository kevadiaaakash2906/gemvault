import { describe, expect, it } from "vitest";
import { buildInventory, rangeLabel } from "@/lib/inventory";
import { bulkPricesSchema } from "@/lib/share";

const id = "11111111-1111-4111-8111-111111111111";
const o = (n: string, extra = {}) => ({ id: n, style_no: "S1", jewelry_type: "Ring", diamond_shape: "Round", in_ct: null, ...extra });

describe("inventory details", () => {
  it("collects ranges of weights, diamonds and colour stone, and the latest date added", () => {
    const [i] = buildInventory([
      o("a", { gross_wt: "7.026", net_wt: "5.996", dia_qty: 60, colour_stone: "0.5", created_at: "2026-11-01T10:00:00Z" }),
      o("b", { gross_wt: 8, net_wt: 6.5, dia_qty: 40, colour_stone: 0, created_at: "2026-12-05T10:00:00Z" }),
    ], [], new Set());
    expect(rangeLabel(i.specs.gross, "g", 3)).toBe("7.026–8 g");
    expect(rangeLabel(i.specs.net, "g", 3)).toBe("5.996–6.5 g");
    expect(rangeLabel(i.specs.dia, "pcs", 0)).toBe("40–60 pcs");
    expect(rangeLabel(i.specs.colour, "ct")).toBe("0.5 ct");
    expect(i.added).toBe("2026-12-05");
  });
  it("shows nothing when no detail is on file", () => {
    const [i] = buildInventory([o("a")], [], new Set());
    expect(rangeLabel(i.specs.gross, "g", 3)).toBe("");
    expect(i.added).toBeNull();
  });
});

describe("bulk prices form", () => {
  it("accepts prices or empty ones", () => {
    expect(bulkPricesSchema.safeParse({ items: [{ style_id: id, price: "1200.50" }, { style_id: id, price: "" }] }).success).toBe(true);
  });
  it("rejects nothing to save, bad prices and bad ids", () => {
    expect(bulkPricesSchema.safeParse({ items: [] }).success).toBe(false);
    for (const price of ["0", "-1", "1.555", "abc"]) expect(bulkPricesSchema.safeParse({ items: [{ style_id: id, price }] }).success, price).toBe(false);
    expect(bulkPricesSchema.safeParse({ items: [{ style_id: "nope", price: "5" }] }).success).toBe(false);
  });
});
