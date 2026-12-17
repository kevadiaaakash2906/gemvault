import { describe, expect, it } from "vitest";
import { SHAPE_NOTES } from "@/components/site/shape-explorer";
import { SHAPE_NAMES } from "@/components/site/shape-icon";

describe("shape explorer notes", () => {
  it("has a note and a 'best for' line for every diamond shape", () => {
    for (const s of SHAPE_NAMES) {
      expect(SHAPE_NOTES[s].note.length).toBeGreaterThan(20);
      expect(SHAPE_NOTES[s].bestFor.length).toBeGreaterThan(3);
    }
    expect(Object.keys(SHAPE_NOTES).sort()).toEqual([...SHAPE_NAMES].sort());
  });
});
