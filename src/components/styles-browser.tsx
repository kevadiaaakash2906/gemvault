"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { buildQuery } from "@/lib/ledger";
import { matchText } from "@/lib/order-search";
import { ClientPager } from "@/components/client-pager";

export type StyleRow = { id: string; style_no: string; jewelry_type: string | null; diamond_shape: string | null; thumb_path: string | null; orders_count: number };
const PER_PAGE = 24;

export function StylesBrowser({ rows, urls, initial }: { rows: StyleRow[]; urls: Record<string, string>; initial: { q: string; page: number } }) {
  const [q, setQ] = useState(initial.q);
  const [page, setPage] = useState(initial.page);
  const filtered = useMemo(() => rows.filter((r) => matchText([r.style_no, r.jewelry_type, r.diamond_shape], q))
    .sort((a, b) => a.style_no.toUpperCase().localeCompare(b.style_no.toUpperCase())), [rows, q]);
  const pages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * PER_PAGE, current * PER_PAGE);

  useEffect(() => {
    const qs = buildQuery({ q: q.trim() || undefined, page: current > 1 ? String(current) : undefined });
    window.history.replaceState(null, "", `/dashboard/styles${qs}`);
  }, [q, current]);

  return (
    <>
      <form role="search" onSubmit={(e) => e.preventDefault()} className="grid gap-3 rounded-md border border-gold-soft bg-white p-4 sm:grid-cols-[1fr_auto]">
        <div><label htmlFor="q" className="block text-sm font-medium">Search</label>
          <input id="q" value={q} autoComplete="off" placeholder="Style number, type or shape" onChange={(e) => { setQ(e.target.value); setPage(1); }} className="mt-1 min-h-11 w-full rounded-md border border-gold-soft px-3" /></div>
        <button type="button" onClick={() => { setQ(""); setPage(1); }} disabled={!q.trim()} className="min-h-11 self-end rounded-md border border-gold-soft bg-white px-4 text-sm font-semibold hover:bg-parchment disabled:opacity-40">Clear</button>
      </form>
      <p role="status" aria-live="polite" className="text-sm text-ink-soft">{filtered.length === rows.length ? `${rows.length} ${rows.length === 1 ? "style" : "styles"}` : `Showing ${filtered.length} of ${rows.length} styles`}</p>

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {visible.map((r) => (
          <li key={r.id}>
            <Link href={`/dashboard/styles?edit=${r.id}`} className="block overflow-hidden rounded-md border border-gold-soft bg-white hover:border-gold">
              {r.thumb_path && urls[r.thumb_path]
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={urls[r.thumb_path]} alt="" loading="lazy" className="aspect-square w-full object-cover" />
                : <div className="grid aspect-square w-full place-items-center bg-parchment text-sm text-ink-soft">No photo</div>}
              <div className="p-3">
                <p className="truncate font-medium text-forest">{r.style_no}</p>
                <p className="truncate text-sm text-ink-soft">{[r.jewelry_type, r.diamond_shape].filter(Boolean).join(" · ") || "—"}</p>
                <p className="text-xs text-ink-soft">{r.orders_count} {r.orders_count === 1 ? "order" : "orders"}</p>
              </div>
            </Link>
          </li>
        ))}
        {visible.length === 0 && <li className="col-span-full rounded-md border border-gold-soft bg-white p-8 text-center text-ink-soft">{rows.length === 0 ? "No styles yet. They appear automatically when you add orders." : "No styles match."}</li>}
      </ul>
      <ClientPager page={current} pages={pages} onPage={setPage} />
    </>
  );
}
