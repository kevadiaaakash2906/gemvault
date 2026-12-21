import { Card } from "@astryxdesign/core/Card";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { VStack } from "@astryxdesign/core/Stack";

/** Shown while a staff page loads (pages without a placeholder of their own use this one too):
 *  a page title, then a main column and a side column, so the Overview does not jump when it arrives. */
export default function Loading() {
  return (
    <VStack gap={6} maxWidth={1200} role="status" aria-live="polite">
      <span className="sr-only">Loading…</span>
      <VStack gap={2}>
        <Skeleton width={180} height={14} />
        <Skeleton width={320} height={36} index={1} />
      </VStack>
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
