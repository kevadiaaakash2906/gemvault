/** A faceted diamond seen from the side, with a light glint that sweeps across it. Decorative only. */
const GIRDLE = [10, 32.5, 55, 77.5, 100, 122.5, 145, 167.5, 190];
const CROWN: readonly (readonly [number, number])[][] = [
  [[10, 70], [64, 40], [55, 70]],
  [[64, 40], [100, 40], [55, 70]],
  [[100, 40], [55, 70], [100, 70]],
  [[100, 40], [100, 70], [145, 70]],
  [[100, 40], [136, 40], [145, 70]],
  [[136, 40], [145, 70], [190, 70]],
];
const pts = (p: readonly (readonly [number, number])[]) => p.map(([x, y]) => `${x},${y}`).join(" ");

export function HeroDiamond({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 180" className={className} aria-hidden>
      <defs>
        <linearGradient id="hd-a" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="1" stopColor="#e4d3a3" stopOpacity="0.35" />
        </linearGradient>
        <linearGradient id="hd-b" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e4d3a3" stopOpacity="0.25" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0.75" />
        </linearGradient>
        <linearGradient id="hd-c" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fbf7ee" stopOpacity="0.9" />
          <stop offset="1" stopColor="#b08d3c" stopOpacity="0.25" />
        </linearGradient>
        <linearGradient id="hd-glint" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.85" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <clipPath id="hd-clip">
          <polygon points="10,70 64,40 136,40 190,70 100,170" />
        </clipPath>
      </defs>

      <ellipse cx="100" cy="176" rx="46" ry="3" fill="#0b251c" opacity="0.45" />

      <g stroke="#e4d3a3" strokeOpacity="0.7" strokeWidth="0.8" strokeLinejoin="round">
        {CROWN.map((tri, i) => (
          <polygon key={`c${i}`} points={pts(tri)} fill={`url(#${i % 2 ? "hd-b" : "hd-a"})`} />
        ))}
        {GIRDLE.slice(0, -1).map((x, i) => (
          <polygon key={`p${i}`} points={`${x},70 ${GIRDLE[i + 1]},70 100,170`} fill={`url(#${i % 3 === 0 ? "hd-c" : i % 2 ? "hd-a" : "hd-b"})`} />
        ))}
      </g>

      <g clipPath="url(#hd-clip)">
        <rect className="glint" x="-70" y="20" width="40" height="170" fill="url(#hd-glint)" transform="skewX(-18)" />
      </g>

      <path className="sparkle" fill="#ffffff" d="M136 28c.6 7 5 11.4 12 12-7 .6-11.4 5-12 12-.6-7-5-11.4-12-12 7-.6 11.4-5 12-12Z" />
    </svg>
  );
}
