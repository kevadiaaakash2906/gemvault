"use client";

import { useCallback, useMemo, useState, useSyncExternalStore, useTransition } from "react";
import Link from "next/link";
import clsx from "clsx";
import { CheckCircle2, ListChecks, Mail, MessageCircle, Minus, Plus, Trash2, X } from "lucide-react";
import { InventoryBrowser, type CatalogueItem, type ListControl } from "@/components/inventory-browser";
import { Button, Notice } from "@/components/ui";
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

  const keys = useMemo(() => new Set(list.map((i) => i.key)), [list]);
  const toggle = useCallback((item: CatalogueItem) => {
    const cur = parse(readRaw());
    if (cur.some((i) => i.key === item.key)) { writeList(cur.filter((i) => i.key !== item.key)); setFull(false); return; }
    if (cur.length >= MAX_LIST) { setFull(true); return; }
    writeList([...cur, { key: item.key, title: item.title, kind: item.kind, qty: 1 }]);
  }, []);
  const control: ListControl = useMemo(() => ({ has: (k) => keys.has(k), toggle }), [keys, toggle]);
  const setQty = (key: string, qty: number) => writeList(list.map((i) => (i.key === key ? { ...i, qty: Math.min(MAX_QTY, Math.max(1, qty || 1)) } : i)));
  const remove = (key: string) => { writeList(list.filter((i) => i.key !== key)); setFull(false); };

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
        <div className="fixed inset-x-0 bottom-4 z-40 flex justify-center px-4 print:hidden">
          <button type="button" onClick={() => setOpen(true)} className="pop-in inline-flex min-h-12 items-center gap-3 rounded-full bg-forest px-6 text-sm font-semibold text-ivory shadow-xl hover:bg-forest-deep">
            <ListChecks className="size-5" aria-hidden />
            My list: {list.length} {list.length === 1 ? "design" : "designs"}
            <span className="rounded-full bg-white/15 px-3 py-1">Review and send</span>
          </button>
        </div>
      )}

      {open && (
        <div className="fade-in fixed inset-0 z-50 grid place-items-center bg-black/60 p-4 print:hidden" onClick={close}>
          <div role="dialog" aria-modal="true" aria-labelledby="my-list-title" onClick={(e) => e.stopPropagation()} className="pop-in relative flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gold-soft px-6 py-4">
              <h2 id="my-list-title" className="font-display text-2xl text-forest">{sent ? "Request sent" : "My list"}</h2>
              <button type="button" onClick={close} aria-label="Close" className="grid size-11 place-items-center rounded-full hover:bg-parchment"><X className="size-5" aria-hidden /></button>
            </div>

            {sent ? (
              <div className="space-y-5 overflow-auto p-6">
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
                <ul className="divide-y divide-gold-soft overflow-auto px-6">
                  {list.map((i) => (
                    <li key={i.key} className="flex items-center gap-3 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{i.title}</p>
                        {i.kind === "Trading" && <p className="text-xs text-ink-soft">Trading piece</p>}
                      </div>
                      <div className="flex items-center gap-1" role="group" aria-label={`Quantity of ${i.title}`}>
                        <button type="button" onClick={() => setQty(i.key, i.qty - 1)} disabled={i.qty <= 1} aria-label="One fewer" className="grid size-9 place-items-center rounded-full border border-gold-soft disabled:opacity-40"><Minus className="size-4" aria-hidden /></button>
                        <span className="w-8 text-center tabular-nums" aria-live="polite">{i.qty}</span>
                        <button type="button" onClick={() => setQty(i.key, i.qty + 1)} disabled={i.qty >= MAX_QTY} aria-label="One more" className="grid size-9 place-items-center rounded-full border border-gold-soft disabled:opacity-40"><Plus className="size-4" aria-hidden /></button>
                      </div>
                      <button type="button" onClick={() => remove(i.key)} aria-label={`Remove ${i.title}`} className="grid size-10 place-items-center rounded-full text-ink-soft hover:bg-parchment hover:text-danger"><Trash2 className="size-4" aria-hidden /></button>
                    </li>
                  ))}
                </ul>
                <div className="space-y-4 border-t border-gold-soft p-6">
                  <fieldset className="space-y-2">
                    <legend className="text-sm font-medium">What would you like us to do?</legend>
                    <div className="grid gap-2 sm:grid-cols-3">
                      {REQUEST_KINDS.map((k) => (
                        <label key={k} className={clsx("flex min-h-11 cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm", kind === k ? "border-forest bg-parchment font-medium" : "border-gold-soft")}>
                          <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} className="accent-forest" />
                          {REQUEST_KIND_LABEL[k]}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <div className="space-y-1.5">
                    <label htmlFor="list-note" className="block text-sm font-medium">Note (optional)</label>
                    <textarea id="list-note" rows={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Sizes, metal colour, delivery date…" className="block w-full rounded-md border border-gold-soft bg-white px-3 py-2 text-base" />
                  </div>
                  {error && <Notice tone="error">{error}</Notice>}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm text-ink-soft">{list.length} {list.length === 1 ? "design" : "designs"}, {total} {total === 1 ? "piece" : "pieces"}</p>
                    <Button type="button" loading={pending} onClick={send}>Send to Vinere</Button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
