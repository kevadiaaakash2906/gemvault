"use client";

import type { AnchorHTMLAttributes } from "react";
import { Download } from "lucide-react";
import { Button } from "@astryxdesign/core/Button";

/** A plain anchor, so a file download is a normal browser request, not an in-app page change. */
function PlainLink(props: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a {...props} />;
}

/** "Download Excel" and similar: an Astryx secondary button that downloads a file. */
export function DownloadButton({ href, label = "Download Excel" }: { href: string; label?: string }) {
  return <Button as={PlainLink} href={href} label={label} variant="secondary" icon={<Download className="size-4" aria-hidden />} />;
}
