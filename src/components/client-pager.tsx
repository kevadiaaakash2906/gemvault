"use client";

import clsx from "clsx";
import { pageWindow } from "@/lib/pagination";

const box = "inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border px-3 text-sm";

/** First / Previous / page numbers / Next / Last for lists that page in the browser. */
export function ClientPager({ page, pages, onPage }: { page: number; pages: number; onPage: (n: number) => void }) {
  if (pages <= 1) return null;
  const current = Math.min(page, pages);
  const step = (symbol: string, label: string, n: number, enabled: boolean) => (
    <button type="button" disabled={!enabled} onClick={() => onPage(n)} className={clsx(box, "border-gold-soft bg-white hover:bg-parchment disabled:opacity-40 disabled:hover:bg-white")}>
      <span aria-hidden>{symbol}</span><span className="sr-only">{label}</span>
    </button>
  );
  return (
    <nav aria-label="Pages" className="flex flex-wrap items-center justify-between gap-3 text-sm">
      <span className="text-ink-soft">Page {current} of {pages}</span>
      <div className="flex flex-wrap items-center gap-1.5">
        {step("«", "First page", 1, current > 1)}
        {step("‹", "Previous page", current - 1, current > 1)}
        <div className="hidden items-center gap-1.5 sm:flex">
          {pageWindow(current, pages).map((n, i) =>
            n === "…" ? <span key={`gap-${i}`} aria-hidden className="px-1 text-ink-soft">…</span> : (
              <button key={n} type="button" onClick={() => onPage(n)} aria-current={n === current ? "page" : undefined} aria-label={`Page ${n}`}
                className={clsx(box, n === current ? "border-forest bg-forest font-semibold text-ivory" : "border-gold-soft bg-white hover:bg-parchment")}>{n}</button>
            ),
          )}
        </div>
        {step("›", "Next page", current + 1, current < pages)}
        {step("»", "Last page", pages, current < pages)}
      </div>
    </nav>
  );
}
