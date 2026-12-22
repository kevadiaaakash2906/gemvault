import { BlocksPageSkeleton } from "@/components/skeleton";

export default function Loading() {
  return <BlocksPageSkeleton back actions={2} blocks={[1, 10]} width="max-w-3xl" />;
}
