"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Melt } from "@/components/site/melt";
import { BANNERS, ETERNITY } from "@/lib/site-media";

const PHOTOS = [BANNERS.eternity, ...ETERNITY];

/** Eternity rings: one large picture, and the four cuts to choose from. It starts on the moving close-up; tapping a cut melts that ring in. */
export function EternityPicker({ askHref }: { askHref: string }) {
  const [current, setCurrent] = useState(0);
  const cut = current ? ETERNITY[current - 1].name : null;
  const name = cut ? `${cut} eternity ring` : "Eternity ring";
  return (
    <div className="mt-10 grid gap-3 lg:grid-cols-2 lg:gap-5">
      <Link href={`${askHref}${encodeURIComponent(name)}`} aria-label={`${name}. Request access`} className="group relative block aspect-square overflow-hidden bg-black">
        <Melt photos={PHOTOS} current={current} sizes="(min-width: 1024px) 38rem, 100vw" loadAll />
        <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-5 pt-16 text-white sm:p-7 sm:pt-20" aria-live="polite">
          <span key={current} className="rise block [animation-duration:600ms]">
            <span className="block font-display text-2xl font-medium leading-snug sm:text-3xl">{cut ? name : "Choose your cut"}</span>
            <span className="mt-1 inline-flex items-center gap-2 text-sm font-light text-white/80">{cut ? "Ask for this ring" : "Or ask us about any ring"} <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" aria-hidden /></span>
          </span>
        </span>
      </Link>
      <ul className="grid grid-cols-4 gap-2 lg:grid-cols-2 lg:gap-5" aria-label="Eternity ring cuts">
        {ETERNITY.map((r, i) => (
          <li key={r.name}>
            <button type="button" aria-pressed={current === i + 1} onClick={() => setCurrent(i + 1)} className="group block w-full text-center lg:relative">
              <span className="relative block aspect-square overflow-hidden bg-black outline outline-1 outline-offset-2 outline-transparent transition-[outline-color] duration-300 group-aria-pressed:outline-noir">
                <Image src={r.image} alt="" fill sizes="(min-width: 1024px) 19rem, 25vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
              </span>
              <span className="mt-2 block text-sm lg:absolute lg:inset-x-0 lg:bottom-0 lg:bg-gradient-to-t lg:from-black/70 lg:to-transparent lg:p-5 lg:pt-12 lg:text-left lg:font-display lg:text-2xl lg:leading-none lg:text-white">{r.name}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
