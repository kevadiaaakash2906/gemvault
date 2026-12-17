"use client";

import { useEffect, useRef } from "react";

/**
 * A short, silent product loop. It only downloads and plays while it is on screen, and pauses when
 * scrolled away. For people who ask for reduced motion it stays still and plays only while hovered.
 * Decorative: the tile's label says what it shows.
 */
export function LoopVideo({ src, poster, className }: { src: string; poster?: string; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const play = () => { void v.play().catch(() => {}); };
    const pause = () => v.pause();

    if (reduce) {
      const tile = v.closest("a") ?? v;
      tile.addEventListener("pointerenter", play);
      tile.addEventListener("pointerleave", pause);
      return () => {
        tile.removeEventListener("pointerenter", play);
        tile.removeEventListener("pointerleave", pause);
      };
    }
    if (!("IntersectionObserver" in window)) {
      play();
      return;
    }
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? play() : pause()), { rootMargin: "100px" });
    io.observe(v);
    return () => io.disconnect();
  }, []);

  return (
    <video
      ref={ref}
      className={className}
      src={src}
      poster={poster || undefined}
      muted
      loop
      playsInline
      preload={poster ? "none" : "metadata"}
      disablePictureInPicture
      aria-hidden
      tabIndex={-1}
    />
  );
}
