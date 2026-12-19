import { ChevronRight } from "lucide-react";

/** A small chevron for expandable rows; turns when its <details> opens. */
export function RowChevron() {
  return <ChevronRight className="size-4 shrink-0 text-ink-soft transition-transform group-open:rotate-90" aria-hidden />;
}
