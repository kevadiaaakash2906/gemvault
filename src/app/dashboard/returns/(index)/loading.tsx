import { ListPageSkeleton } from "@/components/skeleton";

export default function Loading() {
  return <ListPageSkeleton actions={0} cards={3} rows={5} />;
}
