import { ArrowRight } from "lucide-react";
import { Link } from "@astryxdesign/core/Link";
import { HStack } from "@astryxdesign/core/Stack";

/** A "See all" style link at the head or foot of a section, with a small arrow after the words. */
export function MoreLink({ href, children }: { href: string; children: string }) {
  return (
    <Link href={href} type="label">
      <HStack gap={1} vAlign="center" as="span">{children}<ArrowRight className="size-4" aria-hidden /></HStack>
    </Link>
  );
}
