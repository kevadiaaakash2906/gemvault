import { describe, expect, it } from "vitest";
import { daysSince, filterCatalogue, groupByType, isNew, parseBound, shapeNotListed, shapeOptions, type Filterable } from "@/lib/catalogue-filters";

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

  it("finds a design by our number, and by the style number only where staff have it", () => {
    const staff = item({ title: "VJ-1080", styleNo: "RG100WRB" }), buyer = item({ title: "VJ-1080" });
    expect(filterCatalogue([staff, buyer], { q: "vj-1080" })).toHaveLength(2);
    expect(filterCatalogue([staff, buyer], { q: "rg100" })).toEqual([staff]);
  });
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
  it("groups shape styles under the plain shape", () => {
    const items = [
      item({ title: "A", shapes: ["Oval Bezel East/West"] }),
      item({ title: "B", shapes: ["Oval North/South", "Round Bezel"] }),
      item({ title: "C", shapes: ["Cushion Half Bezel"] }),
      item({ title: "D", shapes: ["Heart"] }),
    ];
    expect(shapeOptions(items)).toEqual(["Cushion", "Heart", "Oval", "Round"]);
    expect(filterCatalogue(items, { shape: "Oval" }).map((i) => i.title)).toEqual(["A", "B"]);
    expect(filterCatalogue(items, { shape: "Round" }).map((i) => i.title)).toEqual(["B"]);
    expect(filterCatalogue(items, { shape: "Heart" }).map((i) => i.title)).toEqual(["D"]);
  });
});

describe("designs with no shape", () => {
  const items = [
    item({ title: "A", shapes: ["Oval"] }), item({ title: "B", shapes: [] }),
    item({ title: "C", shapes: [""], type: "Earring" }), item({ title: "D", shapes: ["Round"] }),
  ];
  const titles = (f: Parameters<typeof shapeNotListed>[1]) => shapeNotListed(items, f).map((i) => i.title);
  it("are listed apart when a shape is picked, and only then", () => {
    expect(titles({ shape: "Oval" })).toEqual(["B", "C"]);
    expect(titles({})).toEqual([]);
  });
  it("still follow the other filters", () => expect(titles({ shape: "Oval", type: "Earring" })).toEqual(["C"]));
});

describe("sections by type", () => {
  it("follow the website's order, then other types, then designs without one", () => {
    const items = [item({ title: "A", type: null }), item({ title: "B", type: "Bracelet" }), item({ title: "C", type: "Anklet" }), item({ title: "D" }), item({ title: "E" })];
    expect(groupByType(items).map((g) => [g.title, g.items.map((i) => i.title)])).toEqual([
      ["Rings", ["D", "E"]], ["Bracelets", ["B"]], ["Anklets", ["C"]], ["More pieces", ["A"]],
    ]);
  });
});
