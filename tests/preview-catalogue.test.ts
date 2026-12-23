import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isPublicPath } from "@/lib/permissions";
import { COLLECTION } from "@/lib/site-media";
import { lockedPhotos, photoOf, PREVIEW } from "@/lib/preview-catalogue";

describe("catalogue preview for visitors", () => {
  it("has a photo for every piece, shown or locked", () => {
    const files = PREVIEW.flatMap((t) => [...t.pieces.map(photoOf), ...lockedPhotos(t.id)]);
    expect(files.filter((f) => !existsSync(`public${f}`))).toEqual([]);
    expect(new Set(files).size).toBe(files.length);
  });
  it("shows only a few pieces of each type, and no price", () => {
    for (const t of PREVIEW) expect(t.pieces.length).toBe(4);
    expect(JSON.stringify(PREVIEW)).not.toMatch(/price|\$/i);
  });
  it("gives away no supplier style number, in text or file names", () => expect(JSON.stringify([PREVIEW, PREVIEW.flatMap((t) => t.pieces.map(photoOf)), COLLECTION])).not.toMatch(/(RG|ER|NK|PD|BR)\d{3}/i));
  it("is open to visitors", () => expect(isPublicPath("/collection")).toBe(true));
});
