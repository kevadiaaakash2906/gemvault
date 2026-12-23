import { BlocksPageSkeleton } from "@/components/skeleton";

export default function Loading() {
  return <BlocksPageSkeleton back actions={3} blocks={[7]} width="max-w-3xl" />;
}
