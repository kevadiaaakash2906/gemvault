"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { deleteBuyerRequest, setBuyerRequestStatus } from "@/app/actions/buyer-requests";
import { Button, Notice } from "@/components/ui";
import { useToast } from "@/components/toast";
import { REQUEST_KIND_SHORT, type RequestRow, type RequestStatus } from "@/lib/buyer-requests";

const when = (ts: string) => new Date(ts).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
const KIND_TONE = { enquiry: "bg-sky-100 text-sky-900", hold: "bg-amber-100 text-amber-900", memo: "bg-violet-100 text-violet-900" } as const;
const STATUS_TEXT: Record<RequestStatus, string> = { new: "New", done: "Done", declined: "Declined" };

/** One buyer request in the dashboard inbox: what they asked for, buttons to mark it done or declined with a reply, and (owners) delete. */
export function BuyerRequestRow({ row, canManage, canDelete = false }: { row: RequestRow; canManage: boolean; canDelete?: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [reply, setReply] = useState(row.staff_note ?? "");
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const pieces = row.items.reduce((n, i) => n + i.qty, 0);

  const set = (status: RequestStatus) => start(async () => {
    setError(undefined);
    const r = await setBuyerRequestStatus({ id: row.id, status, staffNote: reply.trim() || undefined });
    if (r.error) setError(r.error); else { toast.success(r.success ?? "Saved."); router.refresh(); }
  });

  const remove = () => {
    const who = row.buyer_name ?? row.full_name ?? row.email;
    if (!window.confirm(`Delete this request from ${who} for good? The buyer will no longer see it under My requests. This cannot be undone.`)) return;
    start(async () => {
      setError(undefined);
      const r = await deleteBuyerRequest({ id: row.id });
      if (r.error) setError(r.error); else { toast.success(r.success ?? "Deleted."); router.refresh(); }
    });
  };

  return (
    <li className="space-y-3 rounded-md border border-gold-soft bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium">
            {row.buyer_name ?? row.full_name ?? row.email}
            {(row.buyer_name || row.full_name) && <span className="font-normal text-ink-soft"> · <a href={`mailto:${row.email}`} className="underline underline-offset-4">{row.email}</a></span>}
          </p>
          <p className="text-sm text-ink-soft">{when(row.created_at)} · {row.items.length} {row.items.length === 1 ? "design" : "designs"}, {pieces} {pieces === 1 ? "piece" : "pieces"}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className={clsx("rounded-full px-3 py-1 text-xs font-semibold", KIND_TONE[row.kind])}>{REQUEST_KIND_SHORT[row.kind]}</span>
          {row.status !== "new" && <span className="rounded-full bg-parchment px-3 py-1 text-xs font-semibold">{STATUS_TEXT[row.status]}{row.handled_by_name ? ` by ${row.handled_by_name}` : ""}</span>}
        </div>
      </div>

      <ul className="flex flex-wrap gap-2 text-sm">
        {row.items.map((i) => (
          <li key={`${i.kind}:${i.title}`} className="rounded-full border border-gold-soft px-3 py-1">
            {i.title}{i.kind === "Trading" && <span className="text-ink-soft"> (trading)</span>}{i.qty > 1 && <span className="font-semibold"> × {i.qty}</span>}
          </li>
        ))}
      </ul>
      {row.note && <p className="whitespace-pre-line rounded-md bg-parchment p-3 text-sm"><span className="font-medium">Buyer&apos;s note: </span>{row.note}</p>}

      {canManage ? (
        <div className="space-y-2">
          <label htmlFor={`reply-${row.id}`} className="block text-sm font-medium">Reply to the buyer (optional, they see it under My requests)</label>
          <textarea id={`reply-${row.id}`} rows={2} maxLength={500} value={reply} onChange={(e) => setReply(e.target.value)} className="block w-full rounded-md border border-gold-soft bg-white px-3 py-2 text-base" />
          <div className="flex flex-wrap gap-2">
            {row.status !== "done" && <Button type="button" loading={pending} onClick={() => set("done")}>Mark done</Button>}
            {row.status !== "declined" && <Button type="button" variant="ghost" loading={pending} onClick={() => set("declined")}>Decline</Button>}
            {row.status !== "new" && <Button type="button" variant="ghost" loading={pending} onClick={() => set("new")}>Move back to new</Button>}
            {row.status !== "new" && reply.trim() !== (row.staff_note ?? "") && <Button type="button" variant="ghost" loading={pending} onClick={() => set(row.status)}>Save reply</Button>}
            {canDelete && <Button type="button" variant="danger" loading={pending} onClick={remove} className="sm:ml-auto">Delete</Button>}
          </div>
        </div>
      ) : (
        <>
          {row.staff_note && <p className="text-sm"><span className="text-ink-soft">Reply: </span>{row.staff_note}</p>}
          {canDelete && <Button type="button" variant="danger" loading={pending} onClick={remove}>Delete</Button>}
        </>
      )}
      {error && <Notice tone="error">{error}</Notice>}
    </li>
  );
}
