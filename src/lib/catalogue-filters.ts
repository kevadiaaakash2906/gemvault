/** Catalogue filters shared by the buyer catalogue, share links and the staff inventory. Pure, so they are easy to test. */
import { matchText } from "@/lib/order-search";
import { shapeGroup } from "@/lib/diamond-shapes";
import { JEWELRY_TYPES } from "@/lib/jewelry-types";

export type Filterable = {
  title: string; styleNo?: string; type: string | null; shapes: string[]; count: number;
  ctMin: number | null; ctMax: number | null; added: string | null; price?: number | null;
};

export type CatalogueFilter = {
  q?: string; type?: string;
  /** A plain shape such as "Oval": matches every style of it (Oval East/West, Oval Bezel North/South, …). */
  shape?: string;
  ctMin?: number | null; ctMax?: number | null;
  priceMin?: number | null; priceMax?: number | null;
  /** Only designs added within this many days. */
  newDays?: number | null;
};

/** The plain shapes to offer in a shape filter, one per shape however many styles of it there are. */
export function shapeOptions(items: Pick<Filterable, "shapes">[]): string[] {
  return [...new Set(items.flatMap((i) => i.shapes.map(shapeGroup)).filter(Boolean))].sort();
}

/** The jewellery types in the order the website shows them (rings first); any other type follows in A to Z order. */
export function typesInOrder(items: Pick<Filterable, "type">[]): string[] {
  const rank = (t: string) => { const n = (JEWELRY_TYPES as readonly string[]).indexOf(t); return n < 0 ? JEWELRY_TYPES.length : n; };
  return [...new Set(items.map((i) => i.type).filter((t): t is string => !!t))].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}

/** The designs under one heading per type, keeping their order inside each. Designs without a type come last. */
export function groupByType<T extends Pick<Filterable, "type">>(items: T[]): { title: string; items: T[] }[] {
  const groups = typesInOrder(items).map((t) => ({ title: `${t}s`, items: items.filter((i) => i.type === t) }));
  const rest = items.filter((i) => !i.type);
  return rest.length ? [...groups, { title: "More pieces", items: rest }] : groups;
}

/** Days a design counts as "New" in the catalogue (the "New this week" filter uses the same window). */
export const NEW_DAYS = 7;

/** Whole days between a yyyy-mm-dd date and today (0 = today). Null when there is no date. */
export function daysSince(added: string | null, today: Date = new Date()): number | null {
  if (!added || !/^\d{4}-\d{2}-\d{2}/.test(added)) return null;
  const a = Date.UTC(Number(added.slice(0, 4)), Number(added.slice(5, 7)) - 1, Number(added.slice(8, 10)));
  const t = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  return Math.floor((t - a) / 86_400_000);
}

export function isNew(added: string | null, today: Date = new Date(), days = NEW_DAYS): boolean {
  const d = daysSince(added, today);
  return d !== null && d >= 0 && d < days;
}

/** A number typed into a filter box, or null when it is empty or not a positive number. */
export function parseBound(v: string): number | null {
  const s = v.trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export function filterCatalogue<T extends Filterable>(items: T[], f: CatalogueFilter, today: Date = new Date()): T[] {
  const { ctMin = null, ctMax = null, priceMin = null, priceMax = null, newDays = null } = f;
  return items.filter((i) => {
    if (f.type && i.type !== f.type) return false;
    if (f.shape && !i.shapes.some((s) => s === f.shape || shapeGroup(s) === f.shape)) return false;
    if (f.q && !matchText([i.title, i.styleNo, i.type, ...i.shapes], f.q)) return false;
    // A design's carat weight is a range: it matches when the range overlaps the one asked for.
    if (ctMin !== null || ctMax !== null) {
      const lo = i.ctMin ?? i.ctMax;
      const hi = i.ctMax ?? i.ctMin;
      if (lo === null || hi === null) return false;
      if (ctMin !== null && hi < ctMin) return false;
      if (ctMax !== null && lo > ctMax) return false;
    }
    if (priceMin !== null || priceMax !== null) {
      if (i.price == null) return false;
      if (priceMin !== null && i.price < priceMin) return false;
      if (priceMax !== null && i.price > priceMax) return false;
    }
    if (newDays !== null) {
      const age = daysSince(i.added, today);
      if (age === null || age < 0 || age >= newDays) return false;
    }
    return true;
  });
}

/**
 * Designs that pass every other filter but have no shape recorded, so picking a shape doesn't hide them unseen.
 * Empty when no shape is picked.
 */
export function shapeNotListed<T extends Filterable>(items: T[], f: CatalogueFilter, today: Date = new Date()): T[] {
  return f.shape ? filterCatalogue(items.filter((i) => !i.shapes.some((s) => s.trim())), { ...f, shape: "" }, today) : [];
}
