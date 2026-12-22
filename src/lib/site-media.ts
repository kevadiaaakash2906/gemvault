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

/** The category tiles (4:5). Add { name: "Earrings", ...loop("tile-earrings") } once there is a photo or video. */
export const CATEGORIES: ({ name: string } & Visual)[] = [
  { name: "Rings", ...loop("rings") },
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
} satisfies Record<string, Visual>;

/** "Featured designs": real pieces from the catalogue, with their diamond shapes as recorded in Styles. */
export const FEATURED: { name: string; detail: string; image: string }[] = [
  { name: "Emerald-Cut Bezel Bracelet", detail: "Emerald cut", image: "/media/emerald-bezel-bracelet.jpg" },
  { name: "Graduated Diamond Necklace", detail: "Round", image: "/media/graduated-necklace.jpg" },
  { name: "Fancy-Shape Bracelet", detail: "Round, oval, pear, marquise and emerald cut", image: "/media/fancy-bracelet.jpg" },
  { name: "Fancy-Shape Bezel Necklace", detail: "Oval, pear, marquise and emerald cut", image: "/media/fancy-bezel-necklace.jpg" },
  { name: "Round Tennis Bracelet", detail: "Round", image: "/media/round-bracelet.jpg" },
  { name: "Fancy-Shape Station Necklace", detail: "Round, oval, pear, marquise and emerald cut", image: "/media/fancy-station-necklace.jpg" },
  { name: "Oval Tennis Bracelet", detail: "Oval", image: "/media/oval-bracelet.jpg" },
];

/** Beside the sign-in, register and password forms on computers. */
export const SIGN_IN_VISUAL: Visual = loop("sign-in");
