import { Card } from "@astryxdesign/core/Card";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { VStack } from "@astryxdesign/core/Stack";

/** The Overview: a greeting, your pieces across the page, then a main column and a side column.
 *  Main pages sit in an "(index)" folder so that their placeholder is not shown for the pages beneath them. */
export default function Loading() {
  return (
    <VStack gap={6} maxWidth={1200} role="status" aria-live="polite">
      <span className="sr-only">Loading…</span>
      <VStack gap={1}>
        <Skeleton width={180} height={20} />
        <Skeleton width={320} height={44} index={1} />
      </VStack>
      <Card padding={6}><Skeleton height={110} index={1} /></Card>
      <section className="grid items-start gap-6 lg:grid-cols-3">
        <VStack gap={6} className="lg:col-span-2">
          <Card padding={6}><Skeleton height={220} index={2} /></Card>
          <Card padding={6}><Skeleton height={300} index={3} /></Card>
        </VStack>
        <VStack gap={6}>
          <Card padding={5}><Skeleton height={260} index={4} /></Card>
          <Card padding={5}><Skeleton height={260} index={5} /></Card>
        </VStack>
      </section>
    </VStack>
  );
}
