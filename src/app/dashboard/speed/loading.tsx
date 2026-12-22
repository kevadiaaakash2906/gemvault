import { BlocksPageSkeleton } from "@/components/skeleton";

export default function Loading() {
  return <BlocksPageSkeleton back figures={4} blocks={[2]} width="max-w-2xl" />;
}
