"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";

export type ShowcaseItem = { name: string; detail: string; image: string; href: string };

const HOLD_MS = 4500;
/** How quickly the pieces settle: about two thirds of the way in this time, so a turn takes near 0.8 seconds. */
const SETTLE_MS = 190;

/** A piece's place on the turntable: `d` is how many places it is from the middle (-1 is the next one to the left). */
function place(d: number): CSSProperties {
  const a = Math.abs(d), side = Math.max(-1, Math.min(1, d));
  return {
    transform: `translateX(${(side * 64 + (d - side) * 34).toFixed(2)}%) translateZ(${(-150 * Math.min(a, 3)).toFixed(1)}px) rotateY(${(side * -42).toFixed(2)}deg)`,
    opacity: Math.max(0, Math.min(1, 2.9 - a)),
    zIndex: 20 - Math.round(a * 4),
    visibility: a > 2.9 ? "hidden" : "visible",
  };
}

/**
 * The featured designs on a turntable: one piece faces the visitor and its neighbours turn away on each side, round and
 * round without an end. Swipe or drag it, use the arrows, or tap a neighbour. It moves on by itself while on screen,
 * and stops for a pointer, for keyboard focus, for the pause button and for people who ask for reduced motion.
 */
export function Showcase({ items, label }: { items: ShowcaseItem[]; label: string }) {
  const n = items.length;
  const [target, setTarget] = useState(0);          // counts on past the end; the piece is target modulo n
  const [isPaused, setPaused] = useState(false);    // the button
  const [isHeld, setHeld] = useState(false);        // a pointer or the keyboard is on it
  const [isSeen, setSeen] = useState(false);
  const [canMove, setCanMove] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLLIElement | null)[]>([]);
  const motion = useRef({ pos: 0, goal: 0, frame: 0, last: 0 });
  const drag = useRef<{ x: number; from: number; moved: boolean; vx: number; t: number } | null>(null);
  const draggedAt = useRef(-1000);   // the click a browser sends right after a drag is not a tap
  const current = ((target % n) + n) % n;

  const offset = useCallback((i: number, pos: number) => {
    const d = (((i - pos) % n) + n) % n;
    return d > n / 2 ? d - n : d;
  }, [n]);
  const draw = useCallback(() => {
    cards.current.forEach((el, i) => {
      if (!el) return;
      const d = offset(i, motion.current.pos);
      Object.assign(el.style, place(d));
      el.style.setProperty("--shade", String(Math.min(0.6, Math.abs(d) * 0.45)));
    });
  }, [offset]);

  // One moving position that always heads for the goal from wherever it is, so a turn can be caught or changed halfway.
  const run = useCallback(() => {
    const m = motion.current;
    cancelAnimationFrame(m.frame);
    m.last = performance.now();
    const step = (now: number) => {
      m.pos += (m.goal - m.pos) * (1 - Math.exp(-Math.min(50, now - m.last) / SETTLE_MS));
      m.last = now;
      if (Math.abs(m.goal - m.pos) < 0.001) m.pos = m.goal;
      draw();
      if (m.pos !== m.goal) m.frame = requestAnimationFrame(step);
    };
    m.frame = requestAnimationFrame(step);
  }, [draw]);

  const goTo = useCallback((next: number) => {
    const m = motion.current;
    m.goal = next;
    setTarget(next);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { m.pos = next; draw(); } else run();
  }, [draw, run]);

  useEffect(() => {
    const m = motion.current;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const read = () => setCanMove(!mq.matches);
    read();
    mq.addEventListener("change", read);
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.5 });
    if (root.current) io.observe(root.current);
    return () => { mq.removeEventListener("change", read); io.disconnect(); cancelAnimationFrame(m.frame); };
  }, []);

  const isPlaying = canMove && isSeen && !isPaused && !isHeld;
  useEffect(() => {
    if (!isPlaying) return;
    const t = setTimeout(() => goTo(target + 1), HOLD_MS);
    return () => clearTimeout(t);
  }, [isPlaying, target, goTo]);

  const down = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    cancelAnimationFrame(motion.current.frame);
    drag.current = { x: e.clientX, from: motion.current.pos, moved: false, vx: 0, t: e.timeStamp };
    setHeld(true);
  };
  const move = (e: React.PointerEvent<HTMLUListElement>) => {
    const g = drag.current;
    if (!g) return;
    const dx = e.clientX - g.x;
    if (!g.moved && Math.abs(dx) < 6) return;
    if (!g.moved) { g.moved = true; e.currentTarget.setPointerCapture(e.pointerId); }
    const width = (cards.current[0]?.offsetWidth ?? 300) * 0.7;
    const pos = g.from - dx / width;
    g.vx = (pos - motion.current.pos) / Math.max(1, e.timeStamp - g.t);
    g.t = e.timeStamp;
    motion.current.pos = pos;
    draw();
  };
  const up = (e: React.PointerEvent) => {
    const g = drag.current;
    if (!g) return;
    drag.current = null;
    if (e.pointerType !== "mouse") setHeld(false);
    // A quick flick carries on to the next piece even when the finger only moved a little.
    if (g.moved) draggedAt.current = e.timeStamp;
    goTo(g.moved ? Math.round(motion.current.pos + Math.max(-0.6, Math.min(0.6, g.vx * 160))) : motion.current.goal);
  };

  const round = "flex size-11 items-center justify-center rounded-full border border-noir/15 bg-white text-noir transition-colors hover:border-noir hover:bg-noir hover:text-white";
  const item = items[current];

  return (
    <div ref={root} role="region" aria-roledescription="carousel" aria-label={label}
      onPointerEnter={(e) => { if (e.pointerType === "mouse") setHeld(true); }}
      onPointerLeave={(e) => { if (e.pointerType === "mouse" && !drag.current) setHeld(false); }}
      onFocus={(e) => { if (e.target.matches(":focus-visible")) setHeld(true); }}
      onBlur={() => setHeld(false)}>
      <ul className="showcase relative mx-auto aspect-square w-[72%] max-w-[26rem] cursor-grab touch-pan-y select-none active:cursor-grabbing"
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        {items.map((p, i) => {
          const d = offset(i, 0);
          return (
            <li key={p.name} ref={(el) => { cards.current[i] = el; }} style={{ ...place(d), "--shade": Math.min(0.6, Math.abs(d) * 0.45) } as CSSProperties}
              className="absolute inset-0 overflow-hidden bg-noir outline outline-1 outline-transparent will-change-transform" aria-hidden={i !== current}
              onClick={(e) => { if (i !== current && e.timeStamp - draggedAt.current >= 300) goTo(target + Math.round(offset(i, target))); }}>
              <Image src={p.image} alt="" fill sizes="(min-width: 640px) 26rem, 72vw" draggable={false} className="object-cover" />
              <span className="absolute inset-0 bg-noir opacity-[var(--shade)]" aria-hidden />
              {/* A single glint crosses the piece as it arrives in the middle. */}
              {i === current && target !== 0 && <span key={target} className="showcase-glint" aria-hidden />}
              {/* Only the piece in the middle is a link: the page opens the sign-in window for any click on one. */}
              {i === current && <Link href={p.href} draggable={false} aria-label={`${p.name}. ${p.detail}. Sign in for trade price`} className="absolute inset-0" />}
            </li>
          );
        })}
      </ul>

      <div className="mx-auto mt-8 flex max-w-xl items-center justify-between gap-4">
        <button type="button" className={round} onClick={() => goTo(target - 1)} aria-label="Previous design"><ChevronLeft className="size-5" aria-hidden /></button>
        <div key={current} className="min-h-36 min-w-0 sm:min-h-24 flex-1 text-center" aria-live={isPlaying ? "off" : "polite"}>
          <h3 className="rise font-display text-2xl font-medium leading-snug [animation-duration:600ms] sm:text-3xl">{item.name}</h3>
          <p className="rise mt-1 text-sm font-light text-mauve [--d:70ms] [animation-duration:600ms]">{item.detail}</p>
          <p className="rise mt-2 text-xs uppercase tracking-[0.14em] text-rose-deep [--d:140ms] [animation-duration:600ms]" aria-hidden>Sign in for trade price</p>
        </div>
        <button type="button" className={round} onClick={() => goTo(target + 1)} aria-label="Next design"><ChevronRight className="size-5" aria-hidden /></button>
      </div>

      <div className="mt-4 flex items-center justify-center gap-3 text-xs tabular-nums text-mauve">
        <span>{current + 1}</span>
        {/* Fills while the piece is shown, then the next one comes. */}
        <span className="h-px w-24 overflow-hidden bg-noir/15" aria-hidden>
          {isPlaying && <span key={target} className="block h-full origin-left bg-noir" style={{ animation: `dot-fill ${HOLD_MS}ms linear both` }} />}
        </span>
        <span aria-label={`of ${n}`}>{n}</span>
        {canMove && (
          <button type="button" onClick={() => setPaused(!isPaused)} aria-label={isPaused ? "Play the designs" : "Pause the designs"} className="-my-3 flex size-11 items-center justify-center hover:text-noir">
            {isPaused ? <Play className="size-4" aria-hidden /> : <Pause className="size-4" aria-hidden />}
          </button>
        )}
      </div>
    </div>
  );
}
