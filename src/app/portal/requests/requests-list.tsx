import Link from "next/link";
import clsx from "clsx";
import { REQUEST_KIND_SHORT, type RequestKind, type RequestLine, type RequestStatus } from "@/lib/buyer-requests";
import { RowChevron } from "../row-chevron";

export type RequestRowView = { id: string; kind: RequestKind; items: RequestLine[]; note: string | null; status: RequestStatus; staff_note: string | null; created_at: string; handled_at: string | null };
const STATUS: Record<RequestStatus, { label: string; dot: string }> = {
  new: { label: "Waiting", dot: "bg-amber-400" },
  done: { label: "Done", dot: "bg-emerald-500" },
  declined: { label: "Declined", dot: "bg-stone-300" },
};
const date = (ts: string) => new Date(ts).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

/** One quiet line per request; tap for the designs, the buyer's note and our reply. */
export function RequestsList({ rows, error }: { rows: RequestRowView[]; error: boolean }) {
  return (
    <>
      {error ? (
        <p role="alert" className="text-ink-soft">Requests are not available right now. Please contact us directly.</p>
      ) : rows.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-ink-soft">Nothing sent yet.</p>
          <Link href="/portal" className="mt-3 inline-flex min-h-11 items-center rounded-full bg-forest px-5 text-sm font-medium text-ivory hover:bg-forest-deep">Browse the catalogue</Link>
        </div>
      ) : (
        <ul className="divide-y divide-gold-soft/70 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-gold-soft/70">
          {rows.map((r) => {
            const pieces = r.items.reduce((n, i) => n + i.qty, 0);
            return (
              <li key={r.id}>
                <details className="group">
                  <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3 px-4 py-3 hover:bg-parchment/40 [&::-webkit-details-marker]:hidden">
                    <span className={clsx("size-2.5 shrink-0 rounded-full", STATUS[r.status].dot)} aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{REQUEST_KIND_SHORT[r.kind]}</span>
                      <span className="block truncate text-sm text-ink-soft">{date(r.created_at)} · {r.items.length} {r.items.length === 1 ? "design" : "designs"}{pieces !== r.items.length && `, ${pieces} pieces`}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2 text-sm text-ink-soft">
                      {r.staff_note && <span className="rounded-full bg-forest/10 px-2 py-0.5 text-xs font-medium text-forest">Reply</span>}
                      <span className="hidden sm:inline">{STATUS[r.status].label}</span>
                      <RowChevron />
                    </span>
                  </summary>
                  <div className="space-y-3 px-4 pb-4 pl-[2.375rem] text-sm">
                    <p className="text-ink-soft sm:hidden">{STATUS[r.status].label}</p>
                    <ul className="flex flex-wrap gap-1.5">
                      {r.items.map((i) => <li key={`${i.kind}:${i.title}`} className="rounded-full bg-parchment px-2.5 py-1">{i.title}{i.qty > 1 && <span className="text-ink-soft"> × {i.qty}</span>}</li>)}
                    </ul>
                    {r.note && <p className="whitespace-pre-line text-ink-soft">“{r.note}”</p>}
                    {r.staff_note && (
                      <div className="rounded-xl border-l-2 border-forest bg-parchment/60 px-3 py-2">
                        <p className="text-xs font-medium text-forest">Vinere</p>
                        <p className="whitespace-pre-line">{r.staff_note}</p>
                      </div>
                    )}
                    {r.kind !== "enquiry" && r.status === "new" && <p className="text-xs text-ink-soft">Nothing is reserved until we confirm it.</p>}
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
