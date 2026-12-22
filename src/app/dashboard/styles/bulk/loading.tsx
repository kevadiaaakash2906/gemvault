import { BlocksPageSkeleton } from "@/components/skeleton";

export default function Loading() {
  return <BlocksPageSkeleton back blocks={[3]} width="max-w-5xl" />;
}
