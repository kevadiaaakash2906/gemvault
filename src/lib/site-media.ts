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
  /** Model number of the piece in the video, shown under the tile, e.g. "CLBR-0423A". */
  model?: string;
};

export const CATEGORIES: Category[] = [
  { name: "Rings", kind: "ring", metal: "white", video: "" },
  { name: "Earrings", kind: "earrings", metal: "white", video: "" },
  { name: "Bracelets", kind: "bracelet", metal: "gold", video: "/media/CLBR-0423A.mp4", poster: "/media/CLBR-0423A.jpg", model: "CLBR-0423A" },
  { name: "Necklaces", kind: "necklace", metal: "white", video: "/media/CHNK-0108A.mp4", poster: "/media/CHNK-0108A.jpg", model: "CHNK-0108A" },
];
