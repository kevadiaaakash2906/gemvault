import type { CSSProperties } from "react";

/** [left %, top %, size in rem, delay in s] for each twinkle. */
export type SparklePoint = readonly [number, number, number, number];

const DEFAULT_POINTS: readonly SparklePoint[] = [
  [8, 18, 0.9, 0],
  [22, 72, 0.6, 1.4],
  [38, 12, 0.5, 2.6],
  [55, 82, 0.8, 0.7],
  [70, 26, 1.1, 2.0],
  [84, 64, 0.6, 3.1],
  [92, 14, 0.7, 1.1],
  [46, 44, 0.5, 3.6],
];

/** Small four-point stars that twinkle on and off. Decorative only. */
export function Sparkles({ points = DEFAULT_POINTS, className = "text-gold-soft" }: { points?: readonly SparklePoint[]; className?: string }) {
  return (
    <div className={`pointer-events-none absolute inset-0 ${className}`} aria-hidden>
      {points.map(([left, top, size, delay], i) => (
        <svg
          key={i}
          viewBox="0 0 24 24"
          className="sparkle absolute"
          style={{ left: `${left}%`, top: `${top}%`, width: `${size}rem`, height: `${size}rem`, "--d": `${delay}s`, "--t": `${3 + (i % 3) * 0.8}s` } as CSSProperties}
        >
          <path fill="currentColor" d="M12 0C12.9 7.6 16.4 11.1 24 12 16.4 12.9 12.9 16.4 12 24 11.1 16.4 7.6 12.9 0 12 7.6 11.1 11.1 7.6 12 0Z" />
        </svg>
      ))}
    </div>
  );
}
