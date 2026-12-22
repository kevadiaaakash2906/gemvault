import { BlocksPageSkeleton } from "@/components/skeleton";

export default function Loading() {
  return <BlocksPageSkeleton figures={4} blocks={[6, 5]} note={2} />;
}
