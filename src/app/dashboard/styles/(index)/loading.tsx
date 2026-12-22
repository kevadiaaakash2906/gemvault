import { TilesPageSkeleton } from "@/components/skeleton";

export default function Loading() {
  return <TilesPageSkeleton actions={3} columns="grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5" />;
}
