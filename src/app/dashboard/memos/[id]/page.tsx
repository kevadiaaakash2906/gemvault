import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, X } from "lucide-react";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { fmtDate, num, usd } from "@/lib/ledger";
import { AddPayment, VoidPayment } from "./payment-panel";
import { DeletePermanently } from "@/components/delete-permanently";
import { PrintButton } from "@/components/print-button";
import { InvoiceLink } from "@/components/invoice-link";
import { PaidBar } from "@/components/paid-bar";

export const metadata: Metadata = { title: "Memo" };
type HeldRow = { kind: string; piece_id: string; sr_no: number; label: string; held_by: string; held_since: string; company?: string };

/** Where a piece lives and what to call it: Order, Trading or P-Vinere. */
const pieceLink = (kind: string, company: string | undefined, id: string) =>
  kind === "Trade" ? `/dashboard/trading/${id}` : company === "pvinere" ? `/dashboard/pvinere/${id}` : `/dashboard/orders/${id}`;
const pieceName = (kind: string, company: string | undefined) => (kind === "Trade" ? "Trading" : company === "pvinere" ? "P-Vinere" : "Order");

export default async function MemoPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ back?: string }> }) {
  const session = await requirePermission("memos.view");
  const limited = session.role === "pv_staff";   // sees only the P-Vinere pieces on a memo, never the money
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  // Back to the same list page and filters, scrolled to this memo. Only known list settings are carried over.
  const raw = new URLSearchParams(sp.back ?? "");
  const keep = new URLSearchParams();
  for (const k of ["q", "status", "buyer", "page"]) { const v = raw.get(k); if (v) keep.set(k, v.slice(0, 120)); }
  keep.set("focus", id);
  const backHref = `/dashboard/memos?${keep.toString()}`;

  const supabase = await createClient();
  const [{ data: m }, { data: orders }, { data: trades }, { data: pays }, { data: memoRow }] = await Promise.all([
    supabase.from("memo_summary").select("*").eq("id", id).maybeSingle(),
    supabase.from("orders").select("id,sr_no,style_no,jewelry_type,sale_price,date_sold,company").eq("memo_id", id).order("sr_no"),
    supabase.from("trades").select("id,sr_no,item,sale_price,date_sold").eq("memo_id", id).order("sr_no"),
    limited ? Promise.resolve({ data: [] as Record<string, unknown>[] }) : supabase.from("payments").select("*").eq("memo_id", id).order("paid_on").order("created_at"),
    supabase.from("memos").select("buyer_id").eq("id", id).maybeSingle(),
  ]);
  if (!m) notFound();
  // Pieces out with this buyer under the same memo number. They are not on the bill until each one is sold.
  const { data: heldData } = await supabase.from("held_pieces").select("kind,piece_id,sr_no,label,held_by,held_since,company").eq("memo_no", String(m.memo_no)).order("held_since");
  const held = (heldData ?? []) as HeldRow[];
  const balance = num(m.balance);
  const received = (pays ?? []).filter((p) => !p.voided_at);
  // "Out" when nothing is sold yet and pieces are out; otherwise the payment status, plus how many are still out.
  const onlyOut = m.payment_status === "Not Sold" && held.length > 0;
  const statusText = onlyOut ? "Out" : `${m.payment_status}${held.length > 0 ? ` · ${held.length} out` : ""}`;

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          {!limited && <Link href={backHref} className="text-sm text-gold-deep underline underline-offset-4 print:hidden">← All memos</Link>}
          <h1 className="mt-1 font-display text-3xl text-forest">Memo {m.memo_no}</h1>
          <p className="text-ink-soft">{onlyOut ? "Out with" : "Sold to"} {m.buyer}</p>
          {!limited && memoRow?.buyer_id && <Link href={`/dashboard/buyers/${memoRow.buyer_id}`} className="text-sm text-gold-deep underline underline-offset-4 print:hidden">All memos and balance for this buyer</Link>}
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">{!limited && <InvoiceLink memoId={id} />}<PrintButton /></div>
      </div>

      {limited ? (
        <div className="space-y-2 rounded-md border border-gold-soft bg-white p-5">
          <dl className="grid gap-4 sm:grid-cols-2">
            <div><dt className="text-sm text-ink-soft">Value of your pieces</dt><dd className="text-xl font-medium">{usd.format(num(m.total_bill))}</dd></div>
            <div><dt className="text-sm text-ink-soft">Your pieces sold</dt><dd className="text-xl font-medium">{num(m.pieces)}{held.length > 0 ? ` · ${held.length} out` : ""}</dd></div>
          </dl>
          <p className="text-sm text-ink-soft">This memo may also hold pieces of the main company. Only your pieces are shown.</p>
        </div>
      ) : (
        <div className="space-y-4 rounded-md border border-gold-soft bg-white p-5">
          <dl className="grid gap-4 sm:grid-cols-4">
            <div><dt className="text-sm text-ink-soft">Bill</dt><dd className="text-xl font-medium">{usd.format(num(m.total_bill))}</dd></div>
            <div><dt className="text-sm text-ink-soft">Paid</dt><dd className="text-xl font-medium">{usd.format(num(m.total_paid))}</dd></div>
            <div><dt className="text-sm text-ink-soft">Balance due</dt><dd className="text-xl font-medium">{usd.format(balance)}</dd></div>
            <div><dt className="text-sm text-ink-soft">Status</dt><dd className="text-xl font-medium">{statusText}</dd></div>
          </dl>
          <PaidBar paid={num(m.total_paid)} billed={num(m.total_bill)} label="Share of this memo paid" />
        </div>
      )}

      <section aria-labelledby="pieces" className="rounded-md border border-gold-soft bg-white p-5">
        <h2 id="pieces" className="font-display text-xl text-forest">Pieces on this memo</h2>
        <ul className="mt-2 divide-y divide-gold-soft">
          {(orders ?? []).map((o) => (
            <li key={o.id} className="flex justify-between gap-3 py-2"><Link href={pieceLink("Order", o.company, o.id)} className="underline underline-offset-4">{pieceName("Order", o.company)} {o.sr_no} · {o.style_no}{o.jewelry_type ? ` · ${o.jewelry_type}` : ""}</Link><span>{o.date_sold ? `${fmtDate(o.date_sold)} · ` : ""}{usd.format(num(o.sale_price))}</span></li>
          ))}
          {(trades ?? []).map((t) => (
            <li key={t.id} className="flex justify-between gap-3 py-2"><Link href={`/dashboard/trading/${t.id}`} className="underline underline-offset-4">Trading {t.sr_no} · {t.item}</Link><span>{t.date_sold ? `${fmtDate(t.date_sold)} · ` : ""}{usd.format(num(t.sale_price))}</span></li>
          ))}
          {(orders ?? []).length + (trades ?? []).length === 0 && <li className="py-2 text-ink-soft">No pieces sold on this memo yet.</li>}
        </ul>
      </section>

      {held.length > 0 && (
        <section aria-labelledby="out-memo" className="space-y-2 rounded-md border border-amber-300 bg-amber-50 p-5">
          <h2 id="out-memo" className="font-display text-xl text-forest">Out on this memo, not billed</h2>
          <p className="text-sm">These pieces are with {held[0].held_by} but not sold. They are added to the bill only when each one is sold.</p>
          <ul className="divide-y divide-gold-soft text-sm">
            {held.map((r) => (
              <li key={`${r.kind}-${r.piece_id}`} className="flex flex-wrap justify-between gap-3 py-2">
                <Link href={pieceLink(r.kind, r.company, r.piece_id)} className="underline underline-offset-4">{pieceName(r.kind, r.company)} {r.sr_no} · {r.label}</Link>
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
            <p className="text-sm text-ink-soft">{received.length} received · {usd.format(num(m.total_paid))}</p>
          </div>
          {(pays ?? []).length === 0 ? <p className="rounded-lg border border-dashed border-gold-soft px-4 py-6 text-center text-ink-soft">No payments yet.</p> : (
            <ul className="divide-y divide-gold-soft overflow-hidden rounded-lg border border-gold-soft">
              {(pays ?? []).map((p) => (
                <li key={String(p.id)} className="flex flex-wrap items-center gap-3 p-3 sm:px-4">
                  <span className={`grid size-10 shrink-0 place-items-center rounded-full ${p.voided_at ? "bg-parchment text-ink-soft" : "bg-emerald-100 text-emerald-800"}`} aria-hidden>
                    {p.voided_at ? <X className="size-5" /> : <Check className="size-5" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className={`font-semibold ${p.voided_at ? "text-ink-soft line-through" : ""}`}>{usd.format(num(p.amount))}</p>
                    <p className="text-sm text-ink-soft">{fmtDate(p.paid_on as string)}{p.voided_at ? ` · Cancelled: ${p.void_reason}` : ""}</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${p.voided_at ? "bg-red-50 text-danger" : "bg-emerald-100 text-emerald-800"}`}>{p.voided_at ? "Cancelled" : "Received"}</span>
                  {!p.voided_at && can(session.role, "payments.void") && <div className="print:hidden"><VoidPayment paymentId={String(p.id)} /></div>}
                </li>
              ))}
            </ul>
          )}
          {can(session.role, "payments.record") && <div className="print:hidden"><AddPayment memoId={id} balance={balance} /></div>}
        </section>
      )}

      {!limited && can(session.role, "memos.delete") && (
        <div className="print:hidden"><DeletePermanently kind="memo" id={id} title="Delete this memo permanently" redirectTo="/dashboard/memos"
          blocked={held.length > 0 ? `This memo still has ${held.length} ${held.length === 1 ? "piece" : "pieces"} out with the customer. Bring ${held.length === 1 ? "it" : "them"} back or record the sale first.`
            : num(m.pieces) > 0 ? `This memo still has ${num(m.pieces)} ${num(m.pieces) === 1 ? "piece" : "pieces"} on it. Return ${num(m.pieces) === 1 ? "it" : "them"} first (open the piece, then Return this piece), and then the empty memo can be deleted.` : undefined}
          lines={["The memo, its payments and its return records are removed for good.", "Only an empty memo can be deleted, so no sale is lost.", "A full copy is kept in the audit log."]} /></div>
      )}
    </div>
  );
}
