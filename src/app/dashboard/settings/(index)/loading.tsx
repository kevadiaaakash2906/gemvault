import { FormPageSkeleton } from "@/components/skeleton";

export default function Loading() {
  return <FormPageSkeleton groups={[4]} width="max-w-xl" note={2} strip={20} />;
}
