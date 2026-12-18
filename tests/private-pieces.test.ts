import { describe, expect, it } from "vitest";
import { cleanSearch, setHiddenSchema } from "@/lib/private-pieces";

describe("private pieces", () => {
  it("keeps a search safe for the database filter", () => {
    expect(cleanSearch("  CLBR-0423A ")).toBe("CLBR-0423A");
    expect(cleanSearch("a,b)or(id.eq.1*")).toBe("aborid.eq.1"); // commas, brackets and * are dropped
    expect(cleanSearch(undefined)).toBe("");
    expect(cleanSearch("x".repeat(100))).toHaveLength(60);
  });
  it("accepts only order or trade ids, 1 to 500 at a time", () => {
    const id = "00000000-0000-4000-8000-000000000001";
    expect(setHiddenSchema.safeParse({ kind: "order", ids: [id], hidden: true }).success).toBe(true);
    expect(setHiddenSchema.safeParse({ kind: "style", ids: [id], hidden: true }).success).toBe(false);
    expect(setHiddenSchema.safeParse({ kind: "trade", ids: [], hidden: false }).success).toBe(false);
    expect(setHiddenSchema.safeParse({ kind: "order", ids: ["nope"], hidden: true }).success).toBe(false);
  });
});
