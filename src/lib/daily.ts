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
