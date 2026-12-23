import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DAILY_POOL, dayNumber, PER_DAY, piecesFor } from "@/lib/daily";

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
