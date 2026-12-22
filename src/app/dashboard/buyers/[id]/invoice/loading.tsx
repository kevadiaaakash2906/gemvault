import { BlocksPageSkeleton } from "@/components/skeleton";

export default function Loading() {
  return <BlocksPageSkeleton back actions={2} blocks={[6, 8]} width="max-w-3xl" />;
}
