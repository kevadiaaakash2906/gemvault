import { ListPageSkeleton } from "@/components/skeleton";

export default function Loading() {
  return <ListPageSkeleton actions={0} rows={12} width="max-w-5xl" note={2} />;
}
