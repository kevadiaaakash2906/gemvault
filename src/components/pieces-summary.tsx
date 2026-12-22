import { Card } from "@astryxdesign/core/Card";
import { Link } from "@astryxdesign/core/Link";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Heading, Text } from "@astryxdesign/core/Text";
import { PIECE_STATE_LABEL, PieceStateTag, type PieceState } from "@/components/piece-state";

const BAR = { in_stock: "bg-ax-stock", out: "bg-ax-out", sold: "bg-ax-sold" } as const;
const ORDER: PieceState[] = ["in_stock", "out", "sold"];

/** The Overview's count of every piece by state, as one bar split in the three state colours with a key below. */
export function PiecesSummary({ counts, links }: { counts: Record<PieceState, number>; links: Partial<Record<PieceState, string>> }) {
  const total = ORDER.reduce((n, s) => n + counts[s], 0);
  if (total === 0) return null;
  return (
    <Card padding={6}>
      <VStack gap={4} as="section" aria-labelledby="pieces-summary">
        <VStack gap={1}>
          <Heading level={2} id="pieces-summary">Your pieces</Heading>
          <Text type="supporting" color="secondary">{total} {total === 1 ? "piece" : "pieces"} in all</Text>
        </VStack>
        <HStack gap={0.5} aria-hidden className="h-3 overflow-hidden rounded-full">
          {ORDER.filter((s) => counts[s] > 0).map((s) => (
            // Each part is as wide as its share of all pieces: a data value, so it is set inline.
            <HStack key={s} className={`h-full ${BAR[s]}`} style={{ flexGrow: counts[s] }} />
          ))}
        </HStack>
        <HStack gap={6} wrap="wrap">
          {ORDER.map((s) => (
            <VStack key={s} gap={1}>
              <PieceStateTag state={s} />
              <Text type="large" size="xl" weight="medium" hasTabularNumbers>{counts[s]}</Text>
              {links[s] ? <Link href={links[s]} type="supporting">See {PIECE_STATE_LABEL[s].toLowerCase()}</Link> : <Text type="supporting" color="secondary">{Math.round((counts[s] / total) * 100)}%</Text>}
            </VStack>
          ))}
        </HStack>
      </VStack>
    </Card>
  );
}
