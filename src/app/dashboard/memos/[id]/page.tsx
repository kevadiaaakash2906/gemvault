import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, X } from "lucide-react";
import clsx from "clsx";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { fmtDate, num, usd } from "@/lib/ledger";
import { ageTone, daysWaiting, waitingLabel } from "@/lib/reports";
import { AddPayment, VoidPayment } from "./payment-panel";
import { DeletePermanently } from "@/components/delete-permanently";
import { PrintButton } from "@/components/print-button";
import { InvoiceLink } from "@/components/invoice-link";
import { PaidBar } from "@/components/paid-bar";

export const metadata: Metadata = { title: "Memo" };
type HeldRow = { kind: string; piece_id: string; sr_no: number; label: string; held_by: string; held_since: string; company?: string };
const TONE = { ok: "text-ink-soft", amber: "font-medium text-amber-700", red: "font-semibold text-danger" } as const;
const BADGE: Record<string, string> = { Order: "bg-parchment text-forest", Trading: "bg-sky-100 text-sky-900", "P-Vinere": "bg-amber-100 text-amber-900" };
const round2 = (n: number) => Math.round(n * 100) / 100;

/** Where a piece lives and what to call it: Order, Trading or P-Vinere. */
const pieceLink = (kind: string, company: string | undefined, id: string) =>
  kind === "Trade" ? `/dashboard/trading/${id}` : company === "pvinere" ? `/dashboard/pvinere/${id}` : `/dashboard/orders/${id}`;
const pieceName = (kind: string, company: string | undefined) => (kind === "Trade" ? "Trading" : company === "pvinere" ? "P-Vinere" : "Order");

