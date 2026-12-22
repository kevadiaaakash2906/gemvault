import { Card } from "@astryxdesign/core/Card";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { HStack, VStack } from "@astryxdesign/core/Stack";

/** Placeholders shown while a list page loads, shaped like the real page so nothing jumps when the data arrives. */
export function ListPageSkeleton({ cards = 0, rows = 8 }: { cards?: number; rows?: number }) {
  return (
    <VStack gap={5} role="status" aria-live="polite">
      <span className="sr-only">Loading…</span>
      <HStack justify="between" vAlign="end" gap={3}>
        <Skeleton width={180} height={40} />
        <Skeleton width={120} height={32} index={1} />
      </HStack>
      {cards > 0 && <Card padding={5}><Skeleton height={72} index={2} /></Card>}
      <Card padding={4}><Skeleton height={56} index={3} /></Card>
      <Card padding={4}>
        <VStack gap={4}>{Array.from({ length: rows }, (_, i) => <Skeleton key={i} height={20} index={4 + i} />)}</VStack>
      </Card>
    </VStack>
  );
}
