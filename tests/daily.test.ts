import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DAILY_POOL, dayNumber, PER_DAY, picksFor, piecesFor } from "@/lib/daily";

const TYPES = [/ring$/i, /earrings|studs|hoops/i, /necklace|pendant/i, /bracelet/i];
const today = dayNumber(new Date(2026, 11, 23));

describe("the homepage's daily selection", () => {
  it("has every photo, and no piece twice", () => {
    expect(DAILY_POOL.filter((p) => !existsSync(`public${p.image}`))).toEqual([]);
    expect(new Set(DAILY_POOL.map((p) => p.name)).size).toBe(DAILY_POOL.length);
  });
  it("shows ten different pieces of every type each day, none of them from the day before", () => {
    for (let d = today; d < today + 30; d++) {
      const names = piecesFor(d).map((p) => p.name), before = piecesFor(d - 1).map((p) => p.name);
      expect(new Set(names).size).toBe(PER_DAY);
      expect(names.filter((n) => before.includes(n))).toEqual([]);
      for (const t of TYPES) expect(names.some((n) => t.test(n))).toBe(true);
    }
  });
  it("changes at the visitor's own midnight", () => {
    expect(dayNumber(new Date(2026, 11, 23, 0, 1))).toBe(today);
    expect(dayNumber(new Date(2026, 11, 23, 23, 59))).toBe(today);
    expect(dayNumber(new Date(2026, 11, 24, 0, 1))).toBe(today + 1);
  });
});

describe("today's picks in the buyer catalogue", () => {
  const make = (n: number, type: string, count: number, imageUrl: string | null = "x") => Array.from({ length: n }, (_, i) => ({ key: `${type}${count}${imageUrl}-${i}`, type, count, madeToOrder: count === 0, imageUrl }));
  const items = [...make(14, "Ring", 1), ...make(300, "Ring", 0), ...make(140, "Earring", 0), ...make(49, "Necklace", 0), ...make(64, "Bracelet", 0), ...make(20, "Ring", 2, null)];
  it("shows ten with a photo, in stock first, every type, none from the day before", () => {
    for (let d = today; d < today + 30; d++) {
      const p = picksFor(items, d), before = new Set(picksFor(items, d - 1).map((i) => i.key));
      expect(new Set(p.map((i) => i.key)).size).toBe(PER_DAY);
      expect(p.map((i) => i.count > 0)).toEqual([...Array(4).fill(true), ...Array(6).fill(false)]);
      expect(new Set(p.map((i) => i.type)).size).toBe(4);
      expect(p.filter((i) => before.has(i.key) || !i.imageUrl)).toEqual([]);
    }
  });
  it("copes with few or no pieces, and leaves out sold-out ones", () => {
    expect(picksFor([], today)).toEqual([]);
    expect(picksFor(make(3, "Ring", 1), today)).toHaveLength(3);
    expect(picksFor([...make(1, "Ring", 1), ...make(50, "Ring", 0), ...make(50, "Earring", 0)], today)).toHaveLength(PER_DAY);
    expect(picksFor([{ ...make(1, "Ring", 1, null)[0], media: [{ thumb: "x" }] }], today)).toHaveLength(1);
    expect(picksFor(make(5, "Ring", 0).map((i) => ({ ...i, madeToOrder: false })), today)).toEqual([]);
  });
});
