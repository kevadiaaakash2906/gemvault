import { ListPageSkeleton } from "@/components/skeleton";

export default function Loading() {
  return <ListPageSkeleton back actions={0} rows={8} width="max-w-4xl" />;
}
