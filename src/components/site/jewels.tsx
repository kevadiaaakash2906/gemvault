import { useId, type CSSProperties } from "react";

/**
 * Drawn jewellery for the public website: rings, earrings, a necklace, a pendant and a bracelet,
 * with faceted diamonds whose facets catch the light (the "facet" class) and small twinkling stars.
 * Pure SVG, so it is sharp at any size and needs no photos.
 */

export type Metal = "gold" | "rose" | "white";
export type JewelKind = "ring" | "earrings" | "necklace" | "pendant" | "bracelet" | "bridal";

const METALS: Record<Metal, string[]> = {
  gold: ["#fff0bf", "#e2b85e", "#a8772b", "#f6d98f", "#b8873a"],
  rose: ["#ffe6db", "#e6a990", "#a5604c", "#f6c9b5", "#b87763"],
  white: ["#ffffff", "#dfe3e8", "#9aa3ad", "#f1f3f6", "#aab2bb"],
};

type Pt = readonly [number, number];
const pts = (p: readonly Pt[]) => p.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(" ");
const fd = (s: number) => ({ "--fd": `${s}s` }) as CSSProperties;

/** A sparkle star placed inside an SVG. */
function Star({ x, y, s, d }: { x: number; y: number; s: number; d: number }) {
  return (
    <path
      className="sparkle"
      fill="#fff"
      style={{ "--d": `${d}s` } as CSSProperties}
      d={`M${x} ${y - s}C${x + s * 0.08} ${y - s * 0.3} ${x + s * 0.3} ${y - s * 0.08} ${x + s} ${y}C${x + s * 0.3} ${y + s * 0.08} ${x + s * 0.08} ${y + s * 0.3} ${x} ${y + s}C${x - s * 0.08} ${y + s * 0.3} ${x - s * 0.3} ${y + s * 0.08} ${x - s} ${y}C${x - s * 0.3} ${y - s * 0.08} ${x - s * 0.08} ${y - s * 0.3} ${x} ${y - s}Z`}
    />
  );
}

