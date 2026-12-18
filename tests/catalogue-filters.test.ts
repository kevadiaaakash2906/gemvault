import { describe, expect, it } from "vitest";
import { daysSince, filterCatalogue, isNew, parseBound, type Filterable } from "@/lib/catalogue-filters";

const item = (over: Partial<Filterable>): Filterable => ({ title: "R100", type: "Ring", shapes: ["Round"], count: 1, ctMin: 1, ctMax: 1, added: null, price: null, ...over });
const today = new Date("2026-12-18T12:00:00Z");

describe("dates", () => {
  it("counts whole days since a date", () => {
    expect(daysSince("2026-12-18", today)).toBe(0);
    expect(daysSince("2026-12-11", today)).toBe(7);
    expect(daysSince(null, today)).toBeNull();
    expect(daysSince("soon", today)).toBeNull();
  });
  it("marks designs from the last 7 days as new", () => {
    expect(isNew("2026-12-18", today)).toBe(true);
    expect(isNew("2026-12-12", today)).toBe(true);
    expect(isNew("2026-12-11", today)).toBe(false);
    expect(isNew("2026-12-25", today)).toBe(false);   // a future date is a mistake, not "new"
    expect(isNew(null, today)).toBe(false);
  });
});

describe("parseBound", () => {
  it("reads numbers and ignores the rest", () => {
    expect(parseBound(" 1.5 ")).toBe(1.5);
    expect(parseBound("")).toBeNull();
    expect(parseBound("abc")).toBeNull();
    expect(parseBound("-2")).toBeNull();
  });
});

describe("filterCatalogue", () => {
  const items = [
    item({ title: "A", ctMin: 0.5, ctMax: 0.9, price: 800, added: "2026-12-17" }),
    item({ title: "B", ctMin: 1, ctMax: 2, price: 2500, added: "2026-11-01", type: "Earring", shapes: ["Oval"] }),
    item({ title: "C", ctMin: null, ctMax: null, price: null, added: null }),
  ];
  const titles = (f: Parameters<typeof filterCatalogue>[1]) => filterCatalogue(items, f, today).map((i) => i.title);

  it("keeps everything with no filters", () => expect(titles({})).toEqual(["A", "B", "C"]));
  it("matches a carat range when the design's range overlaps it", () => {
    expect(titles({ ctMin: 0.8 })).toEqual(["A", "B"]);
    expect(titles({ ctMax: 0.95 })).toEqual(["A"]);
    expect(titles({ ctMin: 1.5, ctMax: 1.6 })).toEqual(["B"]);
    expect(titles({ ctMin: 3 })).toEqual([]);
  });
  it("filters by price and leaves out designs without one", () => {
    expect(titles({ priceMin: 1000 })).toEqual(["B"]);
    expect(titles({ priceMax: 1000 })).toEqual(["A"]);
  });
  it("shows only new designs", () => expect(titles({ newDays: 7 })).toEqual(["A"]));
  it("combines with type, shape and search", () => {
    expect(titles({ type: "Earring" })).toEqual(["B"]);
    expect(titles({ shape: "Oval", priceMax: 100 })).toEqual([]);
    expect(titles({ q: "c" })).toEqual(["C"]);
  });
});
