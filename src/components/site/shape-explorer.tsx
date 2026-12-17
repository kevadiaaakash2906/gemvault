"use client";

import { useEffect, useState } from "react";
import { GemMark } from "@/components/gem-mark";
import { SHAPE_NAMES, ShapeIcon, type ShapeName } from "./shape-icon";
import { Sparkles } from "./sparkles";

export const SHAPE_NOTES: Record<ShapeName, { note: string; bestFor: string }> = {
  Round: { note: "The classic brilliant cut, faceted to return the most sparkle of any shape.", bestFor: "Solitaires, studs, tennis bracelets" },
  Oval: { note: "An elongated brilliant that looks larger for its carat weight and slims the finger.", bestFor: "Engagement rings, pendants" },
  Pear: { note: "A teardrop that blends the round and the marquise, with one soft end and one point.", bestFor: "Drop earrings, pendants" },
  Marquise: { note: "A long, pointed shape with the biggest face-up look for its weight.", bestFor: "Statement rings, cluster designs" },
  Emerald: { note: "A step cut with long, open facets that give clean flashes of light instead of sparkle.", bestFor: "Cocktail rings, rivieras" },
  Radiant: { note: "A cut-cornered rectangle with brilliant faceting, for a crisp outline with lots of fire.", bestFor: "Engagement rings, eternity bands" },
  Cushion: { note: "A square with softly rounded corners and pillowy facets, loved for its vintage feel.", bestFor: "Halo rings, bridal" },
  Princess: { note: "A sharp-cornered square brilliant with a modern, geometric look.", bestFor: "Studs, channel-set bands" },
  Heart: { note: "The romantic shape, at its best in sizes large enough to show its outline clearly.", bestFor: "Pendants, gifting pieces" },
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
      <div className="relative flex min-h-80 items-center justify-center overflow-hidden rounded-2xl bg-forest p-8 text-ivory shadow-[0_30px_60px_-30px_rgba(11,37,28,0.7)]">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(176,141,60,0.35),transparent_60%)]" aria-hidden />
        <GemMark className="spin-slow pointer-events-none absolute left-1/2 top-[40%] size-[22rem] -translate-x-1/2 -translate-y-1/2 text-gold/15" />
        <Sparkles />
        <div key={active} className="shape-pop relative flex flex-col items-center text-center" aria-live={auto ? "off" : "polite"}>
          <ShapeIcon shape={active} className="size-32 text-gold-soft drop-shadow-[0_0_18px_rgba(228,211,163,0.45)] sm:size-40" />
          <h3 className="mt-5 font-display text-3xl">{active}</h3>
          <p className="mt-2 max-w-xs text-ivory/80">{info.note}</p>
          <p className="mt-4 text-xs font-semibold uppercase tracking-[0.2em] text-gold-soft">Best for</p>
          <p className="mt-1 text-sm text-ivory/90">{info.bestFor}</p>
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
                className={`group flex h-full min-h-28 w-full flex-col items-center justify-center gap-2 rounded-xl border p-3 text-sm font-medium transition-all duration-300 ${
                  on
                    ? "border-gold bg-white text-forest shadow-[0_12px_30px_-14px_rgba(125,95,28,0.6)]"
                    : "border-gold-soft/70 bg-white/60 text-charcoal hover:-translate-y-0.5 hover:border-gold hover:bg-white"
                }`}
              >
                <span
                  className={`flex size-14 items-center justify-center rounded-full border transition-colors duration-300 ${
                    on ? "border-gold bg-forest text-gold-soft" : "border-gold-soft bg-white text-forest group-hover:text-gold-deep"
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
