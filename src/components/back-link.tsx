import { ArrowLeft } from "lucide-react";
import { Link } from "@astryxdesign/core/Link";
import { HStack } from "@astryxdesign/core/Stack";

/** The small "← Section" link above a sub-page's title, the same as on the memo and buyer pages. Hidden when printing. */
export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} type="supporting" className="print:hidden">
      <HStack gap={1} vAlign="center" as="span"><ArrowLeft className="size-4" aria-hidden />{label}</HStack>
    </Link>
  );
}
