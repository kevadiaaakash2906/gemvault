import { BlocksPageSkeleton } from "@/components/skeleton";

export default function Loading() {
  return <BlocksPageSkeleton back actions={3} blocks={[3, 2, 4]} width="max-w-4xl" />;
}
