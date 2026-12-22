"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import { Check, ChevronLeft, ChevronRight, Gem, Play, Plus, Search, SlidersHorizontal, X } from "lucide-react";
import { caratLabel, rangeLabel, type InventoryItem } from "@/lib/inventory";
import { NEW_DAYS, filterCatalogue, isNew, parseBound, shapeOptions } from "@/lib/catalogue-filters";
import { fmtDate, usd } from "@/lib/ledger";
import { PrintButton } from "@/components/print-button";
import { useStoredScroll, useStoredView } from "@/lib/stored-view";
import { usePathname } from "next/navigation";
import { Token } from "@astryxdesign/core/Token";

export type MediaItem = { kind: "photo" | "video"; url: string; thumb?: string | null };
export type CatalogueItem = InventoryItem & { imageUrl: string | null; price?: number | null; media?: MediaItem[] };
/** Lets buyers tick designs onto their enquiry list. Left out on the staff inventory and share links. */
export type ListControl = { has: (key: string) => boolean; toggle: (item: CatalogueItem) => void };

const box = "mt-1 min-h-11 rounded-md border border-gold-soft bg-white px-3";
const input = `${box} w-full`;
const stockText = (n: number) => (n === 0 ? "Out of stock" : n === 1 ? "Last piece" : `${n} in stock`);
/** Stock in the piece-state colours used everywhere: blue while any is in stock, grey when none is. */
const StockTag = ({ count }: { count: number }) => <Token label={stockText(count)} color={count === 0 ? "gray" : "blue"} size="sm" />;
type Sort = "name" | "stock" | "new";
/** The catalogue view a buyer starts with. Designs with no stock are hidden unless asked for, so a buyer can still enquire. */
const VIEW_DEFAULTS = { q: "", type: "", shape: "", ctFrom: "", ctTo: "", priceFrom: "", priceTo: "", onlyNew: false, showSoldOut: false, sort: "name" as Sort };

/** The card picture: the display photo, else a video's still picture, else the video's first frame, else an icon. */
function Photo({ item, className }: { item: CatalogueItem; className: string }) {
  const video = item.imageUrl ? null : item.media?.find((m) => m.kind === "video");
  const still = item.imageUrl ?? video?.thumb ?? null;
  if (still) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={still} alt={item.title} loading="lazy" className={className} />;
  }
  if (video) {
    // "#t=0.1" makes the browser show the first frame without playing; only the start of the file is fetched.
    return <video src={`${video.url}#t=0.1`} muted playsInline preload="metadata" aria-label={item.title} className={clsx(className, "bg-black")} />;
  }
  return <div className={clsx(className, "grid place-items-center bg-parchment text-gold")}><Gem className="size-10" aria-hidden /></div>;
}

/** Everything we know about a design, as label and value pairs (empty ones are left out). */
function detailRows(i: CatalogueItem): [string, string][] {
  const rows: [string, string][] = [];
  const add = (label: string, v: string) => { if (v) rows.push([label, v]); };
  if (i.kind === "Order") add("Style no.", i.title);
  add("Jewelry type", i.type ?? "");
  add(i.shapes.length > 1 ? "Diamond shapes" : "Diamond shape", i.shapes.join(", "));
  add("Carat weight", caratLabel(i));
  if (i.kind === "Order") add("Diamonds", ["Lab-grown", rangeLabel(i.specs.dia, "pcs", 0)].filter(Boolean).join(", "));
  add("Colour stone", rangeLabel(i.specs.colour, "ct"));
  add("Gross weight", rangeLabel(i.specs.gross, "g", 3));
  add("Net weight", rangeLabel(i.specs.net, "g", 3));
  return rows;
}

