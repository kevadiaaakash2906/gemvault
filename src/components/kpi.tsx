import clsx from "clsx";
import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/Stack";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Text } from "@astryxdesign/core/Text";

export type Kpi = { label: string; value: string; sub: string; tone?: "good" | "warn" | "bad" };

/**
 * The summary at the top of a page, drawn like a line of a ledger: one card with the figures side by side,
 * separated by hairlines, rather than a row of separate tiles. Two figures a row on phones, three or four on wide screens.
 * Figures stay in ink; a figure that needs attention gets an ochre or red dot beside its note (no coloured numbers).
 */
export function KpiStrip({ cards, label }: { cards: Kpi[]; label: string }) {
  const n = cards.length;
  // Two to four figures share one row on wide screens. Five or six sit three to a row, and seven or eight four to a row,
  // so a long amount always has room to stay on one line. Six share one row once the screen is very wide.
  const perRow = n <= 4 ? n : n <= 6 ? 3 : 4;
  const cols = perRow === 2 ? "lg:grid-cols-2" : perRow === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3";
  const six = n === 6;
  return (
    <Card padding={0}>
      <dl aria-label={label} className={clsx("grid grid-cols-2", cols, six && "2xl:grid-cols-6")}>
        {cards.map((c, i) => (
          <div
            key={c.label}
            className={clsx(
              "min-w-0 space-y-1 border-ax-border px-5 py-4",
              i % 2 === 1 && "border-l",                 // phones: a line between the two figures of a row
              i >= 2 && "border-t",                      // phones: a line above every row after the first
              i >= perRow ? "lg:border-t" : "lg:border-t-0", // wide screens: a line above a second row
              i % perRow === 0 ? "lg:border-l-0" : "lg:border-l", // and a line before each figure in a row
              six && clsx("2xl:border-t-0", i > 0 && "2xl:border-l"), // very wide screens: six in one row
              n % 2 === 1 && i === n - 1 && "col-span-2 lg:col-span-1",
            )}
          >
            <dt><Text type="supporting" color="secondary">{c.label}</Text></dt>
            <dd className="wrap-anywhere"><Text type="large" size="xl" weight="medium" hasTabularNumbers>{c.value}</Text></dd>
            <dd>
              <HStack gap={1.5} vAlign="center" as="span">
                {(c.tone === "warn" || c.tone === "bad") && <StatusDot variant={c.tone === "bad" ? "error" : "warning"} label={c.tone === "bad" ? "Needs attention now" : "Needs attention"} />}
                <Text type="supporting" color="secondary">{c.sub}</Text>
              </HStack>
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
