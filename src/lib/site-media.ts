import type { JewelKind, Metal } from "@/components/site/jewels";

/**
 * The "Shop by category" row on the home page.
 *
 * To show your own video loop on a tile:
 *   1. Put the file in the `public/media/` folder, for example `public/media/rings.mp4`.
 *   2. Set `video` below to its path without "public", for example "/media/rings.mp4".
 *   3. Optionally add a still image (`poster`), shown while the video loads, for example "/media/rings.jpg".
 * A tile with no video shows a drawing of the piece instead.
 *
 * Best results: square (1:1), about 720 × 720 pixels, 4 to 8 seconds, no sound, the piece on a black
 * background, MP4 (H.264) under about 2 MB each. You can add, remove, rename or reorder categories here
 * (the drawings also include "pendant" and "bridal", ready if you add those later).
 */
export type Category = {
  name: string;
  /** The drawing shown when there is no video. */
  kind: JewelKind;
  metal: Metal;
  /** Path of a looping video under public/, e.g. "/media/rings.mp4". Leave empty for the drawing. */
  video?: string;
  /** Path of a still image under public/, shown before the video plays, e.g. "/media/rings.jpg". */
  poster?: string;
};

export const CATEGORIES: Category[] = [
  { name: "Rings", kind: "ring", metal: "white", video: "/media/rings.mp4", poster: "/media/rings.jpg" },
  { name: "Earrings", kind: "earrings", metal: "white", video: "" },
  { name: "Bracelets", kind: "bracelet", metal: "gold", video: "/media/bracelets.mp4", poster: "/media/bracelets.jpg" },
  { name: "Necklaces", kind: "necklace", metal: "white", video: "/media/necklaces.mp4", poster: "/media/necklaces.jpg" },
];

/**
 * A picture on the home page: a looping video, a still image, or (when both are empty) a drawing of the piece.
 * Paths are under public/, e.g. "/media/rings.mp4" or "/media/earrings-banner.jpg".
 */
export type Visual = { kind: JewelKind; metal: Metal; video?: string; image?: string };

/** The big picture beside the opening headline. Best as a tall (4:5) photo or loop, about 1200 × 1500. */
export const HERO_VISUAL: Visual = { kind: "ring", metal: "white", video: "/media/rings.mp4", image: "/media/rings.jpg" };

/**
 * The editorial banners further down the page, by position. Best as landscape (about 3:2) photos or loops.
 * Replace `image` or `video` with your own files to swap the drawings for real photography.
 */
export const BANNERS = {
  earrings: { kind: "earrings", metal: "gold" },
  rings: { kind: "ring", metal: "rose", video: "/media/rings.mp4", image: "/media/rings.jpg" },
  necklaces: { kind: "necklace", metal: "white", video: "/media/necklaces.mp4", image: "/media/necklaces.jpg" },
  bracelets: { kind: "bracelet", metal: "gold", video: "/media/bracelets.mp4", image: "/media/bracelets.jpg" },
  pendants: { kind: "pendant", metal: "white" },
  statement: { kind: "earrings", metal: "white" },
} satisfies Record<string, Visual>;

/**
 * "Featured designs" carousel. These are examples of the kinds of designs in the catalogue; change them to
 * your best sellers. Add `image` (a square photo under public/) to show a photo in place of the drawing.
 */
export type Featured = { name: string; detail: string; kind: JewelKind; metal: Metal; image?: string };

export const FEATURED: Featured[] = [
  { name: "Round Solitaire Pavé Ring", detail: "Round · 18k white gold", kind: "ring", metal: "white" },
  { name: "Oval Halo Engagement Ring", detail: "Oval · 18k rose gold", kind: "ring", metal: "rose" },
  { name: "Classic Diamond Studs", detail: "Round · 14k yellow gold", kind: "earrings", metal: "gold" },
  { name: "Graduated Tennis Necklace", detail: "Round · 18k white gold", kind: "necklace", metal: "white" },
  { name: "Pear Drop Pendant", detail: "Pear · 14k white gold", kind: "pendant", metal: "white" },
  { name: "Line Tennis Bracelet", detail: "Round · 18k yellow gold", kind: "bracelet", metal: "gold" },
  { name: "Three Stone Bridal Set", detail: "Emerald · Platinum", kind: "bridal", metal: "white" },
];