/** A photo you can zoom: hover (or tap) to magnify where the pointer is. */
function ZoomPhoto({ src, alt }: { src: string; alt: string }) {
  const [origin, setOrigin] = useState<string | null>(null);
  const at = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`;
  };
  return (
    <div
      className={clsx("size-full overflow-hidden", origin ? "cursor-zoom-out" : "cursor-zoom-in")}
      onMouseMove={(e) => { if (origin) setOrigin(at(e)); }}
      onMouseEnter={(e) => { if (window.matchMedia("(hover: hover)").matches) setOrigin(at(e)); }}
      onMouseLeave={() => setOrigin(null)}
      onClick={(e) => setOrigin(origin ? null : at(e))}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} draggable={false} style={origin ? { transformOrigin: origin, transform: "scale(2.2)" } : undefined}
        className="size-full object-cover transition-transform duration-200" />
    </div>
  );
}

/** The pictures of one design: the display photo first, then its other photos and videos, one at a time.
 *  Small arrows on the picture (and a swipe on touch screens) step through them; dots show where you are. */
function Gallery({ item, index, onIndex }: { item: CatalogueItem; index: number; onIndex: (i: number) => void }) {
  const media = item.media?.length ? item.media : item.imageUrl ? [{ kind: "photo" as const, url: item.imageUrl }] : [];
  const at = Math.min(index, Math.max(media.length - 1, 0));
  const cur = media[at];
  const many = media.length > 1;
  const go = (d: number) => onIndex((at + d + media.length) % media.length);
  const [touchX, setTouchX] = useState<number | null>(null);
  const arrow = "absolute top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/80 text-forest shadow-sm backdrop-blur transition hover:bg-white focus-visible:bg-white";
  return (
    <div className="flex flex-col bg-parchment">
      <div className="relative aspect-square w-full md:aspect-auto md:min-h-[28rem] md:flex-1"
        onTouchStart={(e) => setTouchX(e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchX === null || !many) return;
          const dx = e.changedTouches[0].clientX - touchX;
          setTouchX(null);
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
        }}>
        <div className="absolute inset-0">
          {!cur ? <Photo item={item} className="size-full object-cover" />
            : cur.kind === "video"
              ? <video key={cur.url} src={cur.url} poster={cur.thumb ?? undefined} controls autoPlay muted loop playsInline className="size-full bg-black object-contain" />
              : <ZoomPhoto key={cur.url} src={cur.url} alt={item.title} />}
        </div>
        {many && (
          <>
            <button type="button" onClick={() => go(-1)} aria-label={`Previous photo or video of ${item.title}`} className={clsx(arrow, "left-2")}><ChevronLeft className="size-5" aria-hidden /></button>
            <button type="button" onClick={() => go(1)} aria-label={`Next photo or video of ${item.title}`} className={clsx(arrow, "right-2")}><ChevronRight className="size-5" aria-hidden /></button>
            <ol className={clsx("absolute inset-x-0 z-10 flex justify-center gap-1.5", cur?.kind === "video" ? "bottom-14" : "bottom-3")} aria-label="Photos and videos">
              {media.map((m, n) => (
                <li key={m.url}>
                  <button type="button" onClick={() => onIndex(n)} aria-label={`${m.kind === "video" ? "Video" : "Photo"} ${n + 1} of ${media.length}`} aria-current={n === at}
                    className="grid size-6 place-items-center">
                    {m.kind === "video"
                      ? <Play className={clsx("size-3 drop-shadow", n === at ? "fill-white text-white" : "fill-white/60 text-white/60")} aria-hidden />
                      : <span className={clsx("block rounded-full shadow transition-all", n === at ? "size-2.5 bg-white" : "size-2 bg-white/60")} />}
                  </button>
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
    </div>
  );
}

export function InventoryBrowser({ items, list: myList }: { items: CatalogueItem[]; list?: ListControl }) {
  // Filters, search, sort and scroll are remembered for this tab and page, so coming back puts the buyer where they were.
  const pathname = usePathname();
  const [view, setView] = useStoredView(`catalogue-view:${pathname}`, VIEW_DEFAULTS);
  useStoredScroll(`catalogue-scroll:${pathname}`, pathname);
  const { q, type, shape, ctFrom, ctTo, priceFrom, priceTo, onlyNew, showSoldOut, sort } = view;
  const setQ = (v: string) => setView({ q: v });
  const setShape = (v: string) => setView({ shape: v });
  const setCtFrom = (v: string) => setView({ ctFrom: v });
  const setCtTo = (v: string) => setView({ ctTo: v });
  const setPriceFrom = (v: string) => setView({ priceFrom: v });
  const setPriceTo = (v: string) => setView({ priceTo: v });
  const setOnlyNew = (v: boolean) => setView({ onlyNew: v });
  const setShowSoldOut = (v: boolean) => setView({ showSoldOut: v });
  const setSort = (v: Sort) => setView({ sort: v });
  // The less-used filters fold away so the designs come first, especially on a phone.
  const [panel, setPanel] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [mediaIdx, setMediaIdx] = useState(0);
  const show = (key: string | null) => { setOpen(key); setMediaIdx(0); };

  const types = useMemo(() => [...new Set(items.map((i) => i.type).filter((t): t is string => !!t))].sort(), [items]);
  // Only the shapes that exist for the chosen jewellery type.
  const shapesFor = useCallback((t: string) => shapeOptions(t ? items.filter((i) => i.type === t) : items), [items]);
  const shapes = useMemo(() => shapesFor(type), [shapesFor, type]);
  // A shape the new type has none of would show no designs, so it is cleared.
  const pickType = (t: string) => setView(shape && !shapesFor(t).includes(shape) ? { type: t, shape: "" } : { type: t });
  const anyPrice = items.some((i) => i.price != null);
  const anyNew = items.some((i) => isNew(i.added));
  const anyCt = items.some((i) => i.ctMin != null || i.ctMax != null);
  const soldOut = items.filter((i) => i.count === 0).length;
  const shown = useMemo(() => (showSoldOut ? items : items.filter((i) => i.count > 0)), [items, showSoldOut]);
  const filtered = useMemo(() => {
    const f = filterCatalogue(shown, {
      q, type, shape, ctMin: parseBound(ctFrom), ctMax: parseBound(ctTo),
      priceMin: parseBound(priceFrom), priceMax: parseBound(priceTo), newDays: onlyNew ? NEW_DAYS : null,
    });
    if (sort === "stock") return [...f].sort((a, b) => b.count - a.count || a.title.localeCompare(b.title));
    if (sort === "new") return [...f].sort((a, b) => (b.added ?? "").localeCompare(a.added ?? "") || a.title.localeCompare(b.title));
    return f;
  }, [shown, q, type, shape, ctFrom, ctTo, priceFrom, priceTo, onlyNew, sort]);
  const filtering = !!(q || type || shape || ctFrom || ctTo || priceFrom || priceTo || onlyNew);
  /** How many of the folded-away filters are on, shown on the Filters button. */
  const extraCount = [shape, ctFrom || ctTo, priceFrom || priceTo, onlyNew, showSoldOut, sort !== "name"].filter(Boolean).length;
  const clear = () => setView({ q: "", type: "", shape: "", ctFrom: "", ctTo: "", priceFrom: "", priceTo: "", onlyNew: false });

  const idx = open ? filtered.findIndex((i) => i.key === open) : -1;
  const cur = idx >= 0 ? filtered[idx] : null;
  const step = (d: number) => { if (filtered.length > 0 && idx >= 0) show(filtered[(idx + d + filtered.length) % filtered.length].key); };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setOpen(null); return; }
      const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!d || filtered.length === 0) return;
      const i = filtered.findIndex((x) => x.key === open);
      if (i >= 0) { setOpen(filtered[(i + d + filtered.length) % filtered.length].key); setMediaIdx(0); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, filtered]);

  const listButton = (i: CatalogueItem, big = false) => {
    if (!myList) return null;
    const on = myList.has(i.key);
    return (
      <button type="button" onClick={() => myList.toggle(i)} aria-pressed={on}
        aria-label={big ? undefined : on ? `Remove ${i.title} from my list` : `Add ${i.title} to my list`}
        className={clsx(
          "inline-flex items-center justify-center gap-1.5 rounded-full font-medium shadow-sm transition",
          big ? "min-h-11 px-5 text-sm" : "size-10",
          on ? "bg-forest text-ivory hover:bg-forest/90" : "border border-gold-soft bg-white/95 text-forest hover:bg-parchment",
        )}>
        {on ? <Check className="size-4" aria-hidden /> : <Plus className="size-4" aria-hidden />}
        {big && (on ? "On my list" : "Add to my list")}
      </button>
    );
  };

  return (
    <>
      <form role="search" onSubmit={(e) => e.preventDefault()} className="space-y-3 print:hidden">
        <div className="flex gap-2">
          <div className="relative min-w-0 flex-1">
            <label htmlFor="q" className="sr-only">Search</label>
            <span id="q-hint" className="sr-only">By style number, jewellery type or diamond shape</span>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
            <input id="q" type="search" value={q} autoComplete="off" aria-describedby="q-hint" placeholder="Search designs" onChange={(e) => setQ(e.target.value)}
              className="block min-h-11 w-full rounded-full border border-gold-soft bg-white pl-10 pr-4 shadow-sm" />
          </div>
          <button type="button" onClick={() => setPanel((v) => !v)} aria-expanded={panel} aria-controls="more-filters"
            className={clsx("relative inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-medium shadow-sm transition",
              panel ? "border-forest bg-forest text-ivory" : "border-gold-soft bg-white text-forest hover:bg-parchment")}>
            <SlidersHorizontal className="size-4" aria-hidden />Filters
            {extraCount > 0 && <span className={clsx("grid size-5 place-items-center rounded-full text-xs", panel ? "bg-ivory text-forest" : "bg-forest text-ivory")}>{extraCount}<span className="sr-only"> on</span></span>}
          </button>
        </div>

        {types.length > 1 && (
          <div role="group" aria-label="Jewelry type" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
            {["", ...types].map((t) => (
              <button key={t || "all"} type="button" aria-pressed={type === t} onClick={() => pickType(t)}
                className={clsx("min-h-10 shrink-0 rounded-full border px-4 text-sm font-medium transition",
                  type === t ? "border-forest bg-forest text-ivory" : "border-gold-soft bg-white text-ink hover:bg-parchment")}>
                {t || "All"}
              </button>
            ))}
          </div>
        )}

        {panel && (
          <div id="more-filters" className="fade-in space-y-4 rounded-2xl border border-gold-soft bg-white p-4 shadow-sm sm:p-5">
            <div className="grid grid-cols-2 gap-x-3 gap-y-4 lg:grid-cols-4">
              <div><label htmlFor="shape" className="block text-sm font-medium">Diamond shape</label>
                <select id="shape" value={shape} onChange={(e) => setShape(e.target.value)} className={input}><option value="">All</option>{shapes.map((s) => <option key={s}>{s}</option>)}</select></div>
              <div><label htmlFor="sort" className="block text-sm font-medium">Sort by</label>
                <select id="sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)} className={input}>
                  <option value="name">Style no.</option><option value="new">Newest first</option><option value="stock">Most in stock</option>
                </select></div>
              {anyCt && (
                <fieldset className="col-span-2 min-w-0 lg:col-span-1">
                  <legend className="text-sm font-medium">Carat weight</legend>
                  <div className="flex items-center gap-2">
                    <input aria-label="Carat from" inputMode="decimal" placeholder="From" value={ctFrom} onChange={(e) => setCtFrom(e.target.value)} className={`${box} w-full min-w-0`} />
                    <span className="mt-1 text-ink-soft">to</span>
                    <input aria-label="Carat to" inputMode="decimal" placeholder="To" value={ctTo} onChange={(e) => setCtTo(e.target.value)} className={`${box} w-full min-w-0`} />
                  </div>
                </fieldset>
              )}
              {anyPrice && (
                <fieldset className="col-span-2 min-w-0 lg:col-span-1">
                  <legend className="text-sm font-medium">Price (USD)</legend>
                  <div className="flex items-center gap-2">
                    <input aria-label="Price from" inputMode="decimal" placeholder="From" value={priceFrom} onChange={(e) => setPriceFrom(e.target.value)} className={`${box} w-full min-w-0`} />
                    <span className="mt-1 text-ink-soft">to</span>
                    <input aria-label="Price to" inputMode="decimal" placeholder="To" value={priceTo} onChange={(e) => setPriceTo(e.target.value)} className={`${box} w-full min-w-0`} />
                  </div>
                </fieldset>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-gold-soft pt-3">
              {anyNew && (
                <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium">
                  <input type="checkbox" checked={onlyNew} onChange={(e) => setOnlyNew(e.target.checked)} className="size-5 accent-forest" />
                  New this week
                </label>
              )}
              {soldOut > 0 && (
                <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium">
                  <input type="checkbox" checked={showSoldOut} onChange={(e) => setShowSoldOut(e.target.checked)} className="size-5 accent-forest" />
                  Show out of stock ({soldOut})
                </label>
              )}
              <div className="ml-auto flex items-center gap-2">
                <PrintButton label="Print / PDF" />
                <button type="button" onClick={() => setPanel(false)} className="min-h-11 rounded-md bg-forest px-5 text-sm font-medium text-ivory hover:bg-forest/90">Done</button>
              </div>
            </div>
          </div>
        )}
      </form>

      <div className="flex min-h-6 flex-wrap items-center justify-between gap-2 print:hidden">
        <p role="status" aria-live="polite" className="text-sm text-ink-soft">{filtered.length === shown.length ? `${shown.length} designs` : `Showing ${filtered.length} of ${shown.length} designs`}</p>
        {(filtering || showSoldOut) && <button type="button" onClick={() => setView({ ...VIEW_DEFAULTS, sort })} className="text-sm font-medium text-forest underline-offset-4 hover:underline">Clear all</button>}
      </div>

      <ul className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4 print:grid-cols-3">
        {filtered.map((i) => {
          const videos = i.media?.some((m) => m.kind === "video");
          const extra = (i.media?.length ?? 0) > 1;
          return (
            <li key={i.key} className="relative h-full break-inside-avoid">
              <button type="button" onClick={() => show(i.key)} className="group flex h-full w-full flex-col overflow-hidden rounded-xl border border-gold-soft bg-white text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                <div className="relative aspect-square w-full shrink-0 overflow-hidden">
                  <Photo item={i} className="size-full object-cover transition-transform duration-300 group-hover:scale-105" />
                  {isNew(i.added) && <span className="absolute left-2 top-2 rounded-full bg-gold-deep px-2.5 py-1 text-xs font-semibold uppercase tracking-wider text-white shadow-sm">New</span>}
                  {(videos || extra) && (
                    <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-xs text-white print:hidden">
                      {videos && <Play className="size-3 fill-white" aria-hidden />}
                      {videos ? "Video" : `${i.media!.length} photos`}
                    </span>
                  )}
                </div>
                <div className="flex flex-1 flex-col gap-0.5 p-3 sm:p-4">
                  <p className="truncate font-display text-lg text-forest">{i.title}</p>
                  <p className="truncate text-sm text-ink-soft">{[i.type, i.shapes[0]].filter(Boolean).join(" · ") || (i.kind === "Trading" ? "Trading piece" : "Jewellery")}</p>
                  {caratLabel(i) && <p className="text-xs text-gold-deep">{caratLabel(i)}</p>}
                  <span className="mt-auto flex flex-wrap items-center justify-between gap-x-2 gap-y-1 pt-2">
                    <StockTag count={i.count} />
                    {i.price != null && <span className="font-semibold text-forest">{usd.format(i.price)}</span>}
                  </span>
                </div>
              </button>
              {myList && <span className="absolute right-2 top-2 print:hidden">{listButton(i)}</span>}
            </li>
          );
        })}
        {filtered.length === 0 && (
          <li className="col-span-full rounded-md border border-gold-soft bg-white p-10 text-center text-ink-soft">
            {shown.length === 0 ? (soldOut > 0 ? "Nothing in stock right now. Tick \"Show out of stock\" to see earlier designs." : "Nothing in stock right now.") : "No designs match."}
            {filtering && shown.length > 0 && <> <button type="button" onClick={clear} className="font-medium text-forest underline underline-offset-4">Clear filters</button></>}
          </li>
        )}
      </ul>

      {cur && (
        <div className="fade-in fixed inset-0 z-50 grid place-items-center bg-black/60 p-4 print:hidden" onClick={() => setOpen(null)}>
          <div role="dialog" aria-modal="true" aria-label={cur.title} onClick={(e) => e.stopPropagation()} className="pop-in relative grid max-h-[92dvh] w-full max-w-4xl overflow-auto rounded-2xl bg-white shadow-2xl md:grid-cols-2">
            <button type="button" onClick={() => setOpen(null)} aria-label="Close" className="absolute right-3 top-3 z-10 grid size-11 place-items-center rounded-full bg-white/90 shadow hover:bg-parchment"><X className="size-5" aria-hidden /></button>
            <Gallery item={cur} index={mediaIdx} onIndex={setMediaIdx} />
            <div className="flex flex-col gap-5 p-6 sm:p-8">
              <div className="space-y-2 pr-10">
                <p className="text-xs font-semibold uppercase tracking-widest text-ink-soft">
                  {cur.type ?? (cur.kind === "Trading" ? "Trading piece" : "Jewellery")}
                  {isNew(cur.added) && <span className="ml-2 rounded-full bg-gold-deep px-2 py-0.5 text-white">New</span>}
                </p>
                <h2 className="font-display text-3xl text-forest">{cur.title}</h2>
                <p className="flex flex-wrap items-center gap-2">
                  <StockTag count={cur.count} />
                  {cur.price != null && <span className="font-display text-2xl text-forest">{usd.format(cur.price)} <span className="text-sm text-ink-soft">each</span></span>}
                </p>
              </div>
              {myList && <div>{listButton(cur, true)}</div>}
              {cur.count === 0 && (
                <p className="rounded-md bg-parchment p-3 text-sm">This design is sold out right now. {myList ? "Add it to your list and send us a request if you would like one made." : "Ask us if you would like one made."}</p>
              )}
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
                <span className="text-ink-soft">{idx + 1} of {filtered.length}</span>
                <button type="button" onClick={() => step(1)} className="inline-flex min-h-11 items-center gap-1 rounded-md border border-gold-soft px-3 font-medium hover:bg-parchment">Next <ChevronRight className="size-4" aria-hidden /></button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
