import { AspectRatio } from "@astryxdesign/core/AspectRatio";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { VStack } from "@astryxdesign/core/Stack";

export default function Loading() {
  return (
    <VStack gap={5} role="status" aria-live="polite">
      <span className="sr-only">Loading…</span>
      <Skeleton width={200} height={40} />
      <Skeleton height={44} index={1} />
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => <AspectRatio key={i} ratio={4 / 5}><Skeleton index={2 + i} /></AspectRatio>)}
      </section>
    </VStack>
  );
}
