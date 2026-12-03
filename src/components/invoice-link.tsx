import Link from "next/link";
import { FileText } from "lucide-react";

export function InvoiceLink({ memoId }: { memoId: string }) {
  return (
    <Link href={`/dashboard/memos/${memoId}/invoice`} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-gold-soft bg-white px-4 text-sm font-semibold hover:bg-parchment print:hidden">
      <FileText className="size-4" aria-hidden /> Invoice
    </Link>
  );
}
