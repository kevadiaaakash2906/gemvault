import { type Visual } from "./site-media";

const loop = (name: string): Visual => ({ video: `/media/${name}.mp4`, image: `/media/${name}.jpg` });

/** "Shop by shape": each cut with a few words and a photo of a piece made with it. `isStone`: no piece to show yet, so the loose diamond stands in. */
export const SHAPES: { name: string; note: string; bestFor: string; photo: Visual; isStone?: true }[] = [
  { name: "Round", note: "The classic brilliant cut, faceted to return the most sparkle of any shape.", bestFor: "Solitaires, studs, tennis bracelets", photo: loop("sign-in") },
  { name: "Oval", note: "An elongated brilliant that looks larger for its carat weight and slims the finger.", bestFor: "Solitaire rings, necklaces", photo: loop("close-oval") },
  { name: "Pear", note: "A teardrop that blends the round and the marquise, with one soft end and one point.", bestFor: "Drop earrings, necklaces", photo: { image: "/media/catalogue/pear-cluster-ring.jpg" } },
  { name: "Marquise", note: "A long, pointed shape with the biggest face-up look for its weight.", bestFor: "Statement rings, cluster designs", photo: loop("c-six-petal-flower-ring") },
  { name: "Emerald", note: "A step cut with long, open facets that give clean flashes of light instead of sparkle.", bestFor: "Cocktail rings, rivieras", photo: loop("c-emerald-cut-bypass-ring") },
  { name: "Radiant", note: "A cut-cornered rectangle with brilliant faceting, for a crisp outline with lots of fire.", bestFor: "Statement rings, eternity bands", photo: { image: "/media/shapes/radiant.webp" }, isStone: true },
  { name: "Cushion", note: "A square with softly rounded corners and pillowy facets, loved for its vintage feel.", bestFor: "Halo rings, vintage-style pieces", photo: loop("banner-cushion") },
  { name: "Princess", note: "A sharp-cornered square brilliant with a modern, geometric look.", bestFor: "Studs, channel-set bands", photo: { image: "/media/ring-princess.jpg" } },
  { name: "Heart", note: "The romantic shape, at its best in sizes large enough to show its outline clearly.", bestFor: "Necklaces, gifting pieces", photo: { image: "/media/shapes/heart.webp" }, isStone: true },
];
