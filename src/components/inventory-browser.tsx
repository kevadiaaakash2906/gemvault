"use client";

import { useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import { Gem, X } from "lucide-react";
import { matchText } from "@/lib/order-search";
import { caratLabel, type InventoryItem } from "@/lib/inventory";
import { usd } from "@/lib/ledger";
import { PrintButton } from "@/components/print-button";

export type CatalogueItem = InventoryItem & { imageUrl: string | null; price?: number | null };
const input = "mt-1 min-h-11 w-full rounded-md border border-gold-soft bg-white px-3";
const stockText = (n: number) => (n === 1 ? "Last piece" : `${n} in stock`);

function Photo({ item, className }: { item: CatalogueItem; className: string }) {
  return item.imageUrl
    // eslint-disable-next-line @next/next/no-img-element
    ? <img src={item.imageUrl} alt={item.title} loading="lazy" className={className} />
    : <div className={clsx(className, "grid place-items-center bg-parchment text-gold")}><Gem className="size-10" aria-hidden /></div>;
}

export function InventoryBrowser({ items }: { items: CatalogueItem[] }) {
  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const [shape, setShape] = useState("");
  const [sort, setSort] = useState<"name" | "stock">("name");
  const [open, setOpen] = useState<CatalogueItem | null>(null);

  const types = useMemo(() => [...new Set(items.map((i) => i.type).filter((t): t is string => !!t))].sort(), [items]);
  const shapes = useMemo(() => [...new Set(items.flatMap((i) => i.shapes))].sort(), [items]);
  const list = useMemo(() => {
    const f = items.filter((i) => (!type || i.type === type) && (!shape || i.shapes.includes(shape)) && matchText([i.title, i.type, ...i.shapes], q));
    return sort === "stock" ? [...f].sort((a, b) => b.count - a.count || a.title.localeCompare(b.title)) : f;
  }, [items, q, type, shape, sort]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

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
          <li key={i.key} className="break-inside-avoid">
            <button type="button" onClick={() => setOpen(i)} className="group block w-full overflow-hidden rounded-xl border border-gold-soft bg-white text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="relative overflow-hidden">
                <Photo item={i} className="aspect-square w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                <span className={clsx("absolute left-2 top-2 rounded-full px-2.5 py-1 text-xs font-semibold shadow-sm", i.count === 1 ? "bg-amber-100 text-amber-900" : "bg-forest text-ivory")}>{stockText(i.count)}</span>
              </div>
              <div className="space-y-0.5 p-3 sm:p-4">
                <p className="truncate font-display text-lg text-forest">{i.title}</p>
                <p className="truncate text-sm text-ink-soft">{[i.type, i.shapes[0]].filter(Boolean).join(" · ") || (i.kind === "Trading" ? "Trading piece" : "—")}</p>
                {caratLabel(i) && <p className="text-xs text-gold-deep">{caratLabel(i)}</p>}
                {i.price != null && <p className="pt-1 font-semibold text-forest">{usd.format(i.price)}</p>}
              </div>
            </button>
          </li>
        ))}
        {list.length === 0 && <li className="col-span-full rounded-md border border-gold-soft bg-white p-10 text-center text-ink-soft">{items.length === 0 ? "Nothing in stock right now." : "No designs match."}</li>}
      </ul>

      {open && (
        <div className="fade-in fixed inset-0 z-50 grid place-items-center bg-black/60 p-4 print:hidden" onClick={() => setOpen(null)}>
          <div role="dialog" aria-modal="true" aria-label={open.title} onClick={(e) => e.stopPropagation()} className="pop-in grid max-h-[92dvh] w-full max-w-3xl overflow-auto rounded-2xl bg-white shadow-2xl md:grid-cols-2">
            <Photo item={open} className="aspect-square w-full object-cover md:h-full" />
            <div className="relative space-y-4 p-6">
              <button type="button" onClick={() => setOpen(null)} aria-label="Close" className="absolute right-3 top-3 grid size-11 place-items-center rounded-full hover:bg-parchment"><X className="size-5" aria-hidden /></button>
              <p className="text-xs font-semibold uppercase tracking-widest text-ink-soft">{open.type ?? (open.kind === "Trading" ? "Trading piece" : "Jewellery")}</p>
              <h2 className="font-display text-3xl text-forest">{open.title}</h2>
              <p className={clsx("inline-block rounded-full px-3 py-1 text-sm font-semibold", open.count === 1 ? "bg-amber-100 text-amber-900" : "bg-forest text-ivory")}>{stockText(open.count)}</p>
              <dl className="grid grid-cols-2 gap-3 border-t border-gold-soft pt-4 text-sm">
                {open.shapes.length > 0 && <div className="col-span-2"><dt className="text-ink-soft">Diamond shape</dt><dd className="font-medium">{open.shapes.join(", ")}</dd></div>}
                {caratLabel(open) && <div><dt className="text-ink-soft">Carat weight</dt><dd className="font-medium">{caratLabel(open)}</dd></div>}
                <div><dt className="text-ink-soft">Available</dt><dd className="font-medium">{open.count} {open.count === 1 ? "piece" : "pieces"}</dd></div>
                {open.price != null && <div><dt className="text-ink-soft">Price</dt><dd className="font-medium">{usd.format(open.price)} each</dd></div>}
              </dl>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
