"use client";

import { useRef, useState, type ReactNode } from "react";
import clsx from "clsx";
import { Play } from "lucide-react";
import type { MediaItem } from "@/components/inventory-browser";
import { tileViews } from "@/lib/tile-views";

const HOVER_WAIT = 120; // so sweeping the mouse across the page downloads nothing

/**
 * The picture on a catalogue tile. With a mouse, resting on it shows the design's video, or else its second photo.
 * On a touch screen a sideways swipe steps through all of them, and dots show where you are. The others download only
 * when asked for, and the picture on show stays until the next one is ready. `children` is the tile's usual picture;
 * a design with nothing more to show is just that. `onShow` hears which of `media` is on the tile (0 at rest).
 */
export function TileMedia({ media, still, onShow, children }: { media: MediaItem[]; still: string | null; onShow: (index: number) => void; children: ReactNode }) {
  const views = tileViews(media, still);
  const [asked, setAsked] = useState<number[]>([]); // views that have been called for, so they stay downloaded
  const [shown, setShown] = useState(0);
  const want = useRef(0);
  const ready = useRef(new Set([0]));
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const touch = useRef<{ x: number; y: number } | null>(null);

  if (views.length < 2) return children;

  const reveal = (n: number) => { setShown(n); onShow(views[n] ?? 0); };
  const ask = (n: number) => {
    want.current = n;
    if (ready.current.has(n)) reveal(n);
    else setAsked((a) => (a.includes(n) ? a : [...a, n]));
  };
  /** True if it is still the one wanted. */
  const arrived = (n: number) => { ready.current.add(n); if (want.current !== n) return false; reveal(n); return true; };
  const video = views.findIndex((m) => m !== null && media[m].kind === "video");
  const layer = (n: number) => clsx("absolute inset-0 size-full object-cover transition-opacity duration-300", shown === n ? "opacity-100" : "opacity-0");

  return (
    <div className="relative size-full touch-pan-y"
      onPointerEnter={(e) => { if (e.pointerType === "mouse") timer.current = setTimeout(() => ask(video > 0 ? video : 1), HOVER_WAIT); }}
      onPointerLeave={(e) => { if (e.pointerType === "mouse") { clearTimeout(timer.current); ask(0); } }}
      onTouchStart={(e) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
      onTouchEnd={(e) => {
        if (!touch.current) return;
        const dx = e.changedTouches[0].clientX - touch.current.x;
        const dy = e.changedTouches[0].clientY - touch.current.y;
        touch.current = null;
        if (Math.abs(dx) < 30 || Math.abs(dx) < Math.abs(dy)) return;
        ask((want.current + (dx < 0 ? 1 : -1) + views.length) % views.length);
      }}>
      {children}
      {asked.map((n) => {
        const m = media[views[n]!];
        return m.kind === "video"
          ? <TileVideo key={n} src={m.url} poster={m.thumb} playing={shown === n} onReady={() => arrived(n)} className={layer(n)} />
          // eslint-disable-next-line @next/next/no-img-element
          : <img key={n} src={m.url} alt="" draggable={false} onLoad={() => arrived(n)} className={layer(n)} />;
      })}
      <span aria-hidden className="absolute inset-x-0 bottom-2.5 z-10 hidden justify-center gap-1.5 pointer-coarse:flex print:hidden">
        {views.map((m, n) => m !== null && media[m].kind === "video"
          ? <Play key={n} className={clsx("size-2.5 drop-shadow", shown === n ? "fill-white text-white" : "fill-white/60 text-white/60")} />
          : <span key={n} className={clsx("size-1.5 self-center rounded-full shadow", shown === n ? "bg-white" : "bg-white/50")} />)}
      </span>
    </div>
  );
}

/** Plays while it is the picture on show, from the start each time. */
function TileVideo({ src, poster, playing, onReady, className }: { src: string; poster?: string | null; playing: boolean; onReady: () => boolean; className: string }) {
  const last = useRef(false);
  return (
    <video
      ref={(v) => {
        if (!v || last.current === playing) return;
        last.current = playing;
        if (playing) { v.currentTime = 0; void v.play().catch(() => { /* its first frame stays */ }); } else v.pause();
      }}
      // autoPlay, because iPhones fetch nothing of a video until it plays.
      src={src} poster={poster ?? undefined} autoPlay muted loop playsInline preload="auto" disablePictureInPicture aria-hidden tabIndex={-1}
      onLoadedData={(e) => { if (!onReady()) e.currentTarget.pause(); }} className={className}
    />
  );
}
