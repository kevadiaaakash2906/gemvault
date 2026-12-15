import { describe, expect, it } from "vitest";
import { buildInventory, caratLabel, totalPieces } from "@/lib/inventory";

const o = (id: string, style_no: string, extra = {}) => ({ id, style_no, jewelry_type: "Ring", diamond_shape: "Round", in_ct: null, ...extra });

describe("inventory", () => {
  it("shows five pieces of one style once, with a count of 5", () => {
    const items = buildInventory([1, 2, 3, 4, 5].map((n) => o(`a${n}`, n % 2 ? "br-100" : "BR-100")), [], new Set());
    expect(items).toHaveLength(1);
    expect(items[0].count).toBe(5);
  });
  it("leaves out pieces that are out with a customer", () => {
    const items = buildInventory([o("a", "X1"), o("b", "X1")], [], new Set(["b"]));
    expect(items[0].count).toBe(1);
  });
  it("groups trading items by name and keeps them apart from orders", () => {
    const items = buildInventory([o("a", "EM BEZEL")], [{ id: "t1", item: "EM BEZEL" }, { id: "t2", item: "em bezel" }], new Set());
    expect(items.map((i) => [i.kind, i.count])).toEqual([["Order", 1], ["Trading", 2]]);
    expect(totalPieces(items)).toBe(3);
  });
  it("collects shapes and a carat range", () => {
    const [i] = buildInventory([o("a", "S", { in_ct: "1.25" }), o("b", "S", { in_ct: 2.1, diamond_shape: "Oval" })], [], new Set());
    expect(i.shapes).toEqual(["Round", "Oval"]);
    expect(caratLabel(i)).toBe("1.25–2.1 ct");
    expect(caratLabel({ ctMin: null, ctMax: null })).toBe("");
  });
});
