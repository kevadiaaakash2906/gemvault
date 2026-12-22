import { BlocksPageSkeleton } from "@/components/skeleton";

export default function Loading() {
  return <BlocksPageSkeleton blocks={[4, 4, 4]} width="max-w-5xl" note={2} strip={37} />;
}
