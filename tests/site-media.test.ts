import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BANNERS, CATEGORIES, CLOSE_UPS, COLLECTION, ETERNITY, FEATURED, HERO, MENU_VISUAL, SIGN_IN_VISUAL, type Visual } from "@/lib/site-media";

const all: Visual[] = [HERO, MENU_VISUAL, SIGN_IN_VISUAL, ...CATEGORIES, ...Object.values(BANNERS), ...ETERNITY, ...CLOSE_UPS, ...FEATURED, ...COLLECTION];
const files = all.flatMap((v) => [v.image, v.video]).filter((f): f is string => !!f).map((f) => `public${f}`);

describe("home page photos and videos", () => {
  it("are all there", () => expect(files.filter((f) => !existsSync(f))).toEqual([]));
  it("are never repeated, not even under another file name", () => {
    const prints = files.map((f) => createHash("sha256").update(readFileSync(f)).digest("hex"));
    expect(files.filter((_, i) => prints.indexOf(prints[i]) !== i)).toEqual([]);
  });
});
