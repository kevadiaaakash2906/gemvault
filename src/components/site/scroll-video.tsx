"use client";

import { useEffect, useRef } from "react";

/**
 * A silent video that scrolling plays, forwards and backwards. It sits in a sticky screen inside a taller <section>;
 * the section's extra height is the length of the scroll. The file downloads only when the section is near, and the
 * still stays up until then. With reduced motion on, only the still is shown. Decorative: the words beside it name it.
 */
export function ScrollVideo({ src, poster, className }: { src: string; poster: string; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = ref.current;
    const section = v?.closest("section");
    if (!v || !section || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    let at = 0;
    let url = "";
    const stop = new AbortController();

    const tick = () => {
      const box = section.getBoundingClientRect();
      const part = Math.min(1, Math.max(0, -box.top / Math.max(1, box.height - window.innerHeight)));
      // Ease towards the scroll position, and never ask for a new picture while the last one is still being found.
      if (v.readyState >= 2 && !v.seeking) {
        at += (part - at) * 0.2;
        const t = at * (v.duration - 0.05);
        if (Math.abs(v.currentTime - t) > 0.02) v.currentTime = t;
      }
      frame = requestAnimationFrame(tick);
    };
    const load = async () => {
      try {
        // Held in memory, so moving back and forth never waits for the network.
        const res = await fetch(src, { signal: stop.signal });
        if (!res.ok) return;
        const blob = await res.blob();
        if (stop.signal.aborted) return;
        url = URL.createObjectURL(blob);
        v.src = url;
        // iPhones show a moved-to picture only after the video has played once.
        await v.play();
        v.pause();
      } catch { /* the still stays */ }
    };
    let asked = false;
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(frame);
      if (!e.isIntersecting) return;
      if (!asked) { asked = true; void load(); }
      frame = requestAnimationFrame(tick);
    }, { rootMargin: "800px" });
    io.observe(section);
    return () => { io.disconnect(); cancelAnimationFrame(frame); stop.abort(); if (url) URL.revokeObjectURL(url); };
  }, [src]);

  return <video ref={ref} className={className} poster={poster} muted playsInline preload="none" disablePictureInPicture aria-hidden tabIndex={-1} />;
}
