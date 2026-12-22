/**
 * The catalogue preview at /collection, for visitors who are not signed in: a few pieces of each type from the printed
 * catalogue, with its weights and metals. No prices, and nothing from the live stock, is ever sent to that page.
 * Photos are public/media/catalogue/<style number>.jpg. The pieces behind the lock are only small, unnamed pictures
 * (locked-<type>-1.jpg to -4.jpg), so there is nothing to uncover.
 */
export type PreviewPiece = { style: string; name: string; carats: string; metal: string };

const white = "14K white gold";
const yellow = "14K yellow gold";

export const PREVIEW: { id: "rings" | "earrings" | "necklaces" | "bracelets"; title: string; pieces: PreviewPiece[] }[] = [
  { id: "rings", title: "Rings", pieces: [
    { style: "RG02012", name: "Double Flower Open Ring", carats: "6.21", metal: white },
    { style: "RG00571Y", name: "Pear Cluster Ring", carats: "4.23", metal: yellow },
    { style: "RG02188W", name: "Mixed-Cut Cocktail Ring", carats: "5.96", metal: white },
    { style: "RG02207Y", name: "Two-Stone Bezel Ring", carats: "2.23", metal: yellow },
  ] },
  { id: "earrings", title: "Earrings", pieces: [
    { style: "ER00706W", name: "Leaf Drop Earrings", carats: "8.46", metal: white },
    { style: "ER00690Y", name: "Three-Stone Cluster Studs", carats: "2.21", metal: yellow },
    { style: "ER00587", name: "Circle Chandelier Earrings", carats: "8.94", metal: white },
    { style: "ER00702W", name: "Emerald-Cut Hoops", carats: "3.72", metal: white },
  ] },
  { id: "necklaces", title: "Necklaces", pieces: [
    { style: "NK00225Y", name: "Three-Stone Cluster Pendant", carats: "2.56", metal: yellow },
    { style: "PD00183W", name: "Pear Cross Pendant", carats: "3.03", metal: white },
    { style: "NK00164Y", name: "Diamond Drop Necklace", carats: "2.86", metal: yellow },
    { style: "NK00316W", name: "Diamond Line Necklace", carats: "20.61", metal: white },
  ] },
  { id: "bracelets", title: "Bracelets", pieces: [
    { style: "BR00209BW", name: "Mixed-Shape Bracelet", carats: "11.38", metal: white },
    { style: "BR00263W", name: "Double-Row Bracelet", carats: "16.92", metal: white },
    { style: "BR00221W", name: "Marquise Line Bracelet", carats: "4.41", metal: white },
    { style: "BR00160W", name: "Pear Tennis Bracelet", carats: "10.59", metal: white },
  ] },
];

export const photoOf = (p: PreviewPiece) => `/media/catalogue/${p.style.toLowerCase()}.jpg`;
export const lockedPhotos = (type: string) => [1, 2, 3, 4].map((n) => `/media/catalogue/locked-${type}-${n}.jpg`);
