"use client";

import Link from "next/link";
import { useState } from "react";
import { RingDrawing } from "@/components/site/ring-drawing";
import { RING_METALS, RING_SHAPES, RING_STYLES, ringName, type Ring, type RingShape } from "@/lib/ring";
import { whatsappLink } from "@/lib/site";

const legend = "text-sm text-mauve";
const choice = "transition-colors hover:border-rose has-checked:border-noir has-checked:bg-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-noir";

/** Pick a stone, a style and a metal; the drawing follows, and the request carries the ring in words. */
export function RingBuilder({ askHref, buttonClass }: { askHref: string; buttonClass: string }) {
  const [ring, setRing] = useState<Ring>({ shape: "Oval", style: "Halo", metal: "Yellow gold" });
  const name = ringName(ring);
  const wa = whatsappLink(`Hello, I would like a price for this ring: ${name}.`);
  return (
    <div className="lg:grid lg:grid-cols-2 lg:gap-x-16">
      <h2 className="font-display text-4xl font-light leading-tight sm:text-5xl lg:col-start-2 lg:self-end">Build your ring</h2>
      {/* On a phone the ring stays in view under the header while the choices scroll past. */}
      <div className="sticky top-17 z-10 -mx-5 bg-champagne pb-3 pt-4 sm:static sm:mx-0 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:self-center">
        <RingDrawing {...ring} className="mx-auto w-full max-w-48 sm:max-w-md lg:max-w-lg" />
        <p className="mt-2 text-center font-display text-xl font-medium sm:text-3xl" aria-live="polite">{name}</p>
      </div>
      <div className="lg:col-start-2">
        <form className="mt-5 lg:mt-7 space-y-7" onSubmit={(e) => e.preventDefault()}>
          <fieldset>
            <legend className={legend}>Shape</legend>
            <div className="mt-3 grid grid-cols-5 gap-2 sm:grid-cols-9 lg:grid-cols-5 xl:grid-cols-9">
              {(Object.keys(RING_SHAPES) as RingShape[]).map((shape) => (
                <label key={shape} className={`flex cursor-pointer flex-col items-center gap-1.5 border border-transparent px-0.5 py-2 ${choice}`}>
                  <input type="radio" name="ring-shape" className="sr-only" checked={ring.shape === shape} onChange={() => setRing({ ...ring, shape })} />
                  {/* eslint-disable-next-line @next/next/no-img-element -- a 10 KB stone, already loaded for the drawing */}
                  <img src={`/media/shapes/${shape.toLowerCase()}.webp`} alt="" loading="lazy" className="h-9 w-9 object-contain" />
                  <span className="text-xs">{shape}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className={legend}>Style</legend>
            <div className="mt-3 grid grid-cols-4 gap-2">
              {RING_STYLES.map((style) => (
                <label key={style} className={`flex cursor-pointer flex-col items-center gap-1 border border-noir/15 px-1 py-3 text-center ${choice}`}>
                  <input type="radio" name="ring-style" className="sr-only" checked={ring.style === style} onChange={() => setRing({ ...ring, style })} />
                  <RingDrawing {...ring} style={style} className="w-full max-w-16" />
                  <span className="text-xs sm:text-sm">{style}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className={legend}>Metal</legend>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {RING_METALS.map((metal) => (
                <label key={metal} className={`flex min-h-12 cursor-pointer items-center justify-center gap-2 border border-noir/15 px-1 text-xs sm:text-sm ${choice}`}>
                  <input type="radio" name="ring-metal" className="sr-only" checked={ring.metal === metal} onChange={() => setRing({ ...ring, metal })} />
                  <span className="metal-dot size-4 shrink-0 rounded-full" data-metal={metal} aria-hidden />
                  {metal}
                </label>
              ))}
            </div>
          </fieldset>
        </form>
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link href={`${askHref}${encodeURIComponent(name)}`} className={buttonClass}>Ask for a price</Link>
          {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-sm underline underline-offset-4 hover:text-rose-deep">Ask on WhatsApp</a>}
        </div>
        <p className="mt-6 max-w-md text-sm font-light text-mauve">Need another size, or a different piece made for your client? Tell us what you want and we will quote a price and a delivery date.</p>
      </div>
    </div>
  );
}