/** Shared gradients for one drawing. */
function Defs({ id, metal }: { id: string; metal: Metal }) {
  const m = METALS[metal];
  return (
    <defs>
      <linearGradient id={`${id}m`} x1="0" y1="0" x2="1" y2="1">
        {m.map((c, i) => <stop key={i} offset={i / (m.length - 1)} stopColor={c} />)}
      </linearGradient>
      <radialGradient id={`${id}i`} cx="0.38" cy="0.32" r="0.75">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="0.45" stopColor="#e4edf9" />
        <stop offset="0.8" stopColor="#a9bcd8" />
        <stop offset="1" stopColor="#7d93b6" />
      </radialGradient>
      <radialGradient id={`${id}s`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#000" stopOpacity="0.35" />
        <stop offset="1" stopColor="#000" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

/** A brilliant-cut diamond seen from the side: crown on top, pavilion below. */
function DiamondSide({ cx, y, w, h }: { cx: number; y: number; w: number; h: number }) {
  const gy = y + h * 0.32;
  const [g0, g1, g2, g3, g4] = [-0.5, -0.25, 0, 0.25, 0.5].map((k) => cx + k * w);
  const tl = cx - 0.27 * w;
  const tr = cx + 0.27 * w;
  const c: Pt = [cx, y + h];
  const facets: [readonly Pt[], string, number][] = [
    [[[g0, gy], [tl, y], [g1, gy]], "#dfe9f7", 0.2],
    [[[tl, y], [g1, gy], [g2, gy]], "#f4f8ff", 1.4],
    [[[tl, y], [tr, y], [g2, gy]], "#ffffff", 2.3],
    [[[tr, y], [g2, gy], [g3, gy]], "#cddbef", 0.8],
    [[[tr, y], [g3, gy], [g4, gy]], "#a9bddb", 1.9],
    [[[g0, gy], [g1, gy], c], "#b9cbe4", 1.1],
    [[[g1, gy], [g2, gy], c], "#eef4fd", 2.7],
    [[[g2, gy], [g3, gy], c], "#8ea6c9", 0.5],
    [[[g3, gy], [g4, gy], c], "#c9d7ec", 1.6],
  ];
  return (
    <g stroke="rgb(255 255 255 / 0.75)" strokeWidth="0.6" strokeLinejoin="round">
      {facets.map(([p, fill, d], i) => <polygon key={i} className="facet" style={fd(d)} points={pts(p)} fill={fill} />)}
      <polygon points={pts([[tl, y], [tr, y], [g4, gy], c, [g0, gy]])} fill="none" stroke="rgb(255 255 255 / 0.9)" strokeWidth="0.9" />
    </g>
  );
}

/** A round brilliant seen from above: table, star facets and bezel facets. */
export function DiamondTop({ cx, cy, r, id }: { cx: number; cy: number; r: number; id: string }) {
  const at = (rad: number, deg: number): Pt => [cx + rad * Math.cos((deg * Math.PI) / 180), cy + rad * Math.sin((deg * Math.PI) / 180)];
  const T = Array.from({ length: 8 }, (_, k) => at(r * 0.5, k * 45 - 90));
  const S = Array.from({ length: 8 }, (_, k) => at(r * 0.74, k * 45 - 67.5));
  const O = Array.from({ length: 8 }, (_, k) => at(r, k * 45 - 90));
  const light = ["#ffffff", "#e9f0fb", "#cddbef", "#f6f9ff", "#b3c5e0", "#dfe9f7", "#9fb4d4", "#eef4fd"];
  return (
    <g stroke="rgb(255 255 255 / 0.7)" strokeWidth={Math.max(0.35, r / 60)} strokeLinejoin="round">
      <circle cx={cx} cy={cy} r={r} fill={`url(#${id}i)`} />
      {O.map((o, k) => (
        <polygon key={`g${k}`} className="facet" style={fd((k * 0.7) % 3)} points={pts([S[k], O[k], O[(k + 1) % 8]])} fill={light[(k + 4) % 8]} opacity="0.75" />
      ))}
      {T.map((t, k) => (
        <polygon key={`b${k}`} className="facet" style={fd((k * 1.1) % 3.2)} points={pts([t, S[(k + 7) % 8], O[k], S[k]])} fill={light[k]} />
      ))}
      {T.map((t, k) => (
        <polygon key={`s${k}`} className="facet" style={fd((k * 0.45 + 1) % 3)} points={pts([t, T[(k + 1) % 8], S[k]])} fill={light[(k + 2) % 8]} />
      ))}
      <polygon className="facet" style={fd(1.7)} points={pts(T)} fill="#fbfdff" />
    </g>
  );
}

/** A pear-shaped diamond hanging point up, with a metal rim. */
function PearDrop({ x, top, r, id }: { x: number; top: number; r: number; id: string }) {
  const cy = top + r * 2.3;
  const outline = `M${x} ${top}C${x + r * 0.4} ${top + r * 0.7} ${x + r} ${cy - r * 0.9} ${x + r} ${cy}A${r} ${r} 0 0 1 ${x - r} ${cy}C${x - r} ${cy - r * 0.9} ${x - r * 0.4} ${top + r * 0.7} ${x} ${top}Z`;
  const mid: Pt = [x, cy - r * 0.15];
  const rim: Pt[] = [[x, top], [x + r * 0.55, cy - r * 1.15], [x + r, cy], [x + r * 0.7, cy + r * 0.72], [x, cy + r], [x - r * 0.7, cy + r * 0.72], [x - r, cy], [x - r * 0.55, cy - r * 1.15]];
  const shades = ["#ffffff", "#cddbef", "#eef4fd", "#9fb4d4", "#f6f9ff", "#b3c5e0", "#e3ecf8", "#a9bddb"];
  return (
    <g>
      <path d={outline} fill={`url(#${id}i)`} />
      <g stroke="rgb(255 255 255 / 0.65)" strokeWidth="0.5">
        {rim.map((p, k) => (
          <polygon key={k} className="facet" style={fd((k * 0.8) % 3)} points={pts([mid, p, rim[(k + 1) % rim.length]])} fill={shades[k]} opacity="0.85" />
        ))}
      </g>
      <path d={outline} fill="none" stroke={`url(#${id}m)`} strokeWidth={Math.max(1.6, r / 9)} />
    </g>
  );
}

function RingShape({ id, cx = 100, cy = 128, s = 1 }: { id: string; cx?: number; cy?: number; s?: number }) {
  const rx = 54 * s;
  const ry = 50 * s;
  const top = cy - ry;
  const w = 58 * s;
  const dy = top - 48 * s;
  return (
    <g>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke={`url(#${id}m)`} strokeWidth={11 * s} />
      <ellipse cx={cx} cy={cy} rx={rx - 4 * s} ry={ry - 4 * s} fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth={1.2 * s} />
      <path d={`M${cx - 15 * s} ${top + 2 * s}Q${cx} ${top - 10 * s} ${cx + 15 * s} ${top + 2 * s}`} fill="none" stroke={`url(#${id}m)`} strokeWidth={5 * s} strokeLinecap="round" />
      <DiamondSide cx={cx} y={dy} w={w} h={50 * s} />
      <g stroke={`url(#${id}m)`} strokeWidth={3 * s} strokeLinecap="round" fill="none">
        <path d={`M${cx - 10 * s} ${top}L${cx - w * 0.5 - 1 * s} ${dy + 14 * s}`} />
        <path d={`M${cx + 10 * s} ${top}L${cx + w * 0.5 + 1 * s} ${dy + 14 * s}`} />
        <path d={`M${cx - 3 * s} ${top - 4 * s}L${cx - w * 0.22} ${dy + 15 * s}`} strokeWidth={2.2 * s} />
        <path d={`M${cx + 3 * s} ${top - 4 * s}L${cx + w * 0.22} ${dy + 15 * s}`} strokeWidth={2.2 * s} />
      </g>
    </g>
  );
}

function Shadow({ id, cy = 188, rx = 56 }: { id: string; cy?: number; rx?: number }) {
  return <ellipse cx="100" cy={cy} rx={rx} ry="6" fill={`url(#${id}s)`} />;
}

function Ring({ id }: { id: string }) {
  return (
    <>
      <Shadow id={id} />
      <RingShape id={id} />
      <Star x={80} y={34} s={7} d={0.2} />
      <Star x={124} y={52} s={5} d={1.6} />
      <Star x={148} y={98} s={4} d={2.6} />
    </>
  );
}

function Bridal({ id }: { id: string }) {
  return (
    <>
      <Shadow id={id} rx={70} />
      <ellipse cx="128" cy="138" rx="40" ry="37" fill="none" stroke={`url(#${id}m)`} strokeWidth="9" />
      <ellipse cx="128" cy="138" rx="36" ry="33" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="1" />
      <RingShape id={id} cx={84} cy={130} s={0.82} />
      <Star x={66} y={44} s={6} d={0.4} />
      <Star x={150} y={102} s={5} d={1.9} />
      <Star x={104} y={60} s={4} d={2.8} />
    </>
  );
}

function Earrings({ id }: { id: string }) {
  return (
    <>
      {[[70, 0], [130, 16]].map(([x, o], k) => (
        <g key={k}>
          <circle cx={x} cy={34 + o} r="12.5" fill="none" stroke={`url(#${id}m)`} strokeWidth="2.6" />
          <DiamondTop cx={x} cy={34 + o} r={11} id={id} />
          <path d={`M${x} ${47 + o}V${70 + o}`} stroke={`url(#${id}m)`} strokeWidth="2.2" />
          <circle cx={x} cy={60 + o} r="2.6" fill={`url(#${id}m)`} />
          <PearDrop x={x} top={70 + o} r={20} id={id} />
        </g>
      ))}
      <Star x={44} y={92} s={6} d={0.3} />
      <Star x={98} y={66} s={4} d={1.5} />
      <Star x={158} y={150} s={5} d={2.4} />
    </>
  );
}

function Necklace({ id }: { id: string }) {
  const chain = "M14 14C30 126 170 126 186 14";
  return (
    <>
      <path d={chain} fill="none" stroke={`url(#${id}m)`} strokeOpacity="0.55" strokeWidth="1" />
      <path d={chain} fill="none" stroke={`url(#${id}m)`} strokeWidth="3.4" strokeDasharray="0.1 5.4" strokeLinecap="round" />
      <circle cx="100" cy="101" r="4" fill="none" stroke={`url(#${id}m)`} strokeWidth="2" />
      <PearDrop x={100} top={104} r={24} id={id} />
      <Star x={70} y={120} s={6} d={0.6} />
      <Star x={132} y={150} s={5} d={2.1} />
      <Star x={44} y={58} s={4} d={1.3} />
    </>
  );
}

function Pendant({ id }: { id: string }) {
  const heart = "M100 168C62 144 50 114 62 98C74 83 94 88 100 104C106 88 126 83 138 98C150 114 138 144 100 168Z";
  const c: Pt = [100, 124];
  const rim: Pt[] = [[100, 104], [118, 88], [140, 100], [134, 132], [100, 168], [66, 132], [60, 100], [82, 88]];
  const shades = ["#ffffff", "#cddbef", "#eef4fd", "#9fb4d4", "#f6f9ff", "#b3c5e0", "#e3ecf8", "#a9bddb"];
  return (
    <>
      <path d="M36 8L100 84L164 8" fill="none" stroke={`url(#${id}m)`} strokeWidth="1.2" />
      <path d="M36 8L100 84L164 8" fill="none" stroke={`url(#${id}m)`} strokeWidth="3" strokeDasharray="0.1 5" strokeLinecap="round" />
      <circle cx="100" cy="88" r="4" fill="none" stroke={`url(#${id}m)`} strokeWidth="2" />
      <path d={heart} fill={`url(#${id}i)`} />
      <g stroke="rgb(255 255 255 / 0.65)" strokeWidth="0.5">
        {rim.map((p, k) => (
          <polygon key={k} className="facet" style={fd((k * 0.9) % 3)} points={pts([c, p, rim[(k + 1) % rim.length]])} fill={shades[k]} opacity="0.8" />
        ))}
      </g>
      <path d={heart} fill="none" stroke={`url(#${id}m)`} strokeWidth="3" strokeLinejoin="round" />
      <Star x={70} y={110} s={6} d={0.4} />
      <Star x={136} y={150} s={5} d={1.8} />
    </>
  );
}

function Bracelet({ id }: { id: string }) {
  const n = 24;
  const stones = Array.from({ length: n }, (_, k) => {
    const a = (k / n) * Math.PI * 2;
    const depth = Math.sin(a);
    return { k, x: 100 + 72 * Math.cos(a), y: 108 + 36 * depth, r: 6.2 + 1.8 * depth, o: 0.55 + 0.45 * ((depth + 1) / 2) };
  }).sort((a, b) => a.y - b.y);
  return (
    <>
      <Shadow id={id} cy={170} rx={70} />
      {stones.map((s) => (
        <g key={s.k} opacity={s.o.toFixed(2)}>
          <circle cx={s.x} cy={s.y} r={s.r + 1.8} fill={`url(#${id}m)`} />
          <circle className="facet" style={fd((s.k * 0.37) % 3)} cx={s.x} cy={s.y} r={s.r} fill={`url(#${id}i)`} stroke="#fff" strokeOpacity="0.6" strokeWidth="0.5" />
          <circle cx={s.x - s.r * 0.3} cy={s.y - s.r * 0.3} r={s.r * 0.28} fill="#fff" opacity="0.9" />
        </g>
      ))}
      <Star x={40} y={84} s={6} d={0.5} />
      <Star x={156} y={132} s={5} d={2} />
      <Star x={110} y={60} s={4} d={1.2} />
    </>
  );
}

const ART: Record<JewelKind, (p: { id: string }) => React.ReactNode> = {
  ring: Ring,
  earrings: Earrings,
  necklace: Necklace,
  pendant: Pendant,
  bracelet: Bracelet,
  bridal: Bridal,
};

/** One drawn piece of jewellery. Decorative: it is hidden from screen readers. */
export function Jewel({ kind, metal = "gold", className }: { kind: JewelKind; metal?: Metal; className?: string }) {
  const id = `j${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const Art = ART[kind];
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden focusable="false">
      <Defs id={id} metal={metal} />
      <Art id={id} />
    </svg>
  );
}

/** A large round brilliant seen from above, for feature panels. */
export function BigDiamond({ className }: { className?: string }) {
  const id = `d${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden focusable="false">
      <Defs id={id} metal="gold" />
      <circle cx="100" cy="100" r="93" fill="none" stroke={`url(#${id}m)`} strokeWidth="3" />
      <DiamondTop cx={100} cy={100} r={88} id={id} />
      <Star x={58} y={52} s={10} d={0.3} />
      <Star x={140} y={130} s={8} d={1.7} />
      <Star x={128} y={48} s={6} d={2.6} />
    </svg>
  );
}
