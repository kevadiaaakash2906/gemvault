import { ListPageSkeleton } from "@/components/skeleton";

export default function Loading() {
  return <ListPageSkeleton actions={2} cards={3} rows={10} />;
}
