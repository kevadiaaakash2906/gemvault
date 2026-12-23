"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { Check, ChevronLeft, ChevronRight, Gem, Play, Plus, Search, SlidersHorizontal, X } from "lucide-react";
import { caratLabel, rangeLabel, type InventoryItem } from "@/lib/inventory";
import { NEW_DAYS, filterCatalogue, groupByType, isNew, parseBound, shapeNotListed, shapeOptions, typesInOrder } from "@/lib/catalogue-filters";
import { fmtDate, usd } from "@/lib/ledger";
import { LoadingPhoto } from "@/components/loading-photo";
import { TileMedia } from "@/components/tile-media";
import { PrintButton } from "@/components/print-button";
import { useStoredScroll, useStoredView } from "@/lib/stored-view";
import { tileTransition } from "@/lib/tile-transition";
import { picksFor } from "@/lib/daily";
import { useDay } from "@/lib/use-day";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { Token } from "@astryxdesign/core/Token";

export type MediaItem = { kind: "photo" | "video"; url: string; thumb?: string | null };
export type CatalogueItem = InventoryItem & { imageUrl: string | null; price?: number | null; media?: MediaItem[] };
/** Lets buyers tick designs onto their enquiry list. Left out on the staff inventory and share links. */
export type ListControl = { has: (key: string) => boolean; toggle: (item: CatalogueItem) => void };

const box = "mt-1 min-h-11 border border-gold-soft bg-white px-3";
const input = `${box} w-full`;
const stepButton = "grid size-11 shrink-0 place-items-center border border-gold-soft text-forest transition-colors hover:bg-parchment";
type Stock = Pick<CatalogueItem, "count" | "madeToOrder">;
const stockText = ({ count: n, madeToOrder }: Stock) => (n === 0 ? (madeToOrder ? "Made to order" : "Out of stock") : n === 1 ? "Last piece" : `${n} in stock`);
/** Stock in the piece-state colours used everywhere: blue while any is in stock, grey when none is. Made to order has its own. */
const StockTag = ({ item }: { item: Stock }) => <Token label={stockText(item)} color={item.count > 0 ? "blue" : item.madeToOrder ? "default" : "gray"} size="sm" />;
/** The stock label floating on a photo, always in the same corner. */
const FloatingStock = ({ item, className }: { item: Stock; className: string }) => <span className={clsx("absolute z-10 flex rounded bg-white shadow-lg", className)}><StockTag item={item} /></span>;
type Sort = "name" | "stock" | "new";
/** The catalogue view a buyer starts with. Designs with no stock are hidden unless asked for, so a buyer can still enquire. */
const VIEW_DEFAULTS = { q: "", type: "", shape: "", ctFrom: "", ctTo: "", priceFrom: "", priceTo: "", onlyNew: false, showSoldOut: false, sort: "name" as Sort };

/** The card picture: the display photo, else a video's still picture, else the video's first frame, else an icon. */
function Photo({ item, className }: { item: CatalogueItem; className: string }) {
  const video = item.imageUrl ? null : item.media?.find((m) => m.kind === "video");
  const still = item.imageUrl ?? video?.thumb ?? null;
  if (still) {
    return <LoadingPhoto src={still} alt={item.title} loading="lazy" className={className} />;
  }
  if (video) {
    // "#t=0.1" makes the browser show the first frame without playing; only the start of the file is fetched.
    return <video src={`${video.url}#t=0.1`} muted playsInline preload="metadata" aria-label={item.title} className={clsx(className, "bg-black")} />;
  }
  return <div className={clsx(className, "grid place-items-center bg-black text-gold/70")}><Gem className="size-10" strokeWidth={1} aria-hidden /></div>;
}

