"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { Gem } from "lucide-react";
import { setStylePrices } from "@/app/actions/share";
import { Button, Notice } from "@/components/ui";
import { useToast } from "@/components/toast";
import { matchText } from "@/lib/order-search";

export type PriceRow = { id: string; style_no: string; type: string; shape: string; thumb: string | null; orders: number; price: string };
const LIMIT = 300;
const PRICE = /^\d{1,12}(\.\d{1,2})?$/;
const box = "mt-1 min-h-11 w-full rounded-md border border-gold-soft bg-white px-3 text-base";

/** One list of every style with its list price. Only the prices you changed are saved, all together. */
export function PriceEditor({ rows }: { rows: PriceRow[] }) {
  const router = useRouter();
  const toast = useToast();
  const initial = useMemo(() => Object.fromEntries(rows.map((r) => [r.id, r.price])) as Record<string, string>, [rows]);
  const [base, setBase] = useState(initial);
  const [vals, setVals] = useState(initial);
  const [q, setQ] = useState("");
  const [show, setShow] = useState<"all" | "none" | "changed">("all");
  const [fill, setFill] = useState("");
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  const val = (id: string) => (vals[id] ?? "").trim();
  const changed = rows.filter((r) => val(r.id) !== (base[r.id] ?? ""));
  const list = useMemo(
    () => rows.filter((r) => matchText([r.style_no, r.type, r.shape], q) && (show === "all" || (show === "none" ? !base[r.id] : (vals[r.id] ?? "").trim() !== (base[r.id] ?? "")))),
    [rows, q, show, vals, base],
  );
  const shown = list.slice(0, LIMIT);

  function applyFill() {
    setError(undefined);
    const v = fill.trim();
    if (!PRICE.test(v) || Number(v) <= 0) return setError("Price: a number above zero like 1200 or 1200.50.");
    if (!window.confirm(`Set the price of all ${list.length} shown styles to $${v}? You can still change them before saving.`)) return;
    setVals((cur) => ({ ...cur, ...Object.fromEntries(list.map((r) => [r.id, v])) }));
  }

  function save() {
    setError(undefined);
    const items = changed.map((r) => ({ style_id: r.id, price: val(r.id) }));
    start(async () => {
      const r = await setStylePrices({ items });
      if (r.error) { setError(r.error); return; }
      setBase((cur) => ({ ...cur, ...Object.fromEntries(items.map((x) => [x.style_id, x.price])) }));
      toast.success(r.success ?? "Saved.");
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <form role="search" onSubmit={(e) => e.preventDefault()} className="grid gap-3 rounded-md border border-gold-soft bg-white p-4 sm:grid-cols-[2fr_1fr]">
        <div><label htmlFor="pq" className="block text-sm font-medium">Search</label>
          <input id="pq" value={q} autoComplete="off" placeholder="Style, type or shape" onChange={(e) => setQ(e.target.value)} className={box} /></div>
        <div><label htmlFor="pshow" className="block text-sm font-medium">Show</label>
          <select id="pshow" value={show} onChange={(e) => setShow(e.target.value as "all" | "none" | "changed")} className={box}>
            <option value="all">All styles</option><option value="none">Without a price</option><option value="changed">Changed, not saved</option></select></div>
      </form>

      <div className="flex flex-wrap items-end gap-3 rounded-md border border-gold-soft bg-parchment/50 p-4">
        <div className="min-w-[12rem]"><label htmlFor="pfill" className="block text-sm font-medium">Same price for all {list.length} shown (US$)</label>
          <input id="pfill" value={fill} inputMode="decimal" autoComplete="off" placeholder="1200.00" onChange={(e) => setFill(e.target.value)} className={box} /></div>
        <Button type="button" variant="ghost" onClick={applyFill} disabled={list.length === 0}>Apply to shown</Button>
      </div>

      {error && <Notice tone="error">{error}</Notice>}
      <p role="status" aria-live="polite" className="text-sm text-ink-soft">{list.length} {list.length === 1 ? "style" : "styles"}{list.length > LIMIT ? ` (showing the first ${LIMIT}; use search to narrow down)` : ""}</p>

      <ul className="divide-y divide-gold-soft rounded-md border border-gold-soft bg-white">
        {shown.map((r) => {
          const dirty = val(r.id) !== (base[r.id] ?? "");
          return (
            <li key={r.id} className="flex flex-wrap items-center gap-3 p-3">
              {r.thumb
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={r.thumb} alt="" loading="lazy" className="size-12 shrink-0 rounded object-cover" />
                : <div className="grid size-12 shrink-0 place-items-center rounded bg-parchment text-gold" aria-hidden><Gem className="size-5" /></div>}
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-forest">{r.style_no}</p>
                <p className="truncate text-sm text-ink-soft">{[r.type, r.shape].filter(Boolean).join(" · ") || "—"} · {r.orders} {r.orders === 1 ? "order" : "orders"}</p>
              </div>
              <div className="flex items-center gap-2">
                <label htmlFor={`p-${r.id}`} className="sr-only">Price for {r.style_no} (US$)</label>
                <span aria-hidden className="text-ink-soft">$</span>
                <input id={`p-${r.id}`} value={vals[r.id] ?? ""} inputMode="decimal" autoComplete="off" placeholder="—"
                  onChange={(e) => setVals((cur) => ({ ...cur, [r.id]: e.target.value }))}
                  className={clsx("min-h-11 w-32 rounded-md border px-3 text-right text-base", dirty ? "border-gold bg-amber-50" : "border-gold-soft bg-white")} />
              </div>
            </li>
          );
        })}
        {shown.length === 0 && <li className="p-8 text-center text-ink-soft">{rows.length === 0 ? "No styles yet." : "No styles match."}</li>}
      </ul>

      <div className="sticky bottom-3 z-10 flex items-center justify-between gap-3 rounded-xl border border-gold-soft bg-white/95 p-3 shadow-lg backdrop-blur">
        <p className="text-sm text-ink-soft" role="status">{changed.length > 0 ? `${changed.length} ${changed.length === 1 ? "price" : "prices"} changed, not saved yet.` : "All changes saved."}</p>
        <Button type="button" onClick={save} loading={pending} disabled={changed.length === 0}>Save {changed.length > 0 ? changed.length : ""} {changed.length === 1 ? "price" : "prices"}</Button>
      </div>
    </div>
  );
}
