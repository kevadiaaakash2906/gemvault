import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { RING_METALS, RING_SHAPES, RING_STYLES, ringName, type RingShape } from "@/lib/ring";

describe("build your ring", () => {
  const shapes = Object.keys(RING_SHAPES) as RingShape[];
  it("has a stone photo for every shape", () => {
    for (const s of shapes) expect(existsSync(`public/media/shapes/${s.toLowerCase()}.webp`), s).toBe(true);
  });
  it("names every ring within the 80 characters a request keeps", () => {
    expect(ringName({ shape: "Oval", style: "Three stone", metal: "Yellow gold" })).toBe("Oval three stone ring, yellow gold");
    for (const shape of shapes) for (const style of RING_STYLES) for (const metal of RING_METALS) expect(ringName({ shape, style, metal }).length).toBeLessThanOrEqual(80);
  });
});
