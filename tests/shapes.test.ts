import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SHAPES } from "@/lib/shapes";

describe("shop by shape", () => {
  it("has words, a photo and a stone for all nine shapes", () => {
    expect(SHAPES).toHaveLength(9);
    for (const s of SHAPES) {
      expect(s.note.length).toBeGreaterThan(20);
      for (const f of [s.photo.image, s.photo.video, `/media/shapes/${s.name.toLowerCase()}.webp`]) if (f) expect(existsSync(`public${f}`), f).toBe(true);
    }
  });
});
