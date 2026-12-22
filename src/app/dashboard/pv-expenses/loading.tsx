import { ListPageSkeleton } from "@/components/skeleton";

export default function Loading() {
  return <ListPageSkeleton cards={2} rows={6} width="max-w-4xl" />;
}
