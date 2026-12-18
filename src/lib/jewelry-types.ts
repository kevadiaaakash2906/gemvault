/**
 * The jewellery types offered everywhere a piece's type is chosen. To sell a new kind of piece later
 * (for example pendants), add it here.
 */
export const JEWELRY_TYPES = ["Ring", "Earring", "Necklace", "Bracelet"] as const;

/** A saved type in the list's spelling ("necklace" → "Necklace"); an unknown or empty value is kept as it is. */
export function normalizeJewelryType(value: string | null | undefined): string {
  const v = (value ?? "").trim();
  return JEWELRY_TYPES.find((t) => t.toLowerCase() === v.toLowerCase()) ?? v;
}
