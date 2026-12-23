import { photoOf, PREVIEW } from "./preview-catalogue";
import { COLLECTION, type Visual } from "./site-media";

export type DailyPiece = { name: string; detail: string } & Visual;

export const PER_DAY = 10;

/**
 * Every piece the homepage's daily selection draws from. Moving and still pieces take turns, and the types are mixed,
 * so any ten in a row have some of each.
 */
export const DAILY_POOL: DailyPiece[] = (() => {
  const stills = [0, 1, 2, 3].flatMap((n) => PREVIEW.map(({ pieces }) => pieces[n])).map((p) => ({ name: p.name, detail: `${p.carats} ct · ${p.metal}`, image: photoOf(p) }));
  return stills.flatMap((p, i) => (COLLECTION[i] ? [COLLECTION[i], p] : [p]));
})();

/** The days since 1970 in the visitor's own time zone, so the selection changes at their midnight. */
export const dayNumber = (now: Date) => Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000);

/** The ten pieces for a day: each day carries on where the day before stopped, so two days in a row never share a piece. */
export const piecesFor = (day: number) => Array.from({ length: PER_DAY }, (_, i) => DAILY_POOL[(day * PER_DAY + i) % DAILY_POOL.length]);

/** A steady shuffle: the same key always gives the same number, whatever else is in the list. */
const shuffleOrder = (key: string) => { let h = 2166136261; for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
/** `n` in a row from the list, starting where the day before stopped. */
const turn = <T,>(list: T[], day: number, n: number) => Array.from({ length: Math.min(n, list.length) }, (_, i) => list[(day * n + i) % list.length]);

type Pickable = { key: string; type: string | null; count: number; madeToOrder?: boolean; imageUrl: string | null; media?: { thumb?: string | null }[] };
const MOST_IN_STOCK = 4;
/**
 * "Today's picks" in the buyer catalogue: ten designs with a picture. Up to four in stock come first, then made-to-order
 * designs that go round the jewellery types. There are few designs in stock and hundreds made to order, so taking both
 * keeps every day different.
 */
export function picksFor<T extends Pickable>(items: T[], day: number): T[] {
  const pool = items.filter((i) => i.imageUrl || i.media?.some((m) => m.thumb)).sort((a, b) => shuffleOrder(a.key) - shuffleOrder(b.key) || a.key.localeCompare(b.key));
  const ready = turn(pool.filter((i) => i.count > 0), day, MOST_IN_STOCK);
  const made = pool.filter((i) => i.count === 0 && i.madeToOrder);
  const types = [...new Set(made.map((i) => i.type))].sort();
  const each = Math.ceil((PER_DAY - ready.length) / Math.max(1, types.length));
  const byType = types.map((t) => turn(made.filter((i) => i.type === t), day, each));
  return [...ready, ...Array.from({ length: each }, (_, n) => byType.flatMap((g) => g.slice(n, n + 1))).flat()].slice(0, PER_DAY);
}