export default async function MemoPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requirePermission("memos.view");
  const limited = session.role === "pv_staff";   // sees only the P-Vinere pieces on a memo, never the money
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const [{ data: m }, { data: orders }, { data: trades }, { data: pays }] = await Promise.all([
    supabase.from("memo_list").select("*").eq("id", id).maybeSingle(),
    supabase.from("orders").select("id,sr_no,style_no,jewelry_type,sale_price,date_sold,company").eq("memo_id", id).order("sr_no"),
    supabase.from("trades").select("id,sr_no,item,sale_price,date_sold").eq("memo_id", id).order("sr_no"),
    limited ? Promise.resolve({ data: [] as Record<string, unknown>[] }) : supabase.from("payments").select("*").eq("memo_id", id).order("paid_on").order("created_at"),
  ]);
  if (!m) notFound();
  const { data: heldData } = await supabase.from("held_pieces").select("kind,piece_id,sr_no,label,held_by,held_since,company").eq("memo_no", String(m.memo_no)).order("held_since");
  const held = (heldData ?? []) as HeldRow[];

  const bill = num(m.total_bill);
  const paid = num(m.total_paid);
  const balance = num(m.balance);
  const isOpen = balance > 0.004;
  const onlyOut = m.payment_status === "Not Sold" && held.length > 0;
  const statusText = onlyOut ? "Out" : m.payment_status === "Not Sold" ? "Empty" : `${m.payment_status}${held.length > 0 ? ` · ${held.length} out` : ""}`;
  const statusTone = statusText.startsWith("Paid") ? "bg-emerald-100 text-emerald-900" : statusText.startsWith("Partial") ? "bg-amber-100 text-amber-900"
    : statusText.startsWith("Unpaid") ? "bg-red-100 text-red-900" : statusText.startsWith("Out") ? "bg-sky-100 text-sky-900" : "bg-parchment text-ink-soft";
  const waiting = isOpen ? daysWaiting(m.billed_on) : null;

  const pieces = [
    ...(orders ?? []).map((o) => ({ key: `o${o.id}`, kind: pieceName("Order", o.company), href: pieceLink("Order", o.company, o.id), no: o.sr_no, label: `${o.style_no}${o.jewelry_type ? ` · ${o.jewelry_type}` : ""}`, date: o.date_sold, price: num(o.sale_price) })),
    ...(trades ?? []).map((t) => ({ key: `t${t.id}`, kind: "Trading", href: `/dashboard/trading/${t.id}`, no: t.sr_no, label: String(t.item), date: t.date_sold, price: num(t.sale_price) })),
  ];

  // Payment timeline: each received payment shows what was still owed after it.
  const timeline = (pays ?? []).reduce<{ p: NonNullable<typeof pays>[number]; after: number }[]>((acc, p) => {
    const before = acc.length ? acc[acc.length - 1].after : bill;
    acc.push({ p, after: p.voided_at ? before : round2(before - num(p.amount)) });
    return acc;
  }, []);
  const received = timeline.filter((x) => !x.p.voided_at).length;

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          {!limited && <Link href="/dashboard/memos" className="text-sm text-gold-deep underline underline-offset-4 print:hidden">← All memos</Link>}
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="font-display text-3xl text-forest">Memo {m.memo_no}</h1>
            <span className={`rounded px-2 py-0.5 text-sm font-semibold ${statusTone}`}>{statusText}</span>
          </div>
          <p className="text-ink-soft">
            {onlyOut ? "Out with" : "Sold to"} {limited ? m.buyer : <Link href={`/dashboard/buyers/${m.buyer_id}`} className="underline underline-offset-4 print:no-underline">{m.buyer}</Link>}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          {!limited && isOpen && can(session.role, "payments.record") && (
            <a href="#record-payment" className="inline-flex min-h-11 items-center rounded-md bg-forest px-4 text-sm font-semibold text-ivory hover:bg-forest-deep">Record payment</a>
          )}
          {!limited && <InvoiceLink memoId={id} />}
          <PrintButton />
        </div>
      </div>

      {limited ? (
        <div className="space-y-2 rounded-md border border-gold-soft bg-white p-5">
          <dl className="grid gap-4 sm:grid-cols-2">
            <div><dt className="text-sm text-ink-soft">Value of your pieces</dt><dd className="text-xl font-medium">{usd.format(bill)}</dd></div>
            <div><dt className="text-sm text-ink-soft">Your pieces sold</dt><dd className="text-xl font-medium">{num(m.pieces)}{held.length > 0 ? ` · ${held.length} out` : ""}</dd></div>
          </dl>
          <p className="text-sm text-ink-soft">This memo may also hold pieces of the main company. Only your pieces are shown.</p>
        </div>
      ) : (
        <section aria-label="Money" className="space-y-4 rounded-xl border border-gold-soft bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm text-ink-soft">{isOpen ? "Balance due" : bill > 0 ? "Fully paid" : "Nothing billed yet"}</p>
              <p className={clsx("font-display text-4xl sm:text-5xl", isOpen ? "text-forest" : "text-emerald-700")}>{usd.format(balance)}</p>
              {waiting !== null && (
                <p className={clsx("mt-1 text-sm", TONE[ageTone(waiting)])}>
                  {waiting === 0 ? "Billed today" : `Waiting ${waitingLabel(waiting)}`} · since {fmtDate(m.billed_on)}
                </p>
              )}
            </div>
            <dl className="flex gap-6 text-sm">
              <div><dt className="text-ink-soft">Billed</dt><dd className="font-semibold">{usd.format(bill)}</dd></div>
              <div><dt className="text-ink-soft">Paid</dt><dd className="font-semibold">{usd.format(paid)}</dd></div>
            </dl>
          </div>
          <PaidBar paid={paid} billed={bill} label="Share of this memo paid" />
        </section>
      )}

      <section aria-labelledby="pieces" className="rounded-md border border-gold-soft bg-white p-5">
        <h2 id="pieces" className="font-display text-xl text-forest">Pieces on this bill</h2>
        <ul className="mt-2 divide-y divide-gold-soft">
          {pieces.map((p) => (
            <li key={p.key} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
              <div className="flex min-w-0 items-center gap-3">
                <span className={`shrink-0 rounded px-1.5 py-0.5 text-xs font-medium ${BADGE[p.kind]}`}>{p.kind}</span>
                <Link href={p.href} className="min-w-0 truncate underline underline-offset-4">#{p.no} · {p.label}</Link>
              </div>
              <span className="shrink-0 text-sm">{p.date ? <span className="text-ink-soft">{fmtDate(p.date)} · </span> : null}<strong>{usd.format(p.price)}</strong></span>
            </li>
          ))}
          {pieces.length === 0 && <li className="py-2 text-ink-soft">No pieces sold on this memo yet.</li>}
        </ul>
      </section>

      {held.length > 0 && (
        <section aria-labelledby="out-memo" className="space-y-2 rounded-md border border-amber-300 bg-amber-50 p-5">
          <h2 id="out-memo" className="font-display text-xl text-forest">Out on this memo, not billed</h2>
          <p className="text-sm">These pieces are with {held[0].held_by} but not sold. Each is added to the bill only when it is sold.</p>
          <ul className="divide-y divide-gold-soft text-sm">
            {held.map((r) => (
              <li key={`${r.kind}-${r.piece_id}`} className="flex flex-wrap items-center justify-between gap-3 py-2">
                <div className="flex items-center gap-3">
                  <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${BADGE[pieceName(r.kind, r.company)]}`}>{pieceName(r.kind, r.company)}</span>
                  <Link href={pieceLink(r.kind, r.company, r.piece_id)} className="underline underline-offset-4">#{r.sr_no} · {r.label}</Link>
                </div>
                <span className="text-ink-soft">Since {fmtDate(r.held_since)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!limited && (
        <section aria-labelledby="payments" className="space-y-5 rounded-xl border border-gold-soft bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="payments" className="font-display text-xl text-forest">Payments</h2>
            <p className="text-sm text-ink-soft">{received} received · {usd.format(paid)}</p>
          </div>
          {can(session.role, "payments.record") && (
            <div id="record-payment" className="scroll-mt-6 print:hidden"><AddPayment memoId={id} balance={balance} /></div>
          )}
          {timeline.length === 0 ? <p className="rounded-lg border border-dashed border-gold-soft px-4 py-6 text-center text-ink-soft">No payments yet.</p> : (
            <ul className="divide-y divide-gold-soft overflow-hidden rounded-lg border border-gold-soft">
              {timeline.map(({ p, after }) => (
                <li key={String(p.id)} className="flex flex-wrap items-center gap-3 p-3 sm:px-4">
                  <span className={`grid size-10 shrink-0 place-items-center rounded-full ${p.voided_at ? "bg-parchment text-ink-soft" : "bg-emerald-100 text-emerald-800"}`} aria-hidden>
                    {p.voided_at ? <X className="size-5" /> : <Check className="size-5" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className={`font-semibold ${p.voided_at ? "text-ink-soft line-through" : ""}`}>{usd.format(num(p.amount))}</p>
                    <p className="text-sm text-ink-soft">
                      {fmtDate(p.paid_on as string)}
                      {p.voided_at ? ` · Cancelled: ${p.void_reason}` : ` · ${after <= 0.004 ? "paid in full" : `${usd.format(after)} still due after this`}`}
                    </p>
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${p.voided_at ? "bg-red-50 text-danger" : "bg-emerald-100 text-emerald-800"}`}>{p.voided_at ? "Cancelled" : "Received"}</span>
                  {!p.voided_at && can(session.role, "payments.void") && <div className="print:hidden"><VoidPayment paymentId={String(p.id)} /></div>}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {!limited && can(session.role, "memos.delete") && (
        <section aria-labelledby="danger" className="space-y-2 print:hidden">
          <h2 id="danger" className="text-xs font-semibold uppercase tracking-wider text-danger">Danger zone</h2>
          <DeletePermanently kind="memo" id={id} title="Delete this memo permanently" redirectTo="/dashboard/memos"
            blocked={held.length > 0 ? `This memo still has ${held.length} ${held.length === 1 ? "piece" : "pieces"} out with the customer. Bring ${held.length === 1 ? "it" : "them"} back or record the sale first.`
              : num(m.pieces) > 0 ? `This memo still has ${num(m.pieces)} ${num(m.pieces) === 1 ? "piece" : "pieces"} on it. Return ${num(m.pieces) === 1 ? "it" : "them"} first (open the piece, then Return this piece), and then the empty memo can be deleted.` : undefined}
            lines={["The memo, its payments and its return records are removed for good.", "Only an empty memo can be deleted, so no sale is lost.", "A full copy is kept in the audit log."]} />
        </section>
      )}
    </div>
  );
}
