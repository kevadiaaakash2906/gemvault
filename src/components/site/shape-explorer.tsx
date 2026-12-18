"use client";

import { useEffect, useState } from "react";
import { SHAPE_NAMES, ShapeIcon, type ShapeName } from "./shape-icon";
import { Sparkles } from "./sparkles";

export const SHAPE_NOTES: Record<ShapeName, { note: string; bestFor: string }> = {
  Round: { note: "The classic brilliant cut, faceted to return the most sparkle of any shape.", bestFor: "Solitaires, studs, tennis bracelets" },
  Oval: { note: "An elongated brilliant that looks larger for its carat weight and slims the finger.", bestFor: "Solitaire rings, necklaces" },
  Pear: { note: "A teardrop that blends the round and the marquise, with one soft end and one point.", bestFor: "Drop earrings, necklaces" },
  Marquise: { note: "A long, pointed shape with the biggest face-up look for its weight.", bestFor: "Statement rings, cluster designs" },
  Emerald: { note: "A step cut with long, open facets that give clean flashes of light instead of sparkle.", bestFor: "Cocktail rings, rivieras" },
  Radiant: { note: "A cut-cornered rectangle with brilliant faceting, for a crisp outline with lots of fire.", bestFor: "Statement rings, eternity bands" },
  Cushion: { note: "A square with softly rounded corners and pillowy facets, loved for its vintage feel.", bestFor: "Halo rings, vintage-style pieces" },
  Princess: { note: "A sharp-cornered square brilliant with a modern, geometric look.", bestFor: "Studs, channel-set bands" },
  Heart: { note: "The romantic shape, at its best in sizes large enough to show its outline clearly.", bestFor: "Necklaces, gifting pieces" },
};

/** Pick a diamond shape to see it large with a short note. Cycles on its own until someone hovers, focuses or picks a shape. */
export function ShapeExplorer() {
  const [active, setActive] = useState<ShapeName>("Round");
  const [auto, setAuto] = useState(true);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!auto || paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      setActive((s) => SHAPE_NAMES[(SHAPE_NAMES.indexOf(s) + 1) % SHAPE_NAMES.length]);
    }, 3200);
    return () => window.clearInterval(id);
  }, [auto, paused]);

  const pick = (s: ShapeName) => {
    setAuto(false);
    setActive(s);
  };
  const info = SHAPE_NOTES[active];

  return (
    <div
      className="mt-10 grid items-stretch gap-6 lg:grid-cols-[1fr_1.15fr]"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setAuto(false)}
    >
      <div className="relative flex min-h-80 items-center justify-center overflow-hidden rounded-3xl bg-noir p-8 text-white shadow-[0_40px_80px_-40px_rgba(58,20,38,0.8)]">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_38%,rgba(214,150,128,0.45),transparent_62%)]" aria-hidden />
        <div className="spin-slow pointer-events-none absolute left-1/2 top-[40%] size-[20rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-rose-soft/25" aria-hidden />
        <Sparkles className="text-white/80" />
        <div key={active} className="shape-pop relative flex flex-col items-center text-center" aria-live={auto ? "off" : "polite"}>
          <ShapeIcon shape={active} className="size-32 text-rose-soft drop-shadow-[0_0_22px_rgba(240,207,194,0.6)] sm:size-40" />
          <h3 className="mt-5 font-display text-4xl font-light">{active}</h3>
          <p className="mt-2 max-w-xs font-light text-white/80">{info.note}</p>
          <p className="mt-4 text-xs font-semibold uppercase tracking-[0.28em] text-rose-soft">Best for</p>
          <p className="mt-1 text-sm text-white/90">{info.bestFor}</p>
        </div>
      </div>

      <ul className="grid grid-cols-3 gap-3 sm:gap-4">
        {SHAPE_NAMES.map((s) => {
          const on = s === active;
          return (
            <li key={s}>
              <button
                type="button"
                onClick={() => pick(s)}
                aria-pressed={on}
                className={`group flex h-full min-h-28 w-full flex-col items-center justify-center gap-2 rounded-2xl border p-3 text-sm font-medium transition-all duration-300 ${
                  on
                    ? "border-rose bg-white text-noir shadow-[0_16px_34px_-16px_rgba(154,90,71,0.7)]"
                    : "border-rose-soft bg-white/60 text-noir/80 hover:-translate-y-1 hover:border-rose hover:bg-white"
                }`}
              >
                <span
                  className={`flex size-14 items-center justify-center rounded-full border transition-colors duration-300 ${
                    on ? "border-rose bg-noir text-rose-soft" : "border-rose-soft bg-white text-rose-deep group-hover:text-rose"
                  }`}
                >
                  <ShapeIcon shape={s} className={`size-8 transition-transform duration-500 ${on ? "rotate-[360deg]" : "group-hover:scale-110"}`} />
                </span>
                {s}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
