"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import Link from "next/link";
import clsx from "clsx";
import { CheckCircle2, ChevronUp, Gem, Mail, MessageCircle, Minus, Plus, Trash2, X } from "lucide-react";
import { InventoryBrowser, type CatalogueItem, type ListControl } from "@/components/inventory-browser";
import { Button, Notice } from "@/components/site/form-controls";
import { submitBuyerRequest } from "@/app/actions/buyer-requests";
import { MAX_LIST, MAX_QTY, REQUEST_KINDS, REQUEST_KIND_LABEL, cleanList, mailtoLink, requestMessage, type ListItem, type RequestKind, type RequestLine } from "@/lib/buyer-requests";
import { SITE, whatsappLink } from "@/lib/site";

/* The list lives in this browser (localStorage), so it survives page reloads and signing in again on the same device. */
const KEY = "vinere-enquiry-list";
const listeners = new Set<() => void>();
const readRaw = () => { try { return window.localStorage.getItem(KEY) ?? "[]"; } catch { return "[]"; } };
function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => { if (e.key === KEY) cb(); };
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(cb); window.removeEventListener("storage", onStorage); };
}
function writeList(items: ListItem[]) {
  try { window.localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* private mode: the list just won't persist */ }
  listeners.forEach((l) => l());
}
function parse(raw: string): ListItem[] { try { return cleanList(JSON.parse(raw)); } catch { return []; } }

type Sent = { kind: RequestKind; lines: RequestLine[]; note: string };

/** Short names for the three choices, with the full wording shown under them. */
const KIND_SHORT: Record<RequestKind, string> = { enquiry: "Ask", hold: "Hold", memo: "Memo" };

/** A small round picture of a design on the list, or a gem when it has none. */
function Thumb({ url, className }: { url: string | null | undefined; className?: string }) {
  return url
    // eslint-disable-next-line @next/next/no-img-element
    ? <img src={url} alt="" className={clsx("shrink-0 rounded-full object-cover", className)} />
    : <span className={clsx("grid shrink-0 place-items-center rounded-full bg-parchment text-gold", className)}><Gem className="size-1/2" aria-hidden /></span>;
}

/** The buyer catalogue plus "My list": tick designs, then send them to us as an enquiry or a hold or memo request. */
export function BuyerCatalogue({ items, from }: { items: CatalogueItem[]; from: string }) {
  const raw = useSyncExternalStore(subscribe, readRaw, () => "[]");
  const list = useMemo(() => parse(raw), [raw]);
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<RequestKind>("enquiry");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string>();
  const [sent, setSent] = useState<Sent | null>(null);
  const [pending, start] = useTransition();
  const [full, setFull] = useState(false);
  // The design just taken off the list, so a slip of the thumb can be undone for a few seconds.
  const [undo, setUndo] = useState<{ item: ListItem; at: number } | null>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const takeOff = useCallback((key: string) => {
    const cur = parse(readRaw());
    const at = cur.findIndex((i) => i.key === key);
    if (at < 0) return;
    writeList(cur.filter((i) => i.key !== key));
    setFull(false);
    setUndo({ item: cur[at], at });
    if (undoTimer.current) clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => setUndo(null), 6000);
  }, []);
  const restore = () => {
    if (!undo) return;
    const cur = parse(readRaw()).filter((i) => i.key !== undo.item.key);
    cur.splice(Math.min(undo.at, cur.length), 0, undo.item);
    writeList(cur);
    setUndo(null);
  };
  useEffect(() => () => { if (undoTimer.current) clearTimeout(undoTimer.current); }, []);

  const keys = useMemo(() => new Set(list.map((i) => i.key)), [list]);
  // A picture for each design: its photo, else a video's still.
  const pic = useMemo(() => new Map(items.map((i) => [i.key, i.imageUrl ?? i.media?.find((m) => m.thumb)?.thumb ?? null] as const)), [items]);
  const toggle = useCallback((item: CatalogueItem) => {
    const cur = parse(readRaw());
    if (cur.some((i) => i.key === item.key)) { takeOff(item.key); return; }
    if (cur.length >= MAX_LIST) { setFull(true); return; }
    writeList([...cur, { key: item.key, title: item.title, kind: item.kind, qty: 1 }]);
  }, [takeOff]);
  const control: ListControl = useMemo(() => ({ has: (k) => keys.has(k), toggle }), [keys, toggle]);
  const setQty = (key: string, qty: number) => writeList(list.map((i) => (i.key === key ? { ...i, qty: Math.min(MAX_QTY, Math.max(1, qty || 1)) } : i)));
  const remove = takeOff;

  const close = () => { setOpen(false); setError(undefined); setSent(null); };
  const send = () => start(async () => {
    setError(undefined);
    const lines = list.map(({ title, kind: k, qty }) => ({ title, kind: k, qty }));
    const r = await submitBuyerRequest({ kind, items: lines, note: note.trim() || undefined });
    if (r.error) { setError(r.error); return; }
    setSent({ kind, lines, note: note.trim() });
    writeList([]);
    setNote("");
    setFull(false);
  });

  const total = list.reduce((n, i) => n + i.qty, 0);
  const mail = sent ? mailtoLink(SITE.email, sent.kind, sent.lines, sent.note, from) : null;
  const wa = sent ? whatsappLink(requestMessage(sent.kind, sent.lines, sent.note, from)) : null;

  return (
    <>
      <InventoryBrowser items={items} list={control} />

      {full && <p role="alert" className="fixed inset-x-4 bottom-24 z-40 mx-auto max-w-md rounded-md bg-amber-100 px-4 py-2 text-center text-sm text-amber-900 shadow">Your list is full ({MAX_LIST} designs). Send it, or remove a design first.</p>}

      {list.length > 0 && !open && (
        <>
          {/* Room under the last cards, so the bar never covers them. */}
          <div className="h-24 print:hidden" aria-hidden />
          <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gold-soft bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-12px_30px_-18px_rgba(0,0,0,0.35)] backdrop-blur print:hidden">
            <button type="button" onClick={() => setOpen(true)} className="pop-in mx-auto flex w-full max-w-3xl items-center gap-3 px-4 py-3 text-left">
              <span className="flex -space-x-3" aria-hidden>
                {list.slice(0, 3).map((i) => <Thumb key={i.key} url={pic.get(i.key)} className="size-10 border-2 border-white" />)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium text-forest">My list</span>
                <span className="block truncate text-sm text-ink-soft">{list.length} {list.length === 1 ? "design" : "designs"} chosen</span>
              </span>
              <span className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-forest px-5 text-sm font-semibold text-ivory">Review <ChevronUp className="size-4" aria-hidden /></span>
            </button>
          </div>
        </>
      )}

      {open && (
        <div className="fade-in fixed inset-0 z-50 flex items-end justify-center bg-black/60 print:hidden sm:items-center sm:p-4" onClick={close}>
          <div role="dialog" aria-modal="true" aria-labelledby="my-list-title" onClick={(e) => e.stopPropagation()}
            className="pop-in relative flex max-h-[92dvh] w-full flex-col overflow-y-auto overscroll-contain rounded-t-3xl bg-white shadow-2xl sm:max-w-lg sm:rounded-2xl">
            <div className="sticky top-0 z-10 border-b border-gold-soft bg-white/95 px-5 pb-3 pt-2 backdrop-blur">
              <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-gold-soft sm:hidden" aria-hidden />
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2 id="my-list-title" className="font-display text-2xl text-forest">{sent ? "Request sent" : "My list"}</h2>
                  {!sent && list.length > 0 && <p className="text-sm text-ink-soft">{list.length} {list.length === 1 ? "design" : "designs"} · {total} {total === 1 ? "piece" : "pieces"}</p>}
                </div>
                <button type="button" onClick={close} aria-label="Close" className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-parchment"><X className="size-5" aria-hidden /></button>
              </div>
            </div>

            {sent ? (
              <div className="space-y-5 p-6">
                <p className="flex items-start gap-3 text-forest"><CheckCircle2 className="mt-0.5 size-6 shrink-0" aria-hidden /> <span>Thank you. Your request ({sent.lines.length} {sent.lines.length === 1 ? "design" : "designs"}) has reached our team, and we will reply shortly. You can follow it under <Link href="/portal/requests" className="font-medium underline underline-offset-4">My requests</Link>.</span></p>
                {sent.kind !== "enquiry" && <p className="text-sm text-ink-soft">Nothing is reserved until we confirm it with you.</p>}
                {(mail || wa) && (
                  <div className="space-y-2">
                    <p className="text-sm text-ink-soft">Want a copy in your own inbox or chat? Send it to us this way too:</p>
                    <div className="flex flex-wrap gap-2">
                      {mail && <a href={mail} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-gold-soft px-4 text-sm font-medium hover:bg-parchment"><Mail className="size-4" aria-hidden /> Email</a>}
                      {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-md border border-gold-soft px-4 text-sm font-medium hover:bg-parchment"><MessageCircle className="size-4" aria-hidden /> WhatsApp</a>}
                    </div>
                  </div>
                )}
                <div className="flex justify-end"><Button type="button" onClick={close}>Back to the catalogue</Button></div>
              </div>
            ) : list.length === 0 ? (
              <p className="p-6 text-ink-soft">Your list is empty. Tap + on any design to add it.</p>
            ) : (
              <>
                <ul className="divide-y divide-gold-soft px-5">
                  {list.map((i) => (
                    <li key={i.key} className="flex items-center gap-3 py-2.5">
                      <Thumb url={pic.get(i.key)} className="size-11" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{i.title}</p>
                        {i.kind === "Trading" && <p className="text-xs text-ink-soft">Trading piece</p>}
                      </div>
                      <div className="flex items-center rounded-full border border-gold-soft" role="group" aria-label={`Quantity of ${i.title}`}>
                        <button type="button" onClick={() => setQty(i.key, i.qty - 1)} disabled={i.qty <= 1} aria-label="One fewer" className="grid size-9 place-items-center rounded-full disabled:opacity-30"><Minus className="size-3.5" aria-hidden /></button>
                        <span className="w-6 text-center text-sm tabular-nums" aria-live="polite">{i.qty}</span>
                        <button type="button" onClick={() => setQty(i.key, i.qty + 1)} disabled={i.qty >= MAX_QTY} aria-label="One more" className="grid size-9 place-items-center rounded-full disabled:opacity-30"><Plus className="size-3.5" aria-hidden /></button>
                      </div>
                      <button type="button" onClick={() => remove(i.key)} aria-label={`Remove ${i.title}`} className="grid size-9 place-items-center rounded-full text-ink-soft hover:bg-parchment hover:text-danger"><Trash2 className="size-4" aria-hidden /></button>
                    </li>
                  ))}
                </ul>

                <div className="space-y-4 border-t border-gold-soft bg-parchment/40 px-5 py-4">
                  <fieldset>
                    <legend className="text-sm font-medium">What would you like us to do?</legend>
                    <div className="mt-2 grid grid-cols-3 gap-1 rounded-full border border-gold-soft bg-white p-1">
                      {REQUEST_KINDS.map((k) => (
                        <label key={k} className={clsx("flex min-h-10 cursor-pointer items-center justify-center rounded-full text-sm font-medium transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-forest",
                          kind === k ? "bg-forest text-ivory" : "text-ink hover:bg-parchment")}>
                          <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} className="sr-only" />
                          {KIND_SHORT[k]}
                        </label>
                      ))}
                    </div>
                    <p className="mt-1.5 text-sm text-ink-soft">{REQUEST_KIND_LABEL[kind]}.</p>
                  </fieldset>
                  <div className="space-y-1.5">
                    <label htmlFor="list-note" className="block text-sm font-medium">Note <span className="font-normal text-ink-soft">(optional)</span></label>
                    <textarea id="list-note" rows={2} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Sizes, metal colour, delivery date…" className="block w-full rounded-xl border border-gold-soft bg-white px-3 py-2 text-base" />
                  </div>
                  {error && <Notice tone="error">{error}</Notice>}
                </div>

                <div className="sticky bottom-0 border-t border-gold-soft bg-white/95 px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur">
                  <Button type="button" loading={pending} onClick={send} className="w-full">Send {list.length} {list.length === 1 ? "design" : "designs"} to Vinere</Button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
      {undo && (
        <div role="status" className="pop-in fixed inset-x-0 bottom-24 z-[60] flex justify-center px-4 print:hidden">
          <div className="flex max-w-md items-center gap-4 rounded-full bg-noir py-2 pl-5 pr-2 text-sm text-white shadow-2xl">
            <span className="min-w-0 truncate">Removed {undo.item.title}</span>
            <button type="button" onClick={restore} className="min-h-10 shrink-0 rounded-full bg-white/15 px-4 font-semibold hover:bg-white/25">Undo</button>
          </div>
        </div>
      )}
    </>
  );
}
