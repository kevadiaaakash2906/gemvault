import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { HStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";

/** A card that stays closed until its title is tapped: for things done now and then, such as a return. */
export function Fold({ title, hint, isOpen, className = "", children }: { title: string; hint?: string; isOpen?: boolean; className?: string; children: ReactNode }) {
  return (
    <details open={isOpen} className={`group rounded-ax-container border border-ax-border bg-ax-card ${className}`}>
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-2 px-5 text-sm font-semibold text-ax-text">
        <HStack gap={3} vAlign="center" wrap="wrap" as="span">{title}{hint && <Text type="supporting" color="secondary" className="max-sm:hidden group-open:hidden">{hint}</Text>}</HStack>
        <ChevronDown className="size-4 shrink-0 text-ax-text-secondary transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <section className="fade-in border-t border-ax-border p-5" aria-label={title}>{children}</section>
    </details>
  );
}
