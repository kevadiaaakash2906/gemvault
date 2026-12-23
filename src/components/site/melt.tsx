import Image from "next/image";
import clsx from "clsx";
import { LoopVideo } from "@/components/site/loop-video";
import type { Visual } from "@/lib/site-media";

/**
 * Photos lying on top of each other on black: changing `current` melts one into the next, and can be changed again
 * halfway. The photos on either side are fetched ahead, or all of them with `loadAll` (when any may be tapped next).
 * Fills its positioned parent. Decorative: the words beside it name the piece.
 */
export function Melt({ photos, current, sizes, loadAll }: { photos: (Visual & { isStone?: boolean })[]; current: number; sizes: string; loadAll?: boolean }) {
  const n = photos.length;
  return photos.map((p, i) => {
    const isOn = i === current;
    const isNear = loadAll || isOn || i === (current + 1) % n || i === (current + n - 1) % n;
    return (
      <span key={p.image} className="melt-photo absolute inset-0" data-on={isOn || undefined}>
        {isNear && <Image src={p.image} alt="" fill sizes={sizes} className={clsx(p.isStone ? "object-contain p-[22%]" : "object-cover")} />}
        {isOn && p.video && <LoopVideo src={p.video} poster={p.image} className="absolute inset-0 size-full object-cover" />}
      </span>
    );
  });
}
