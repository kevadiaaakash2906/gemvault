"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Melt } from "@/components/site/melt";
import { SHAPES } from "@/lib/shapes";

/** Every diamond shape at once; tapping one melts in a piece made with it, what it is best for, and the way to ask for it. */
export function ShapePicker({ askHref, buttonClass }: { askHref: string; buttonClass: string }) {
  const [current, setCurrent] = useState(0);
  const shape = SHAPES[current];
  return (
    <>
      {/* In two centred rows (one from lg), so nobody has to scroll sideways to find theirs. */}
      <ul className="mt-10 flex flex-wrap justify-center gap-y-6 sm:gap-y-8 lg:flex-nowrap" aria-label="Diamond shapes">
        {SHAPES.map(({ name }, i) => (
          <li key={name} className="w-1/5 lg:w-auto lg:flex-1">
            <button type="button" aria-pressed={i === current} onClick={() => setCurrent(i)} className="group flex w-full flex-col items-center gap-2 sm:gap-3">
              <span className="relative aspect-square w-[88%] max-w-28 rounded-full border border-noir/10 bg-champagne transition-all duration-500 group-hover:border-rose group-hover:bg-blush group-aria-pressed:border-noir group-aria-pressed:bg-blush">
                {/* Square stones fill their box, so they sit a little smaller to look the same size as the others. */}
                <Image src={`/media/shapes/${name.toLowerCase()}.webp`} alt="" width={160} height={160} className={`${name === "Princess" || name === "Cushion" ? "size-[57%]" : "size-[65%]"} absolute inset-0 m-auto object-contain transition-transform duration-500 group-hover:scale-110 group-aria-pressed:scale-110`} />
              </span>
              <span className="border-b border-transparent pb-0.5 text-[0.625rem] uppercase tracking-[0.04em] transition-colors group-aria-pressed:border-noir sm:text-xs sm:tracking-[0.14em]">{name}</span>
            </button>
          </li>
        ))}
      </ul>

      <div className="mt-10 grid gap-6 md:grid-cols-2 md:items-center md:gap-14">
        <div className="relative aspect-[5/4] overflow-hidden bg-black">
          <Melt photos={SHAPES.map((s) => ({ ...s.photo, isStone: s.isStone }))} current={current} sizes="(min-width: 768px) 38rem, 100vw" loadAll />
        </div>
        {/* As tall as the longest text, so the page below never moves when another shape is tapped. */}
        <div className="grid" aria-live="polite">
          {SHAPES.map((s, i) => (
            <div key={s.name} className={`col-start-1 row-start-1 ${i === current ? "" : "invisible"}`}>
              <div key={i === current ? "on" : "off"} className={i === current ? "rise [animation-duration:600ms]" : ""}>
                <h3 className="font-display text-3xl font-light sm:text-5xl">{s.name}</h3>
                <p className="mt-3 max-w-md font-light text-mauve sm:text-lg">{s.note}</p>
                <p className="mt-4 text-sm"><span className="font-light text-mauve">Best for:</span> {s.bestFor}</p>
              </div>
            </div>
          ))}
          <div className="mt-6"><Link href={`${askHref}${encodeURIComponent(`${shape.name} cut`)}`} className={buttonClass}>Ask for {shape.name.toLowerCase()} cuts</Link></div>
        </div>
      </div>
    </>
  );
}
