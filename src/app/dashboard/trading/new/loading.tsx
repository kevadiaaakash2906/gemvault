import { FormPageSkeleton } from "@/components/skeleton";

export default function Loading() {
  return <FormPageSkeleton back groups={[3, 2, 3]} width="max-w-3xl" />;
}
