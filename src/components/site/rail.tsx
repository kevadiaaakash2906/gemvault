"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/**
 * A horizontal row of cards that scrolls sideways: swipe on touch screens, arrow buttons on wider ones.
 * Cards snap into place. The arrows grey out at either end, and the row works as a plain scroller without scripts.
 */
export function Rail({ label, children }: { label: string; children: ReactNode }) {
  const ref = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const move = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    const card = el.querySelector("li");
    const step = card ? card.getBoundingClientRect().width + 20 : el.clientWidth * 0.8;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * step, behavior: reduce ? "auto" : "smooth" });
  };

  const arrow = "flex size-11 items-center justify-center rounded-full border border-noir/15 bg-white text-noir transition-colors hover:border-noir hover:bg-noir hover:text-white disabled:pointer-events-none disabled:opacity-30";

  return (
    <div className="relative" role="region" aria-roledescription="carousel" aria-label={label}>
      <ul ref={ref} className="rail -mx-5 flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-px-5 px-5 pb-2 sm:-mx-6 sm:scroll-px-6 sm:px-6">
        {children}
      </ul>
      <div className="mt-6 hidden justify-end gap-2 sm:flex">
        <button type="button" className={arrow} onClick={() => move(-1)} disabled={edge.start} aria-label="Previous">
          <ChevronLeft className="size-5" aria-hidden />
        </button>
        <button type="button" className={arrow} onClick={() => move(1)} disabled={edge.end} aria-label="Next">
          <ChevronRight className="size-5" aria-hidden />
        </button>
      </div>
    </div>
  );
}
