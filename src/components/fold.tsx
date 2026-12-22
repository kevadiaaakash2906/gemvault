import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";

/** A card that stays closed until its title is tapped: for things done now and then, such as a return. */
export function Fold({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="group rounded-ax-container border border-ax-border bg-ax-card">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-5 text-sm font-semibold text-ax-text">
        {title}<ChevronDown className="size-4 text-ax-text-secondary transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <section className="fade-in border-t border-ax-border p-5" aria-label={title}>{children}</section>
    </details>
  );
}
