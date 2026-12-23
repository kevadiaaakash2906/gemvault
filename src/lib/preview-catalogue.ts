/**
 * The catalogue preview at /collection, for visitors who are not signed in: a few pieces of each type from the printed
 * catalogue, with its weights and metals. No prices, and nothing from the live stock, is ever sent to that page.
 * Photos are public/media/catalogue/<name>.jpg: never put
 * a supplier's style number here or in a file name, anyone could look it up. The pieces behind the lock are only small, unnamed pictures
 * (locked-<type>-1.jpg to -4.jpg), so there is nothing to uncover.
 */
export type PreviewPiece = { name: string; carats: string; metal: string };

const white = "14K white gold";
const yellow = "14K yellow gold";

export const PREVIEW: { id: "rings" | "earrings" | "necklaces" | "bracelets"; title: string; pieces: PreviewPiece[] }[] = [
  { id: "rings", title: "Rings", pieces: [
    { name: "Double Flower Open Ring", carats: "6.21", metal: white },
    { name: "Pear Cluster Ring", carats: "4.23", metal: yellow },
    { name: "Mixed-Cut Cocktail Ring", carats: "5.96", metal: white },
    { name: "Two-Stone Bezel Ring", carats: "2.23", metal: yellow },
  ] },
  { id: "earrings", title: "Earrings", pieces: [
    { name: "Leaf Drop Earrings", carats: "8.46", metal: white },
    { name: "Three-Stone Cluster Studs", carats: "2.21", metal: yellow },
    { name: "Circle Chandelier Earrings", carats: "8.94", metal: white },
    { name: "Emerald-Cut Hoops", carats: "3.72", metal: white },
  ] },
  { id: "necklaces", title: "Necklaces", pieces: [
    { name: "Three-Stone Cluster Pendant", carats: "2.56", metal: yellow },
    { name: "Pear Cross Pendant", carats: "3.03", metal: white },
    { name: "Diamond Drop Necklace", carats: "2.86", metal: yellow },
    { name: "Diamond Line Necklace", carats: "20.61", metal: white },
  ] },
  { id: "bracelets", title: "Bracelets", pieces: [
    { name: "Mixed-Shape Bracelet", carats: "11.38", metal: white },
    { name: "Double-Row Bracelet", carats: "16.92", metal: white },
    { name: "Marquise Line Bracelet", carats: "4.41", metal: white },
    { name: "Pear Tennis Bracelet", carats: "10.59", metal: white },
  ] },
];

export const photoOf = (p: PreviewPiece) => `/media/catalogue/${p.name.toLowerCase().replace(/[^a-z]+/g, "-")}.jpg`;
export const lockedPhotos = (type: string) => [1, 2, 3, 4].map((n) => `/media/catalogue/locked-${type}-${n}.jpg`);
