"use client";

import { useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import { ChevronLeft, ChevronRight, Gem, X } from "lucide-react";
import { matchText } from "@/lib/order-search";
import { caratLabel, rangeLabel, type InventoryItem } from "@/lib/inventory";
import { fmtDate, usd } from "@/lib/ledger";
import { PrintButton } from "@/components/print-button";

export type CatalogueItem = InventoryItem & { imageUrl: string | null; price?: number | null };
const input = "mt-1 min-h-11 w-full rounded-md border border-gold-soft bg-white px-3";
const stockText = (n: number) => (n === 1 ? "Last piece" : `${n} in stock`);
const NBSP = "\u00A0";

function Photo({ item, className }: { item: CatalogueItem; className: string }) {
  return item.imageUrl
    // eslint-disable-next-line @next/next/no-img-element
    ? <img src={item.imageUrl} alt={item.title} loading="lazy" className={className} />
    : <div className={clsx(className, "grid place-items-center bg-parchment text-gold")}><Gem className="size-10" aria-hidden /></div>;
}

/** Everything we know about a design, as label and value pairs (empty ones are left out). */
function detailRows(i: CatalogueItem): [string, string][] {
  const rows: [string, string][] = [];
  const add = (label: string, v: string) => { if (v) rows.push([label, v]); };
  if (i.kind === "Order") add("Style no.", i.title);
  add("Jewelry type", i.type ?? "");
  add(i.shapes.length > 1 ? "Diamond shapes" : "Diamond shape", i.shapes.join(", "));
  add("Carat weight", caratLabel(i));
  add("Diamonds", rangeLabel(i.specs.dia, "pcs", 0));
  add("Colour stone", rangeLabel(i.specs.colour, "ct"));
  add("Gross weight", rangeLabel(i.specs.gross, "g", 3));
  add("Net weight", rangeLabel(i.specs.net, "g", 3));
  return rows;
}

export function InventoryBrowser({ items }: { items: CatalogueItem[] }) {
  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const [shape, setShape] = useState("");
  const [sort, setSort] = useState<"name" | "stock">("name");
  const [open, setOpen] = useState<string | null>(null);

  const types = useMemo(() => [...new Set(items.map((i) => i.type).filter((t): t is string => !!t))].sort(), [items]);
  const shapes = useMemo(() => [...new Set(items.flatMap((i) => i.shapes))].sort(), [items]);
  const list = useMemo(() => {
    const f = items.filter((i) => (!type || i.type === type) && (!shape || i.shapes.includes(shape)) && matchText([i.title, i.type, ...i.shapes], q));
    return sort === "stock" ? [...f].sort((a, b) => b.count - a.count || a.title.localeCompare(b.title)) : f;
  }, [items, q, type, shape, sort]);
  const anyPrice = items.some((i) => i.price != null);

  const idx = open ? list.findIndex((i) => i.key === open) : -1;
  const cur = idx >= 0 ? list[idx] : null;
  const step = (d: number) => { if (list.length > 0 && idx >= 0) setOpen(list[(idx + d + list.length) % list.length].key); };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setOpen(null); return; }
      const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!d || list.length === 0) return;
      const i = list.findIndex((x) => x.key === open);
      if (i >= 0) setOpen(list[(i + d + list.length) % list.length].key);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, list]);

  return (
    <>
      <form role="search" onSubmit={(e) => e.preventDefault()} className="grid gap-3 rounded-md border border-gold-soft bg-white p-4 print:hidden sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_auto]">
        <div><label htmlFor="q" className="block text-sm font-medium">Search</label>
          <input id="q" value={q} autoComplete="off" placeholder="Style, type or shape" onChange={(e) => setQ(e.target.value)} className={input} /></div>
        <div><label htmlFor="type" className="block text-sm font-medium">Jewelry type</label>
          <select id="type" value={type} onChange={(e) => setType(e.target.value)} className={input}><option value="">All</option>{types.map((t) => <option key={t}>{t}</option>)}</select></div>
        <div><label htmlFor="shape" className="block text-sm font-medium">Diamond shape</label>
          <select id="shape" value={shape} onChange={(e) => setShape(e.target.value)} className={input}><option value="">All</option>{shapes.map((s) => <option key={s}>{s}</option>)}</select></div>
        <div><label htmlFor="sort" className="block text-sm font-medium">Sort by</label>
          <select id="sort" value={sort} onChange={(e) => setSort(e.target.value as "name" | "stock")} className={input}><option value="name">Style no.</option><option value="stock">Most in stock</option></select></div>
        <div className="self-end"><PrintButton label="Print / PDF" /></div>
      </form>

      <p role="status" aria-live="polite" className="text-sm text-ink-soft print:hidden">{list.length === items.length ? `${items.length} designs` : `Showing ${list.length} of ${items.length} designs`}</p>

      <ul className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4 print:grid-cols-3">
        {list.map((i) => (
          <li key={i.key} className="h-full break-inside-avoid">
            <button type="button" onClick={() => setOpen(i.key)} className="group flex h-full w-full flex-col overflow-hidden rounded-xl border border-gold-soft bg-white text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="relative aspect-square w-full shrink-0 overflow-hidden">
                <Photo item={i} className="size-full object-cover transition-transform duration-300 group-hover:scale-105" />
                <span className={clsx("absolute left-2 top-2 rounded-full px-2.5 py-1 text-xs font-semibold shadow-sm", i.count === 1 ? "bg-amber-100 text-amber-900" : "bg-forest text-ivory")}>{stockText(i.count)}</span>
              </div>
              <div className="flex flex-1 flex-col gap-0.5 p-3 sm:p-4">
                <p className="truncate font-display text-lg text-forest">{i.title}</p>
                <p className="min-h-5 truncate text-sm text-ink-soft">{[i.type, i.shapes[0]].filter(Boolean).join(" · ") || (i.kind === "Trading" ? "Trading piece" : NBSP)}</p>
                <p className="min-h-4 text-xs text-gold-deep">{caratLabel(i) || NBSP}</p>
                {anyPrice && <p className="mt-auto min-h-7 pt-1 font-semibold text-forest">{i.price != null ? usd.format(i.price) : NBSP}</p>}
              </div>
            </button>
          </li>
        ))}
        {list.length === 0 && <li className="col-span-full rounded-md border border-gold-soft bg-white p-10 text-center text-ink-soft">{items.length === 0 ? "Nothing in stock right now." : "No designs match."}</li>}
      </ul>

      {cur && (
        <div className="fade-in fixed inset-0 z-50 grid place-items-center bg-black/60 p-4 print:hidden" onClick={() => setOpen(null)}>
          <div role="dialog" aria-modal="true" aria-label={cur.title} onClick={(e) => e.stopPropagation()} className="pop-in relative grid max-h-[92dvh] w-full max-w-4xl overflow-auto rounded-2xl bg-white shadow-2xl md:grid-cols-2">
            <button type="button" onClick={() => setOpen(null)} aria-label="Close" className="absolute right-3 top-3 z-10 grid size-11 place-items-center rounded-full bg-white/90 shadow hover:bg-parchment"><X className="size-5" aria-hidden /></button>
            <Photo item={cur} className="aspect-square w-full object-cover md:aspect-auto md:h-full md:min-h-[28rem]" />
            <div className="flex flex-col gap-5 p-6 sm:p-8">
              <div className="space-y-2 pr-10">
                <p className="text-xs font-semibold uppercase tracking-widest text-ink-soft">{cur.type ?? (cur.kind === "Trading" ? "Trading piece" : "Jewellery")}</p>
                <h2 className="font-display text-3xl text-forest">{cur.title}</h2>
                <p className="flex flex-wrap items-center gap-2">
                  <span className={clsx("rounded-full px-3 py-1 text-sm font-semibold", cur.count === 1 ? "bg-amber-100 text-amber-900" : "bg-forest text-ivory")}>{stockText(cur.count)}</span>
                  {cur.price != null && <span className="font-display text-2xl text-forest">{usd.format(cur.price)} <span className="text-sm text-ink-soft">each</span></span>}
                </p>
              </div>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-t border-gold-soft pt-4 text-sm">
                {detailRows(cur).map(([k, v]) => <div key={k} className="min-w-0"><dt className="text-ink-soft">{k}</dt><dd className="break-words font-medium">{v}</dd></div>)}
                <div><dt className="text-ink-soft">Available</dt><dd className="font-medium">{cur.count} {cur.count === 1 ? "piece" : "pieces"}</dd></div>
                {cur.added && <div><dt className="text-ink-soft">Added</dt><dd className="font-medium">{fmtDate(cur.added)}</dd></div>}
              </dl>
              {(cur.specs.gross[0] !== cur.specs.gross[1] || cur.specs.dia[0] !== cur.specs.dia[1] || cur.shapes.length > 1) && (
                <p className="text-xs text-ink-soft">Pieces of this design vary slightly, so weights and counts are shown as a range.</p>
              )}
              <div className="mt-auto flex items-center justify-between gap-2 border-t border-gold-soft pt-4 text-sm">
                <button type="button" onClick={() => step(-1)} className="inline-flex min-h-11 items-center gap-1 rounded-md border border-gold-soft px-3 font-medium hover:bg-parchment"><ChevronLeft className="size-4" aria-hidden /> Previous</button>
                <span className="text-ink-soft">{idx + 1} of {list.length}</span>
                <button type="button" onClick={() => step(1)} className="inline-flex min-h-11 items-center gap-1 rounded-md border border-gold-soft px-3 font-medium hover:bg-parchment">Next <ChevronRight className="size-4" aria-hidden /></button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
