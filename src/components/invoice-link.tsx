import { FileText } from "lucide-react";
import { Button } from "@astryxdesign/core/Button";

/** Opens the memo's invoice page. */
export function InvoiceLink({ memoId }: { memoId: string }) {
  return <Button href={`/dashboard/memos/${memoId}/invoice`} label="Invoice" icon={<FileText className="size-4" aria-hidden />} className="print:hidden" />;
}
