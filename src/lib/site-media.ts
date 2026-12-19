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
 * A photo or a looping video for one spot on the home page. Give `video` for a clip (with an optional
 * `image` as its still while it loads), or only `image` for a photo. Leave both empty to keep the drawing.
 * Paths start at `public/`, so `public/media/hero-1.jpg` is written "/media/hero-1.jpg".
 */
export type Media = { video?: string; image?: string; alt?: string };

/**
 * The three opening slides, in order. Square or portrait files look best (about 1000 × 1000 pixels),
 * with the piece centred; photos as JPG or WebP, videos as silent MP4 under about 4 MB.
 */
export const HERO_MEDIA: Media[] = [
  { video: "", image: "", alt: "" }, // Slide 1: "Diamonds that catch every light"
  { video: "", image: "", alt: "" }, // Slide 2: earrings
  { video: "", image: "", alt: "" }, // Slide 3: necklaces and bracelets
];

/** The "Our craft" section beside "Every piece checked by hand". A workshop or close-up shot suits it. */
export const CRAFT_MEDIA: Media = { video: "", image: "", alt: "" };

/** True when a spot has a file to show instead of its drawing. */
export const hasMedia = (m?: Media): m is Media => Boolean(m?.video || m?.image);
