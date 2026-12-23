import { describe, expect, it } from "vitest";
import { tileViews } from "@/lib/tile-views";

const a = { url: "a" }, b = { url: "b" }, c = { url: "c" };

describe("tileViews", () => {
  it("puts the tile's own picture first, wherever it sits in the media", () => {
    expect(tileViews([a, b, c], "a")).toEqual([0, 1, 2]);
    expect(tileViews([a, b, c], "b")).toEqual([1, 0, 2]);
  });
  it("has one view for a design with a single photo, so nothing is added to its tile", () => {
    expect(tileViews([a], "a")).toEqual([0]);
  });
  it("offers the video of a design that has only a video", () => {
    expect(tileViews([a], null)).toEqual([null, 0]);
  });
  it("has nothing to offer without media", () => {
    expect(tileViews([], null)).toEqual([null]);
  });
});
