import { BlocksPageSkeleton } from "@/components/skeleton";

export default function Loading() {
  return <BlocksPageSkeleton back actions={2} blocks={[3, 5, 5]} width="max-w-4xl" />;
}