/** The facts about a design, as label and value pairs (empty ones are left out). Its name, type and stock are shown apart from these. */
function detailRows(i: CatalogueItem): [string, string][] {
  const rows: [string, string][] = [];
  const add = (label: string, v: string) => { if (v) rows.push([label, v]); };
  add(i.shapes.length > 1 ? "Diamond shapes" : "Diamond shape", i.shapes.join(", "));
  add("Carat weight", caratLabel(i));
  add("Gold", i.metal ?? "");
  if (i.kind === "Order") add("Diamonds", rangeLabel(i.specs.dia, "", 0));
  add("Colour stone", rangeLabel(i.specs.colour, "ct"));
  add("Gross weight", rangeLabel(i.specs.gross, "g", 3));
  add("Net weight", rangeLabel(i.specs.net, "g", 3));
  add("Added", i.added ? fmtDate(i.added) : "");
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
      <LoadingPhoto src={src} alt={alt} draggable={false} style={origin ? { transformOrigin: origin, transform: "scale(2.2)" } : undefined}
        className="size-full object-contain transition-transform duration-200" />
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
    // On a phone the photo gives way when the screen is short, so the details below always fit.
    <div className={clsx("piece-photo relative min-h-28 w-full shrink overflow-hidden bg-black md:h-auto md:min-h-[28rem]", cur || item.imageUrl ? "h-80" : "h-48")}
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
      <FloatingStock item={item} className="left-3 top-3" />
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
  );
}

