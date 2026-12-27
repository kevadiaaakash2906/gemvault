import { useId } from "react";
import { RING_SHAPES, type Ring, type RingShape } from "@/lib/ring";

const METAL = {
  "White gold": ["#ffffff", "#c9cacd", "#85878d"],
  "Yellow gold": ["#fbe9b4", "#d9ab4c", "#94692a"],
  "Rose gold": ["#fbdccd", "#d99a80", "#985a45"],
} as const;

const R = 128; // the band, drawn around 0,0

/** A diamond photo with its middle at x,y. `size` is its longer side. */
function Stone({ shape, size, x = 0, y = 0, turn = 0 }: { shape: RingShape; size: number; x?: number; y?: number; turn?: number }) {
  const { w, h } = RING_SHAPES[shape];
  const k = size / 100;
  return <image href={`/media/shapes/${shape.toLowerCase()}.webp`} x={(-w * k) / 2} y={(-h * k) / 2} width={w * k} height={h * k} transform={`translate(${x} ${y}) rotate(${turn})`} />;
}

/** A ring drawn from the diamond photos: the band is a circle seen from the front, with the stones facing you. Decorative; the words next to it name it. */
export function RingDrawing({ shape, style, metal, className = "" }: Ring & { className?: string }) {
  const id = useId();
  const paint = `url(#${id})`;
  const { w, h, claws, halo } = RING_SHAPES[shape];
  const main = style === "Three stone" ? 112 : 132;
  const k = main / 100;
  const top = -R - h * k * 0.32; // the middle stone rests on the top of the band
  const side = main * 0.68;
  // The side stones rest on the band too, turned just far enough round it to touch the middle one.
  const lift = R + h * (side / 100) * 0.32;
  const apart = (w * (k + side / 100)) / 2 + 4;
  const lean = Math.acos((top * top + lift * lift - apart * apart) / (2 * -top * lift));
  const sideX = lift * Math.sin(lean), sideY = -lift * Math.cos(lean), sideTurn = (lean * 180) / Math.PI;
  // Around an eternity ring the stones stand shoulder to shoulder: as many as fit, sized to close the circle. Square corners meet on the inside.
  const square = shape === "Emerald" || shape === "Radiant" || shape === "Princess" || shape === "Cushion";
  const room = 2 * Math.PI * (R - (square ? 16 : 0)) * (100 / w);
  const count = Math.floor(room / (w / h > 0.9 ? 36 : 48));
  const small = room / count - 1;

  const claw = (cx: number, cy: number, scale: number, r: number, turn = 0) => (
    <g transform={`translate(${cx} ${cy}) rotate(${turn}) scale(${scale})`}>
      {claws.map(([x, y]) => <circle key={`${x},${y}`} cx={x} cy={y} r={r / scale} fill={paint} />)}
    </g>
  );

  return (
    <svg viewBox="-200 -262 400 412" className={`ring-drawing ${className}`} aria-hidden focusable="false">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={METAL[metal][1]} />
          <stop offset="0.28" stopColor={METAL[metal][0]} />
          <stop offset="0.55" stopColor={METAL[metal][1]} />
          <stop offset="0.8" stopColor={METAL[metal][2]} />
          <stop offset="1" stopColor={METAL[metal][1]} />
        </linearGradient>
      </defs>
      <g className="ring-body" style={{ transform: style === "Eternity" ? "translateY(-56px) scale(1.18)" : "none" }}>
        {/* Band: a dark edge, the metal, and a line of light along the inside. */}
        <circle r={R} fill="none" stroke={METAL[metal][2]} strokeWidth="15" />
        <circle r={R} fill="none" stroke={paint} strokeWidth="13" />
        <circle r={R - 3} fill="none" stroke={METAL[metal][0]} strokeWidth="1.5" opacity="0.8" />
        <g key={`${shape}-${style}`} className="ring-stones">
          {style === "Eternity" ? (
            <><g className="brightness-125">{Array.from({ length: count }, (_, i) => {
              const turn = (i * 360) / count;
              const a = ((turn - 90) * Math.PI) / 180;
              return <Stone key={i} shape={shape} size={small} x={+(R * Math.cos(a)).toFixed(2)} y={+(R * Math.sin(a)).toFixed(2)} turn={+turn.toFixed(2)} />;
            })}</g>
            {/* The claws between the stones, which also show the metal. */}
            {Array.from({ length: count }, (_, i) => (
              <g key={i} transform={`rotate(${(((i + 0.5) * 360) / count).toFixed(2)})`}>
                {[-1, 1].map((d) => <circle key={d} cy={-R + d * small * (h / 100) * 0.3} r="3.6" fill={paint} />)}
              </g>
            ))}</>
          ) : (
            <>
              {style === "Three stone" && [-1, 1].map((d) => (
                <g key={d}>
                  <Stone shape={shape} size={side} x={d * sideX} y={sideY} turn={d * sideTurn} />
                  {claw(d * sideX, sideY, side / 100, 3, d * sideTurn)}
                </g>
              ))}
              {style === "Halo" && <g className="brightness-125">{halo.map(([x, y]) => (
                <g key={`${x},${y}`}>
                  <circle cx={x * k} cy={top + y * k} r="9.2" fill={paint} />
                  <Stone shape="Round" size={14.5} x={x * k} y={top + y * k} />
                </g>
              ))}</g>}
              <Stone shape={shape} size={main} y={top} />
              {claw(0, top, k, 4.2)}
            </>
          )}
        </g>
      </g>
    </svg>
  );
}
