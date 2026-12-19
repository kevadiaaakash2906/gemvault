"use client";

import { useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { ArrowRight, Pause, Play } from "lucide-react";
import { Jewel, type JewelKind, type Metal } from "./jewels";
import { MediaFrame } from "./media-frame";
import { HERO_MEDIA, hasMedia } from "@/lib/site-media";
import { Sparkles } from "./sparkles";

type Slide = { kind: JewelKind; metal: Metal; bg: string; eyebrow: string; lead: string; accent: string; text: string };

const SLIDES: Slide[] = [
  {
    kind: "ring",
    metal: "rose",
    bg: "hero-bg-rose",
    eyebrow: "Fine diamond jewellery for the trade",
    lead: "Diamonds that",
    accent: "catch every light.",
    text: "Rings, earrings, necklaces and bracelets, made by us and ready for your counter. Browse our live stock with every shape, carat weight and price.",
  },
  {
    kind: "earrings",
    metal: "gold",
    bg: "hero-bg-wine",
    eyebrow: "Earrings · Studs · Drops",
    lead: "Made to be",
    accent: "noticed.",
    text: "From everyday diamond studs to statement drops, in yellow, white and rose gold.",
  },
  {
    kind: "necklace",
    metal: "white",
    bg: "hero-bg-night",
    eyebrow: "Necklaces · Bracelets",
    lead: "Crafted by hand,",
    accent: "checked by eye.",
    text: "Every piece is inspected before it goes into stock, so what you see in the catalogue is what you receive.",
  },
];

const d = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

/**
 * The opening slideshow. Slides fade and zoom between each other; the next slide comes when the
 * gold bar under the current dot fills, so hovering, focusing or pressing pause holds it in place.
 * With reduced motion the bar never runs, so the slides only change when someone picks one.
 */
export function HeroSlides() {
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);
  const startX = useRef<number | null>(null);
  const go = (n: number) => setActive((n + SLIDES.length) % SLIDES.length);

  return (
    <div
      className="hero relative min-h-[100svh] overflow-hidden text-white"
      data-paused={playing ? undefined : ""}
      data-sparkle-trail
      role="region"
      aria-roledescription="carousel"
      aria-label="Featured jewellery"
      onPointerDown={(e) => { startX.current = e.clientX; }}
      onPointerUp={(e) => {
        if (startX.current === null) return;
        const dx = e.clientX - startX.current;
        startX.current = null;
        if (Math.abs(dx) > 60) go(active + (dx < 0 ? 1 : -1));
      }}
    >
      {SLIDES.map((s, i) => {
        const on = i === active;
        const Heading = i === 0 ? "h1" : "h2";
        return (
          <div
            key={s.kind}
            className={`slide absolute inset-0 ${s.bg} ${on ? "is-active" : ""}`}
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${SLIDES.length}`}
            aria-hidden={on ? undefined : true}
            inert={!on}
          >
            <Sparkles className="text-white/80" />
            <div className="hero-fade relative mx-auto grid min-h-[100svh] max-w-6xl items-center gap-6 px-5 pb-32 pt-28 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:gap-10 lg:pb-24">
              <div className="slide-text order-2 text-center lg:order-1 lg:text-left">
                <p className="text-[0.7rem] font-medium uppercase tracking-[0.32em] text-rose-soft" style={d(150)}>{s.eyebrow}</p>
                <Heading className="mt-5 font-display text-5xl font-light leading-[1.02] sm:text-6xl lg:text-7xl" style={d(300)}>
                  {s.lead} <em className="rose-text block font-normal">{s.accent}</em>
                </Heading>
                <p className="mx-auto mt-6 max-w-md text-base font-light text-white/80 sm:text-lg lg:mx-0" style={d(450)}>{s.text}</p>
                <div className="mt-9 flex flex-wrap justify-center gap-3 lg:justify-start" style={d(600)}>
                  <Link href="/register" className="btn-lux shine bg-white text-noir hover:bg-blush">
                    Request trade access <ArrowRight className="size-4" aria-hidden />
                  </Link>
                  <Link href="/login" className="btn-lux shine border border-white/40 text-white hover:border-white hover:bg-white/10">Sign in</Link>
                </div>
              </div>
              <div className="order-1 flex justify-center lg:order-2">
                <div className="relative w-56 sm:w-72 lg:w-[26rem]">
                  <div className="halo pointer-events-none absolute inset-[-20%] rounded-full" aria-hidden />
                  <div className="slide-art">
                    <div className="float">
                      {hasMedia(HERO_MEDIA[i]) ? (
                        <div className="aspect-square overflow-hidden rounded-[2rem] border border-white/15 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.6)]">
                          <MediaFrame media={HERO_MEDIA[i]} eager={i === 0} />
                        </div>
                      ) : (
                        <Jewel kind={s.kind} metal={s.metal} className="w-full drop-shadow-[0_30px_50px_rgba(0,0,0,0.45)]" />
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })}

      <div className="absolute inset-x-0 bottom-8 z-10 mx-auto flex max-w-6xl items-center justify-center gap-4 px-5 sm:px-6 lg:justify-start">
        <div className="flex items-center gap-3">
          {SLIDES.map((s, i) => (
            <button
              key={s.kind}
              type="button"
              onClick={() => go(i)}
              aria-label={`Show slide ${i + 1}`}
              aria-current={i === active ? "true" : undefined}
              className={`dot group flex min-h-11 items-center ${i === active ? "is-active" : ""}`}
            >
              <span className="relative block h-0.5 w-10 overflow-hidden rounded-full bg-white/30 transition-all duration-500 group-hover:bg-white/60 sm:w-14">
                <span className="dot-fill absolute inset-0 origin-left rounded-full bg-rose-soft" onAnimationEnd={() => go(active + 1)} />
              </span>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          className="flex size-11 items-center justify-center rounded-full border border-white/30 text-white/80 transition-colors hover:border-white hover:text-white"
          aria-label={playing ? "Pause the slideshow" : "Play the slideshow"}
        >
          {playing ? <Pause className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}
        </button>
      </div>

      <a href="#collections" className="scroll-cue absolute bottom-8 right-6 z-10 hidden flex-col items-center gap-2 text-[0.65rem] uppercase tracking-[0.3em] text-white/70 hover:text-white lg:flex">
        Scroll
        <span className="relative block h-12 w-px overflow-hidden bg-white/25"><span className="scroll-cue-dot absolute inset-x-0 top-0 h-4 bg-white" /></span>
      </a>
    </div>
  );
}
