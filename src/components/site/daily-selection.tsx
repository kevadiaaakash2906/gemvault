"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { LoopVideo } from "@/components/site/loop-video";
import { dayNumber, PER_DAY, piecesFor } from "@/lib/daily";

const HOLD_MS = 2000;

/** Looks at the date again each minute and when the visitor comes back to the tab, so a page left open changes too. */
function watchDay(changed: () => void) {
  const t = setInterval(changed, 60_000);
  document.addEventListener("visibilitychange", changed);
  return () => { clearInterval(t); document.removeEventListener("visibilitychange", changed); };
}

/**
 * Ten pieces that change every day: one large photo, and all ten to choose from (small photos on phones, names beside
 * the photo on computers). The photo melts from piece to piece by itself until the visitor picks one, and waits under a
 * pointer or keyboard focus. The page is built ahead of time, so the date and that day's pieces are filled in by the
 * visitor's browser; the section is far down the page and keeps its size while that happens.
 */
export function DailySelection({ askHref }: { askHref: string }) {
  const day = useSyncExternalStore(watchDay, () => dayNumber(new Date()), () => -1);
  return <Selection key={day} day={day} askHref={askHref} />;
}

function Selection({ day, askHref }: { day: number; askHref: string }) {
  const pieces = piecesFor(Math.max(0, day));
  const [current, setCurrent] = useState(0);
  const [isPicked, setPicked] = useState(false);
  const [isHeld, setHeld] = useState(false);
  const [isSeen, setSeen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.4 });
    if (root.current) io.observe(root.current);
    return () => io.disconnect();
  }, []);

  const isPlaying = day >= 0 && isSeen && !isPicked && !isHeld;
  useEffect(() => {
    if (!isPlaying || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => setCurrent((c) => (c + 1) % PER_DAY), HOLD_MS);
    return () => clearTimeout(t);
  }, [isPlaying, current]);

  const piece = pieces[current];
  const date = day < 0 ? " " : new Date(day * 86_400_000).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

  return (
    <div ref={root}
      onPointerEnter={(e) => { if (e.pointerType === "mouse") setHeld(true); }}
      onPointerLeave={() => setHeld(false)}
      onFocus={(e) => { if (e.target.matches(":focus-visible")) setHeld(true); }}
      onBlur={() => setHeld(false)}>
      <p className="min-h-4 text-xs uppercase tracking-[0.14em] text-rose-deep">{date}</p>
      <h2 className="mt-2 font-display text-4xl font-light leading-tight sm:text-5xl">Today&rsquo;s selection</h2>
      <p className="mt-3 font-light text-mauve sm:text-lg">Ten pieces, changed every day.</p>

      <div className={`mt-8 grid gap-3 transition-opacity duration-500 lg:mt-10 lg:grid-cols-2 lg:gap-14 ${day < 0 ? "opacity-0" : ""}`}>
        <Link href={`${askHref}${encodeURIComponent(piece.name)}`} aria-label={`${piece.name}. ${piece.detail}. Request access`}
          className="relative block aspect-square overflow-hidden bg-black">
          {day >= 0 && pieces.map((p, i) => {
            const isOn = i === current;
            // The next piece is fetched while this one shows, so it is ready to melt in.
            const isNear = isOn || i === (current + 1) % PER_DAY || i === (current + PER_DAY - 1) % PER_DAY;
            return (
              <span key={p.name} className="daily-photo absolute inset-0" data-on={isOn || undefined}>
                {isNear && <Image src={p.image} alt="" fill sizes="(min-width: 1024px) 38rem, 100vw" className="object-cover" />}
                {isOn && p.video && <LoopVideo src={p.video} poster={p.image} className="absolute inset-0 size-full object-cover" />}
              </span>
            );
          })}
          <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-5 pt-16 text-white sm:p-7 sm:pt-20" aria-live={isPlaying ? "off" : "polite"}>
            <span key={current} className="rise block [animation-duration:600ms]">
              <span className="block font-display text-2xl font-medium leading-snug sm:text-3xl">{piece.name}</span>
              <span className="mt-1 block text-sm font-light text-white/80">{piece.detail}</span>
            </span>
          </span>
        </Link>

        <ul className="grid grid-cols-5 gap-2 lg:flex lg:flex-col lg:gap-0" aria-label="Today's ten pieces">
          {pieces.map((p, i) => (
            <li key={p.name} className="lg:flex-1 lg:border-b lg:border-noir/10 lg:first:border-t">
              <button type="button" aria-pressed={i === current} aria-label={p.name} onClick={() => { setCurrent(i); setPicked(true); }}
                className="group relative block w-full lg:flex lg:h-full lg:min-h-12 lg:items-center lg:gap-4 lg:text-left">
                <span className="relative block aspect-square w-full overflow-hidden bg-black outline outline-1 outline-offset-2 outline-transparent transition-[outline-color] duration-300 group-aria-pressed:outline-noir lg:hidden">
                  <Image src={p.image} alt="" fill sizes="20vw" className="object-cover opacity-65 transition-opacity duration-300 group-hover:opacity-100 group-aria-pressed:opacity-100" />
                </span>
                <span className="hidden font-display text-2xl leading-none text-mauve transition-[color,translate] duration-300 group-hover:text-noir group-aria-pressed:translate-x-3 group-aria-pressed:text-noir lg:block">{p.name}</span>
                <span className="ml-auto hidden shrink-0 text-sm font-light text-mauve lg:block">{p.detail}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
