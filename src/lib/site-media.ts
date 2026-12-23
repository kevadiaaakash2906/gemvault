/**
 * Every photo and video on the public home page and the sign-in page.
 *
 * To change one: put the file in `public/media/` and set its path here without "public", for example "/media/hero.mp4".
 * Each file is used once; tests/site-media.test.ts fails if a photo or video appears twice or is missing.
 *
 * Videos: 4 to 8 seconds, no sound, the piece on black, MP4 (H.264), about 2 MB at most. Each needs a still
 * image too, shown while the video loads. Photos: JPG, about 1100 pixels wide.
 */
export type Visual = { image: string; video?: string };
const loop = (name: string): Visual => ({ video: `/media/${name}.mp4`, image: `/media/${name}.jpg` });

/** The big picture beside the opening headline (4:5). */
export const HERO: Visual = loop("hero");

/** The category tiles (4:5). */
export const CATEGORIES: ({ name: string } & Visual)[] = [
  { name: "Rings", ...loop("rings") },
  { name: "Earrings", ...loop("tile-earrings") },
  { name: "Bracelets", ...loop("tile-bracelets") },
  { name: "Necklaces", ...loop("tile-necklaces") },
];

/** The picture in the Shop menu on computers (4:3). */
export const MENU_VISUAL: Visual = { image: "/media/menu.jpg" };

/** The banners down the page. The square ones are cut to 4:3 on computers; the wide ones keep the piece on the right. */
export const BANNERS = {
  fancy: loop("banner-fancy"),
  cushion: loop("banner-cushion"),
  baguette: loop("banner-baguette"),
  emerald: loop("banner-emerald"),
  bespoke: loop("made-to-order"),
  necklace: loop("wide-necklace"),
  statement: loop("wide-statement"),
  /** Large, beside the four eternity rings (square). */
  eternity: loop("eternity"),
  /** Beside "Our story" (cut to 4:3). */
  goldBezels: loop("gold-bezels"),
} satisfies Record<string, Visual>;

/** "Eternity rings": one photo per cut (square). */
export const ETERNITY: { name: string; image: string }[] = [
  { name: "Pear", image: "/media/ring-pear.jpg" },
  { name: "Oval", image: "/media/ring-oval.jpg" },
  { name: "Princess", image: "/media/ring-princess.jpg" },
  { name: "Round", image: "/media/ring-round.jpg" },
];

/** The edge-to-edge band of bracelet close-ups (square). */
export const CLOSE_UPS: ({ name: string } & Visual)[] = [
  { name: "Pear", ...loop("close-pear") },
  { name: "Mixed cuts", ...loop("close-mixed") },
  { name: "Emerald & marquise", ...loop("close-emerald") },
  { name: "Oval", ...loop("close-oval") },
];

/** "Featured designs": real pieces from the catalogue, with their diamond shapes as recorded in Styles. */
export const FEATURED: { name: string; detail: string; image: string }[] = [
  { name: "Mixed-Cut Link Bracelet", detail: "Round, oval, pear, marquise and emerald cut", image: "/media/mixed-link-bracelet.jpg" },
  { name: "Pear Line Bracelet", detail: "Pear", image: "/media/pear-line-bracelet.jpg" },
  { name: "Round Link Necklace", detail: "Round", image: "/media/round-link-necklace.jpg" },
  { name: "Emerald and Marquise Bracelet", detail: "Emerald cut and marquise", image: "/media/emerald-marquise-bracelet.jpg" },
  { name: "Round Link Bracelet", detail: "Round", image: "/media/round-link-bracelet.jpg" },
  { name: "Graduated Diamond Necklace", detail: "Round", image: "/media/graduated-necklace.jpg" },
  { name: "Oval Line Bracelet", detail: "Oval", image: "/media/oval-line-bracelet.jpg" },
  { name: "Mixed-Cut Line Bracelet", detail: "Round, oval, pear and emerald cut", image: "/media/mixed-cut-bracelet.jpg" },
  { name: "Fancy-Shape Bezel Necklace", detail: "Oval, pear, marquise and emerald cut", image: "/media/fancy-bezel-necklace.jpg" },
  { name: "Pear Link Bracelet", detail: "Pear", image: "/media/pear-link-bracelet.jpg" },
  { name: "Emerald-Cut Bezel Bracelet", detail: "Emerald cut", image: "/media/emerald-bezel-bracelet.jpg" },
  { name: "Fancy-Shape Station Necklace", detail: "Round, oval, pear, marquise and emerald cut", image: "/media/fancy-station-necklace.jpg" },
  { name: "Fancy-Shape Bracelet", detail: "Round, oval, pear, marquise and emerald cut", image: "/media/fancy-bracelet.jpg" },
  { name: "Round Tennis Bracelet", detail: "Round", image: "/media/round-bracelet.jpg" },
  { name: "Oval Tennis Bracelet", detail: "Oval", image: "/media/oval-bracelet.jpg" },
];

/** Half of the daily selection (src/lib/daily.ts): pieces from the printed catalogue, with its weights and metals. Never use a supplier's style number in a file name. */
export const COLLECTION: ({ name: string; detail: string } & Visual)[] = [
  { name: "Emerald and Flower Open Ring", detail: "3.58 ct · 14K white gold", ...loop("c-emerald-and-flower-open-ring") },
  { name: "Fan Earrings", detail: "6.06 ct · 14K yellow gold", ...loop("c-fan-earrings") },
  { name: "Cross Pendant", detail: "2.72 ct · 14K white gold", ...loop("c-cross-pendant") },
  { name: "Flower Ring", detail: "4.24 ct · 14K yellow gold", ...loop("c-flower-ring") },
  { name: "Starburst Earrings", detail: "4.82 ct · 14K white gold", ...loop("c-starburst-earrings") },
  { name: "Floral Bracelet", detail: "17.17 ct · 14K yellow gold", ...loop("c-floral-bracelet") },
  { name: "Emerald-Cut Bypass Ring", detail: "3.25 ct · 14K white gold", ...loop("c-emerald-cut-bypass-ring") },
  { name: "Triangle Pendant", detail: "3.76 ct · 14K yellow gold", ...loop("c-triangle-pendant") },
  { name: "Double-Band Pear Ring", detail: "4.71 ct · 14K yellow gold", ...loop("c-double-band-pear-ring") },
  { name: "Flower Earrings", detail: "4.63 ct · 14K yellow gold", ...loop("c-flower-earrings") },
  { name: "Station Necklace with Drop", detail: "2.59 ct · 14K yellow gold", ...loop("c-station-necklace-with-drop") },
  { name: "Six-Petal Flower Ring", detail: "2.77 ct · 14K white gold", ...loop("c-six-petal-flower-ring") },
];

/** Beside the sign-in, register and password forms on computers. */
export const SIGN_IN_VISUAL: Visual = loop("sign-in");
