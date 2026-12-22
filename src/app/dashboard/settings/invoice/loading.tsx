import { FormPageSkeleton } from "@/components/skeleton";

export default function Loading() {
  return <FormPageSkeleton back groups={[3, 2]} width="max-w-xl" note={2} />;
}
