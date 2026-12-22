import clsx from "clsx";
import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/Stack";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Text } from "@astryxdesign/core/Text";

export type Kpi = { label: string; value: string; sub: string; tone?: "good" | "warn" | "bad" };

/**
 * The summary at the top of a page, drawn like a line of a ledger: one card with the figures side by side,
 * separated by hairlines, rather than a row of separate tiles. Two figures a row on phones, all in one row on wide screens.
 * Figures stay in ink; a figure that needs attention gets an ochre or red dot beside its note (no coloured numbers).
 */
export function KpiStrip({ cards, label }: { cards: Kpi[]; label: string }) {
  const n = cards.length;
  // Up to six figures share one row on wide screens; seven or eight sit in two rows of four, with a rule between.
  const cols = n === 2 ? "lg:grid-cols-2" : n <= 3 ? "lg:grid-cols-3" : n === 4 || n > 6 ? "lg:grid-cols-4" : n === 5 ? "lg:grid-cols-5" : "lg:grid-cols-6";
  const perRow = n <= 3 ? n : n === 4 || n > 6 ? 4 : n;
  return (
    <Card padding={0}>
      <dl aria-label={label} className={clsx("grid grid-cols-2", cols)}>
        {cards.map((c, i) => (
          <div
            key={c.label}
            className={clsx(
              "min-w-0 space-y-1 border-ax-border px-5 py-4",
              i % 2 === 1 && "border-l",                 // phones: a line between the two figures of a row
              i >= 2 && "border-t",                      // phones: a line above every row after the first
              i >= perRow ? "lg:border-t" : "lg:border-t-0", // wide screens: a line above a second row
              i % perRow === 0 ? "lg:border-l-0" : "lg:border-l", // and a line before each figure in a row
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
