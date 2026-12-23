import { List, ListItem } from "@astryxdesign/core/List";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { monthLabel } from "@/lib/reports";
import { usd } from "@/lib/ledger";

export type MonthPoint = { label: string; sales: number; profit: number };
export type BarRow = { key: string; name: string; value: number; note?: string; /** Money going out: a grey bar, not a red one. */ isCost?: boolean };

const compact = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 });

/** "Aug ’26" for a month start date. */
export const shortMonth = (m: string | null | undefined) => monthLabel(m).replace(/ 20(\d\d)$/, " ’$1");

type Dims = { W: number; H: number; L: number; R: number; T: number; B: number };

function ChartSvg({ data, label, d, short, className }: { data: MonthPoint[]; label: string; d: Dims; short?: boolean; className: string }) {
  const { W, H, L, R, T, B } = d;
  const innerW = W - L - R, innerH = H - T - B;
  const values = data.flatMap((p) => [p.sales, p.profit]);
  // Round the top of the scale up to a tidy value (2.5, 5, 7.5 or 10 times a power of ten), so its label reads cleanly.
  const raw = Math.max(0, ...values);
  const step = raw > 0 ? 10 ** Math.floor(Math.log10(raw)) : 1;
  const hi = raw > 0 ? Math.ceil(raw / (step / 4)) * (step / 4) : 0;
  const lo = Math.min(0, ...values);
  const span = hi - lo || 1;
  const y = (v: number) => T + ((hi - v) / span) * innerH;
  const zero = y(0);
  const group = innerW / data.length;
  const barW = Math.min(22, group * 0.32);
  // Label the top, zero and (when it is a real loss, not a sliver) the bottom, so labels near zero never overlap.
  const ticks = [...new Set([hi, 0, ...(lo < 0 && (0 - lo) / span > 0.12 ? [lo] : [])])];

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className={className}>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} className={t === 0 ? "stroke-ax-text-secondary/60" : "stroke-ax-border"} strokeWidth={1} />
          <text x={L - 6} y={y(t) + 3} textAnchor="end" className="fill-ax-text-secondary text-xs">{Math.abs(t) < 0.5 ? "$0" : compact.format(t)}</text>
        </g>
      ))}
      {data.map((p, i) => {
        const cx = L + group * i + group / 2;
        const bar = (v: number, x: number, cls: string, what: string) => (
          <rect x={x} y={v >= 0 ? y(v) : zero} width={barW} height={Math.max(1, Math.abs(y(v) - zero))} rx={2} className={cls}>
            <title>{`${p.label} ${what}: ${usd.format(v)}`}</title>
          </rect>
        );
        return (
          <g key={`${p.label}-${i}`}>
            {bar(p.sales, cx - barW - 1, "fill-rose", "sales")}
            {bar(p.profit, cx + 1, p.profit < 0 ? "fill-ax-error" : "fill-ax-text", "net profit")}
            <text x={cx} y={H - 8} textAnchor="middle" className="fill-ax-text-secondary text-xs">{short ? p.label.slice(0, 3) : p.label}</text>
          </g>
        );
      })}
    </svg>
  );
}

/** Two bars per month: sales (rose gold) and net profit (near-black, red when it is a loss). Plain SVG, so it needs no chart library.
 *  A narrow version with 3-letter month names is drawn on phones, so the whole chart fits without sideways scrolling. */
export function SalesProfitChart({ data, label }: { data: MonthPoint[]; label: string }) {
  if (data.length === 0) return <p className="py-8 text-center text-ax-text-secondary">No sales yet.</p>;
  return (
    <div className="mt-3 min-w-0">
      <ul className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-sm" aria-hidden>
        <li className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-rose" /> Sales</li>
        <li className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-ax-text" /> Net profit <span className="text-ax-text-secondary">(red when a loss)</span></li>
      </ul>
      <ChartSvg data={data} label={label} d={{ W: 360, H: 220, L: 44, R: 6, T: 10, B: 26 }} short className="h-auto w-full sm:hidden" />
      <ChartSvg data={data} label={label} d={{ W: 720, H: 240, L: 52, R: 8, T: 12, B: 28 }} className="hidden h-auto w-full sm:block" />
      <table className="sr-only">
        <caption>{label}</caption>
        <thead><tr><th scope="col">Month</th><th scope="col">Sales</th><th scope="col">Net profit</th></tr></thead>
        <tbody>{data.map((p, i) => <tr key={`${p.label}-${i}`}><th scope="row">{p.label}</th><td>{usd.format(p.sales)}</td><td>{usd.format(p.profit)}</td></tr>)}</tbody>
      </table>
    </div>
  );
}

/** A short list, such as the top buyers: each name with its amount, a bar for its size beside the biggest (red for a loss), and a note. */
export function TopBars({ rows }: { rows: BarRow[] }) {
  if (rows.length === 0) return <Text color="secondary">No sales yet.</Text>;
  const max = Math.max(1, ...rows.map((r) => Math.abs(r.value)));
  return (
    <List edge="flush" density="compact">
      {rows.map((r) => (
        <ListItem
          key={r.key}
          label={
            <HStack gap={3} justify="between" as="span">
              <Text type="label" maxLines={1}>{r.name}</Text>
              <Text type="label" hasTabularNumbers>{usd.format(r.value)}</Text>
            </HStack>
          }
          description={
            <VStack gap={1} as="span">
              <ProgressBar label={`${r.name}: size beside the biggest`} isLabelHidden value={Math.max(2, (Math.abs(r.value) / max) * 100)} variant={r.isCost ? "neutral" : r.value < 0 ? "error" : "accent"} />
              {r.note && <Text type="supporting" color="secondary">{r.note}</Text>}
            </VStack>
          }
        />
      ))}
    </List>
  );
}