/** Ten designs that change every day, above the full catalogue. Its tiles open and close like the ones below, under their own names. */
const pickTile = (key: string) => `pick:${key}`;
function DailyPicks({ items, today, onOpen }: { items: CatalogueItem[]; today: number; onOpen: (picks: CatalogueItem[], key: string) => void }) {
  const day = useDay(today);
  const picks = useMemo(() => picksFor(items, day), [items, day]);
  if (picks.length === 0) return null;
  return (
    <section aria-labelledby="picks-title" className="print:hidden">
      <div className="flex flex-wrap items-baseline gap-x-4">
        <h2 id="picks-title" className="font-display text-3xl font-light text-forest sm:text-4xl">Today&rsquo;s picks</h2>
        <p className="text-sm font-light text-ink-soft">Changed every day.</p>
      </div>
      <ul className="mt-4 grid grid-cols-5 gap-x-2 gap-y-3 sm:gap-x-3 lg:grid-cols-10">
        {picks.map((i, n) => (
          <li key={i.key} className="rise" style={{ "--d": `${n * 40}ms` } as React.CSSProperties}>
            <button type="button" onClick={() => onOpen(picks, i.key)} aria-label={`${i.title}${i.type ? `, ${i.type}` : ""}. ${stockText(i)}`} className="group block w-full text-left">
              <span data-tile={pickTile(i.key)} className="block aspect-square overflow-hidden bg-black">
                <span data-tile-photo className="block size-full overflow-hidden"><Photo item={i} className="size-full object-cover transition-transform duration-700 group-hover:scale-105" /></span>
              </span>
              <span className="mt-1.5 block truncate text-xs text-forest sm:text-sm">{i.title}</span>
              <span className={clsx("block truncate text-xs", i.count > 0 ? "text-forest" : "text-ink-soft")}>{i.count > 0 ? "In stock" : "To order"}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** `title` puts the page heading on the same line as the search, so the designs start higher up. `today` (the server's day number) adds Today's picks. */
export function InventoryBrowser({ items, list: myList, title, note, today, canSetShape }: { items: CatalogueItem[]; list?: ListControl; title?: string; note?: string; today?: number; canSetShape?: boolean }) {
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
  // Which picture a tile was last showing: a piece opens on the one the buyer was looking at.
  const onTile = useRef({ key: "", index: 0 });
  const show = (key: string, index = 0) => { setOpen(key); setMediaIdx(index); };
  // Set while a piece is open from Today's picks: Previous and Next then go through those.
  const [picks, setPicks] = useState<CatalogueItem[] | null>(null);
  const openPick = (list: CatalogueItem[], key: string) => tileTransition("open", pickTile(key), () => { setPicks(list); show(key); });
  const openPiece = (key: string) => {
    // Read now: once the piece starts to open, the mouse counts as gone from the tile, which goes back to its first picture.
    const index = onTile.current.key === key ? onTile.current.index : 0;
    tileTransition("open", key, () => { setPicks(null); show(key, index); });
  };
  const closePiece = useCallback(() => { if (open) tileTransition("close", picks ? pickTile(open) : open, () => setOpen(null)); }, [open, picks]);

  const types = useMemo(() => typesInOrder(items), [items]);
  // Only the shapes that exist for the chosen jewellery type.
  const shapesFor = useCallback((t: string) => shapeOptions(t ? items.filter((i) => i.type === t) : items), [items]);
  const shapes = useMemo(() => shapesFor(type), [shapesFor, type]);
  // A shape the new type has none of would show no designs, so it is cleared.
  const pickType = (t: string) => setView(shape && !shapesFor(t).includes(shape) ? { type: t, shape: "" } : { type: t });
  const anyPrice = items.some((i) => i.price != null);
  const anyNew = items.some((i) => isNew(i.added));
  const anyCt = items.some((i) => i.ctMin != null || i.ctMax != null);
  const soldOut = items.filter((i) => i.count === 0 && !i.madeToOrder).length;
  const shown = useMemo(() => (showSoldOut ? items : items.filter((i) => i.count > 0 || i.madeToOrder)), [items, showSoldOut]);
  // When most of the dated designs on show are new, a "New" mark on every tile says nothing.
  const dated = shown.filter((i) => i.added);
  const markNew = dated.filter((i) => isNew(i.added)).length * 2 <= dated.length;
  // One heading per type, like the website, unless the buyer picked a type or another order.
  const byType = !type && sort === "name" && types.length > 1;
  const { groups, unlisted } = useMemo(() => {
    const f = {
      q, type, shape, ctMin: parseBound(ctFrom), ctMax: parseBound(ctTo),
      priceMin: parseBound(priceFrom), priceMax: parseBound(priceTo), newDays: onlyNew ? NEW_DAYS : null,
    };
    const order = (list: CatalogueItem[]) => {
      if (sort === "name") list.sort((a, b) => Number(b.count > 0) - Number(a.count > 0));   // in stock first; each part keeps its A to Z order
      if (sort === "stock") list.sort((a, b) => b.count - a.count || a.title.localeCompare(b.title));
      if (sort === "new") list.sort((a, b) => (b.added ?? "").localeCompare(a.added ?? "") || a.title.localeCompare(b.title));
      return list;
    };
    const found = order(filterCatalogue(shown, f));
    const rest = order(shapeNotListed(shown, f));
    const sections: { title: string; items: CatalogueItem[]; mixed?: boolean }[] =
      byType ? groupByType(found) : found.length ? [{ title: type ? `${type}s` : "", items: found }] : [];
    if (rest.length) sections.push({ title: "Shape not listed yet", items: rest, mixed: !type });
    return { groups: sections, unlisted: rest.length };
  }, [shown, q, type, shape, ctFrom, ctTo, priceFrom, priceTo, onlyNew, sort, byType]);
  // In the order shown, so Previous and Next follow the page.
  const filtered = useMemo(() => groups.flatMap((g) => g.items), [groups]);
  const filtering = !!(q || type || shape || ctFrom || ctTo || priceFrom || priceTo || onlyNew);
  /** How many of the folded-away filters are on, shown on the Filters button. */
  const extraCount = [shape, ctFrom || ctTo, priceFrom || priceTo, onlyNew, showSoldOut, sort !== "name"].filter(Boolean).length;
  const clear = () => setView({ q: "", type: "", shape: "", ctFrom: "", ctTo: "", priceFrom: "", priceTo: "", onlyNew: false });

  const run = picks ?? filtered;
  const idx = open ? run.findIndex((i) => i.key === open) : -1;
  const cur = idx >= 0 ? run[idx] : null;
  const step = (d: number) => { if (run.length > 0 && idx >= 0) show(run[(idx + d + run.length) % run.length].key); };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { closePiece(); return; }
      const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!d || run.length === 0) return;
      const i = run.findIndex((x) => x.key === open);
      if (i >= 0) { setOpen(run[(i + d + run.length) % run.length].key); setMediaIdx(0); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, run, closePiece]);

  const listButton = (i: CatalogueItem, big = false) => {
    if (!myList) return null;
    const on = myList.has(i.key);
    return (
      <button type="button" onClick={() => myList.toggle(i)} aria-pressed={on}
        aria-label={big ? undefined : on ? `On my list: ${i.title}. Remove it` : `Add to my list: ${i.title}`}
        className={clsx(
          "flex min-h-11 w-full items-center justify-center gap-2 border border-forest px-2 text-sm font-medium transition-colors",
          on ? "bg-forest text-ivory hover:bg-forest-deep" : "text-forest hover:bg-forest hover:text-ivory",
        )}>
        {on ? <Check className="size-4" aria-hidden /> : <Plus className="size-4" aria-hidden />}
        {on ? "On my list" : "Add to my list"}
      </button>
    );
  };

  return (
    <>
      <form role="search" onSubmit={(e) => e.preventDefault()} className="space-y-3 print:hidden">
        <div className={clsx("flex flex-col gap-3", title && "md:flex-row md:items-center md:justify-between md:gap-10")}>
          {title && (
            <div className="shrink-0">
              <h1 className="font-display text-4xl font-light leading-tight text-forest sm:text-5xl">{title}</h1>
              {note && <p className="text-sm font-light text-ink-soft">{note}</p>}
            </div>
          )}
          <div className={clsx("flex gap-2", title && "md:w-full md:max-w-xl")}>
            <div className="relative min-w-0 flex-1">
              <label htmlFor="q" className="sr-only">Search</label>
              <span id="q-hint" className="sr-only">By style number, jewellery type or diamond shape</span>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
              <input id="q" type="search" value={q} autoComplete="off" aria-describedby="q-hint" placeholder="Search designs" onChange={(e) => setQ(e.target.value)}
                className="block min-h-11 w-full border border-gold-soft bg-white pl-10 pr-4" />
            </div>
            <button type="button" onClick={() => setPanel((v) => !v)} aria-expanded={panel} aria-controls="more-filters"
              className={clsx("relative inline-flex min-h-11 shrink-0 items-center gap-2 border px-4 text-sm font-medium transition-colors",
                panel ? "border-forest bg-forest text-ivory" : "border-forest bg-white text-forest hover:bg-parchment")}>
              <SlidersHorizontal className="size-4" aria-hidden />Filters
              {extraCount > 0 && <span className={clsx("grid size-5 place-items-center rounded-full text-xs", panel ? "bg-ivory text-forest" : "bg-forest text-ivory")}>{extraCount}<span className="sr-only"> on</span></span>}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-6 border-b border-noir/10">
          {types.length > 1 && (
            <div role="group" aria-label="Jewelry type" className="rail flex justify-between gap-x-4 overflow-x-auto max-sm:w-full sm:gap-x-8">
              {["", ...types].map((t) => (
                <button key={t || "all"} type="button" aria-pressed={type === t} onClick={() => pickType(t)}
                  className={clsx("-mb-px min-h-11 shrink-0 border-b-2 text-xs font-medium uppercase tracking-[0.06em] transition-colors sm:tracking-[0.18em]",
                    type === t ? "border-forest text-forest" : "border-transparent text-ink-soft hover:text-forest")}>
                  {t ? `${t}s` : "All"}
                </button>
              ))}
            </div>
          )}
          <div className={clsx("flex items-center gap-4 text-sm", !(filtering || showSoldOut) && "max-sm:sr-only")}>
            <p role="status" aria-live="polite" className="text-ink-soft">{filtered.length === shown.length ? `${shown.length} designs` : `Showing ${filtered.length - unlisted} of ${shown.length} designs${unlisted ? `, then ${unlisted} with no shape listed yet` : ""}`}</p>
            {(filtering || showSoldOut) && <button type="button" onClick={() => setView({ ...VIEW_DEFAULTS, sort })} className="min-h-11 font-medium text-forest underline underline-offset-4">Clear all</button>}
          </div>
        </div>

        {panel && (
          <div id="more-filters" className="fade-in space-y-4 border border-gold-soft bg-white p-4 sm:p-5">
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
                <button type="button" onClick={() => setPanel(false)} className="min-h-11 bg-forest px-5 text-sm font-medium text-ivory hover:bg-forest/90">Done</button>
              </div>
            </div>
          </div>
        )}
      </form>

      {today != null && !filtering && !showSoldOut && sort === "name" && <DailyPicks items={items} today={today} onOpen={openPick} />}

      {groups.map((g) => (
        <section key={g.title} aria-label={g.title || "Designs"} className="pt-4 first-of-type:pt-0">
          {g.title && <h2 className="mb-4 font-display text-3xl font-light text-forest sm:text-4xl">{g.title} <span className="font-sans text-sm text-ink-soft">{g.items.length}</span></h2>}
          <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 print:grid-cols-3">
            {g.items.map((i) => {
              const videos = i.media?.some((m) => m.kind === "video");
              const extra = (i.media?.length ?? 0) > 1;
              return (
                <li key={i.key} className="flex break-inside-avoid flex-col">
                  <button type="button" onClick={() => openPiece(i.key)} className="group flex w-full flex-1 flex-col text-left">
                    <div data-tile={i.key} className="relative aspect-square w-full shrink-0 overflow-hidden bg-black">
                      <div data-tile-photo className="size-full overflow-hidden">
                        <TileMedia media={i.media ?? []} still={i.imageUrl} onShow={(index) => { onTile.current = { key: i.key, index }; }}>
                          <Photo item={i} className="size-full object-cover transition-transform duration-700 group-hover:scale-105" />
                        </TileMedia>
                      </div>
                      {markNew && isNew(i.added) && <span className="absolute left-0 top-0 bg-gold-deep px-2.5 py-1 text-xs font-medium uppercase tracking-wider text-white">New</span>}
                      <FloatingStock item={i} className="right-2 top-2" />
                      {(videos || extra) && (
                        <span className={clsx("absolute bottom-2 left-2 inline-flex items-center gap-1 bg-black/55 px-2 py-0.5 text-xs text-white print:hidden", extra && "pointer-coarse:hidden" /* the dots say it there */)}>
                          {videos && <Play className="size-3 fill-white" aria-hidden />}
                          {videos ? "Video" : `${i.media!.length} photos`}
                        </span>
                      )}
                    </div>
                    {/* Under a heading such as "Rings" the type would only repeat it. */}
                    {(!g.title || g.mixed) && <span className="mt-3 block text-xs text-gold-deep">{i.type ?? (i.kind === "Trading" ? "Trading piece" : "Jewellery")}</span>}
                    <span className={clsx(g.title && !g.mixed ? "mt-3" : "mt-1", "block w-full break-words font-display text-xl font-medium leading-snug text-forest")}>{i.title}</span>
                    {i.styleNo && <span className="text-sm text-ink-soft print:hidden">{i.styleNo}</span>}
                    <span className="mt-1 text-sm font-light text-ink-soft">{[i.shapes[0], caratLabel(i)].filter(Boolean).join(" · ")}</span>
                    {i.price != null && <span className="mt-1 font-medium text-forest">{usd.format(i.price)}</span>}
                  </button>
                  {myList && <div className="pt-3 print:hidden">{listButton(i)}</div>}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {filtered.length === 0 && (
        <p className="border border-gold-soft bg-white p-10 text-center text-ink-soft">
          {shown.length === 0 ? (soldOut > 0 ? "Nothing in stock right now. Tick \"Show out of stock\" to see earlier designs." : "Nothing in stock right now.") : "No designs match."}
          {filtering && shown.length > 0 && <> <button type="button" onClick={clear} className="font-medium text-forest underline underline-offset-4">Clear filters</button></>}
        </p>
      )}

      {cur && (
        <div className="fade-in piece-overlay fixed inset-0 z-50 m-0 grid place-items-center bg-black/60 p-4 print:hidden" onClick={closePiece}>
          <div role="dialog" aria-modal="true" aria-label={cur.title} onClick={(e) => e.stopPropagation()} className="pop-in piece-panel relative flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-y-auto overscroll-contain bg-white shadow-2xl md:grid md:grid-cols-2">
            <button type="button" onClick={closePiece} aria-label="Close" className="absolute right-2 top-2 z-10 grid size-11 place-items-center rounded-full bg-white/90 hover:bg-parchment"><X className="size-5" aria-hidden /></button>
            <Gallery item={cur} index={mediaIdx} onIndex={setMediaIdx} />
            <div className="flex shrink-0 flex-col gap-4 p-5 md:gap-6 md:p-8">
              <div>
                <p className="flex items-center gap-2 text-xs text-gold-deep md:pr-10">
                  {cur.type ?? (cur.kind === "Trading" ? "Trading piece" : "Jewellery")}
                  {markNew && isNew(cur.added) && <span className="bg-gold-deep px-1.5 py-0.5 font-medium uppercase tracking-wider text-white">New</span>}
                  <span className="ml-auto text-ink-soft">{idx + 1} of {run.length}</span>
                </p>
                <h2 className="mt-1 break-words font-display text-3xl leading-tight text-forest">{cur.title}</h2>
                {cur.styleNo && <p className="text-sm text-ink-soft">{cur.styleNo}</p>}
                {cur.price != null && <p className="mt-1 font-display text-2xl text-forest">{usd.format(cur.price)} <span className="text-sm text-ink-soft">each</span></p>}
              </div>
              <dl className="grid grid-cols-3 gap-x-3 gap-y-3 border-t border-gold-soft pt-4 md:gap-y-5 md:pt-6">
                {detailRows(cur).map(([k, v]) => <div key={k} className="min-w-0"><dt className="text-xs text-ink-soft">{k}</dt><dd className="break-words text-sm font-medium leading-snug">{v}</dd></div>)}
              </dl>
              {/* A piece in stock takes its shape from its order, so only designs without one are set here. */}
              {canSetShape && cur.madeToOrder && cur.count === 0 && (
                <Link href={`/dashboard/styles/shapes?show=all&q=${encodeURIComponent(cur.title)}`} className="self-start text-sm font-medium text-forest underline underline-offset-4">{cur.shapes.length ? "Change shape" : "Set shape"}</Link>
              )}
              {cur.count === 0 && <p className="text-sm text-ink-soft">{cur.madeToOrder ? "We make this piece to order." : "Sold out right now."} {myList ? "Add it to your list if you would like one made." : "Ask us if you would like one made."}</p>}
              {(cur.specs.gross[0] !== cur.specs.gross[1] || cur.specs.dia[0] !== cur.specs.dia[1] || cur.shapes.length > 1) && (
                <p className="text-xs text-ink-soft">Weights and counts vary slightly from piece to piece.</p>
              )}
              <div className="mt-auto flex items-center gap-2">
                <button type="button" onClick={() => step(-1)} aria-label="Previous design" className={stepButton}><ChevronLeft className="size-5" aria-hidden /></button>
                <div className="flex-1">{listButton(cur, true)}</div>
                <button type="button" onClick={() => step(1)} aria-label="Next design" className={stepButton}><ChevronRight className="size-5" aria-hidden /></button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
