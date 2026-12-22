import { BlocksPageSkeleton } from "@/components/skeleton";

export default function Loading() {
  return <BlocksPageSkeleton blocks={[1, 7]} width="max-w-4xl" note={2} strip={44} />;
}
