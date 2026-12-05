import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SlidersHorizontal } from "lucide-react";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { fmtDate, num, usd } from "@/lib/ledger";
import { addDays, invoiceTotals, isIsoDate, parseTax } from "@/lib/invoice";
import { getInvoiceSettings } from "@/lib/invoice-settings";
import { Button, Field } from "@/components/ui";
import { PrintButton } from "@/components/print-button";

export const metadata: Metadata = { title: "Combined invoice" };
const KEEP = "[-webkit-print-color-adjust:exact] [print-color-adjust:exact]";
const UUID = /^[0-9a-f-]{36}$/i;
type SP = { sel?: string; memos?: string | string[]; date?: string; due?: string; tax?: string; notes?: string; buyer?: string };

export default async function CombinedInvoicePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<SP> }) {
  const session = await requirePermission("buyers.view");
  const { id } = await params;
  const sp = await searchParams;
  if (!UUID.test(id)) notFound();
  const supabase = await createClient();
  const { data: buyer } = await supabase.from("buyers").select("id,name").eq("id", id).maybeSingle();
  if (!buyer) notFound();
  const [{ data: all }, settings] = await Promise.all([
    supabase.from("memo_summary").select("id,memo_no,created_at,total_bill,total_paid,balance,payment_status").eq("buyer", buyer.name).gt("total_bill", 0).order("created_at", { ascending: true }).limit(500),
    getInvoiceSettings(),
  ]);
  const memos = all ?? [];

  // Which memos are ticked. No selection in the address = all of them. Only this buyer's memos are ever used.
  const known = new Set(memos.map((m) => String(m.id)));
  const asked = ([] as string[]).concat(sp.memos ?? []).flatMap((s) => s.split(",")).filter((s) => UUID.test(s) && known.has(s));
  const picked = sp.sel ? new Set(asked) : known;
  const chosen = memos.filter((m) => picked.has(String(m.id)));
  const chosenIds = chosen.map((m) => String(m.id));
  const owingIds = memos.filter((m) => num(m.balance) > 0).map((m) => String(m.id));

  const [{ data: orders }, { data: trades }] = chosenIds.length
    ? await Promise.all([
        supabase.from("orders").select("memo_id,sr_no,style_no,jewelry_type,diamond_shape,sale_price").in("memo_id", chosenIds).order("sr_no"),
        supabase.from("trades").select("memo_id,sr_no,item,sale_price").in("memo_id", chosenIds).order("sr_no"),
      ])
    : [{ data: [] }, { data: [] }];

  const date = isIsoDate(sp.date) ? sp.date : new Date().toISOString().slice(0, 10);
  const due = isIsoDate(sp.due) ? sp.due : addDays(date, settings.termsDays);
  const taxRate = parseTax(sp.tax) ?? settings.taxRate;
  const notes = sp.notes !== undefined ? sp.notes.trim().slice(0, 500) : settings.notes;
  const billedTo = (sp.buyer ?? "").trim().slice(0, 120) || buyer.name;

  const sections = chosen.map((m) => {
    const mid = String(m.id);
    const lines = [
      ...(orders ?? []).filter((o) => String(o.memo_id) === mid).map((o) => ({ key: `o${o.sr_no}`, title: String(o.style_no), sub: [o.jewelry_type, o.diamond_shape].filter(Boolean).join(" · "), amount: num(o.sale_price) })),
      ...(trades ?? []).filter((t) => String(t.memo_id) === mid).map((t) => ({ key: `t${t.sr_no}`, title: String(t.item), sub: "", amount: num(t.sale_price) })),
    ];
    return { m, lines };
  });
  const t = invoiceTotals(sections.flatMap((s) => s.lines.map((l) => l.amount)), taxRate, chosen.reduce((n, m) => n + num(m.total_paid), 0));
  const addressLines = settings.address.split("\n").map((l) => l.trim()).filter(Boolean);
  const label = "text-[11px] font-semibold uppercase tracking-widest text-ink-soft";
  const back = `/dashboard/buyers/${id}`;

  return (
    <div className="max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={back} className="text-sm text-gold-deep underline underline-offset-4">← Back to buyer</Link>
        <div className="flex flex-wrap items-center gap-4">
          {can(session.role, "settings.edit") && <Link href="/dashboard/settings/invoice" className="text-sm text-gold-deep underline underline-offset-4">Edit invoice settings</Link>}
          <PrintButton label="Print / Save as PDF" />
        </div>
      </div>

      <details open className="group rounded-xl border border-gold-soft bg-white shadow-sm print:hidden">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-4 text-sm font-semibold text-forest [&::-webkit-details-marker]:hidden">
          <SlidersHorizontal className="size-4" aria-hidden /> Customize this invoice
          <span className="ml-auto text-xs font-normal text-ink-soft group-open:hidden">memos, buyer name, date, due date, tax, notes</span>
        </summary>
        <form method="get" className="grid gap-3 border-t border-gold-soft p-4 sm:grid-cols-2 lg:grid-cols-4">
          <input type="hidden" name="sel" value="1" />
          <fieldset className="sm:col-span-2 lg:col-span-4">
            <legend className="text-sm font-medium">Memos on this invoice ({chosen.length} of {memos.length} ticked)</legend>
            <ul className="mt-2 grid max-h-64 gap-1 overflow-y-auto rounded-md border border-gold-soft p-2 text-sm sm:grid-cols-2">
              {memos.map((m) => (
                <li key={String(m.id)}>
                  <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded px-2 hover:bg-ivory">
                    <input type="checkbox" name="memos" value={String(m.id)} defaultChecked={picked.has(String(m.id))} className="size-5" />
                    <span className="min-w-0">Memo {m.memo_no} · {fmtDate(String(m.created_at).slice(0, 10))} · {usd.format(num(m.total_bill))} <span className="text-ink-soft">({m.payment_status})</span></span>
                  </label>
                </li>
              ))}
              {memos.length === 0 && <li className="p-2 text-ink-soft">This buyer has no billed memos.</li>}
            </ul>
            <p className="mt-2 flex flex-wrap gap-x-4 text-sm">
              <Link href={`/dashboard/buyers/${id}/invoice`} className="text-gold-deep underline underline-offset-4">Select all</Link>
              {owingIds.length > 0 && <Link href={`/dashboard/buyers/${id}/invoice?sel=1&memos=${owingIds.join(",")}`} className="text-gold-deep underline underline-offset-4">Only memos with a balance due</Link>}
            </p>
          </fieldset>
          <div className="sm:col-span-2 lg:col-span-4">
            <Field id="inv-buyer" name="buyer" label="Billed to (this invoice only)" defaultValue={billedTo} maxLength={120}
              hint={`Buyer in the ledger: ${buyer.name}. Changing the name here does not change the ledger.`} />
          </div>
          <Field id="inv-date" name="date" type="date" label="Invoice date" defaultValue={date} />
          <Field id="inv-due" name="due" type="date" label="Due date" defaultValue={due} />
          <Field id="inv-tax" name="tax" inputMode="decimal" label="Tax (%)" defaultValue={String(taxRate)} />
          <Field id="inv-notes" name="notes" label="Notes (this invoice only)" defaultValue={notes} maxLength={500} />
          <div className="flex flex-wrap items-center gap-3 sm:col-span-2 lg:col-span-4">
            <Button type="submit">Update invoice</Button>
            <span className="text-xs text-ink-soft">If you change the invoice date, check the due date too. Nothing here is saved.</span>
          </div>
        </form>
      </details>

      <article className="overflow-hidden rounded-xl border border-gold-soft bg-white text-charcoal shadow-sm print:rounded-none print:border-0 print:shadow-none">
        <div className={`h-2 bg-forest ${KEEP}`} aria-hidden />
        <div className="p-8 sm:p-12 print:p-0 print:pt-6">
          <header className="flex flex-wrap items-start justify-between gap-6">
            <div className="min-w-0">
              <p className={label}>Combined invoice</p>
              <h1 className="mt-1 font-display text-3xl text-forest">{chosen.length} {chosen.length === 1 ? "memo" : "memos"}</h1>
              <p className="mt-1 max-w-sm text-xs text-ink-soft">Memos: {chosen.map((m) => m.memo_no).join(", ") || "none"}</p>
            </div>
            <div className="text-right text-sm text-ink-soft">
              <p className="font-display text-xl text-forest">{settings.sellerName}</p>
              {addressLines.map((l, i) => <p key={i}>{l}</p>)}
              {settings.email && <p>{settings.email}</p>}
            </div>
          </header>

          <section className="mt-10 grid gap-6 rounded-lg bg-ivory p-5 text-sm sm:grid-cols-3 print:bg-transparent print:p-0 print:border-y print:border-gray-200 print:py-4">
            <div><p className={label}>Billed to</p><p className="mt-1 font-semibold text-black">{billedTo}</p></div>
            <div><p className={label}>Invoice date</p><p className="mt-1 font-medium tabular-nums">{fmtDate(date)}</p></div>
            <div><p className={label}>Due date</p><p className="mt-1 font-medium tabular-nums">{fmtDate(due)}</p></div>
          </section>

          {sections.length === 0 ? (
            <p className="mt-10 py-8 text-center text-ink-soft">No memos are ticked. Tick at least one memo above and click Update invoice.</p>
          ) : (
            <table className="mt-10 w-full text-sm">
              <thead>
                <tr className="border-b-2 border-forest text-left">
                  <th scope="col" className={`${label} pb-2`}>Description</th>
                  <th scope="col" className={`${label} pb-2 text-right`}>Qty</th>
                  <th scope="col" className={`${label} pb-2 text-right`}>Price</th>
                  <th scope="col" className={`${label} pb-2 text-right`}>Amount</th>
                </tr>
              </thead>
              {sections.map(({ m, lines }) => (
                <tbody key={String(m.id)} className="break-inside-avoid divide-y divide-gray-200">
                  <tr className={`bg-parchment ${KEEP}`}>
                    <th colSpan={4} scope="colgroup" className="px-2 py-2 text-left text-xs font-semibold">Memo {m.memo_no} · {fmtDate(String(m.created_at).slice(0, 10))}</th>
                  </tr>
                  {lines.map((l) => (
                    <tr key={l.key} className="break-inside-avoid">
                      <td className="py-3 pr-3"><p className="font-medium text-black">{l.title}</p>{l.sub && <p className="text-xs text-ink-soft">{l.sub}</p>}</td>
                      <td className="py-3 text-right tabular-nums">1</td>
                      <td className="py-3 text-right tabular-nums">{usd.format(l.amount)}</td>
                      <td className="py-3 text-right font-semibold tabular-nums text-black">{usd.format(l.amount)}</td>
                    </tr>
                  ))}
                  <tr>
                    <td colSpan={4} className="py-2 text-right text-xs text-ink-soft">
                      Memo {m.memo_no}: billed {usd.format(num(m.total_bill))} · paid {usd.format(num(m.total_paid))} · balance {usd.format(num(m.balance))}
                    </td>
                  </tr>
                </tbody>
              ))}
            </table>
          )}

          <div className="mt-6 flex justify-end break-inside-avoid">
            <dl className="w-full max-w-xs space-y-1.5 text-sm">
              <div className="flex justify-between"><dt className="text-ink-soft">Subtotal</dt><dd className="tabular-nums">{usd.format(t.subtotal)}</dd></div>
              {taxRate > 0 && <div className="flex justify-between"><dt className="text-ink-soft">Tax ({taxRate}%)</dt><dd className="tabular-nums">{usd.format(t.tax)}</dd></div>}
              <div className={`mt-2 flex items-center justify-between rounded-lg bg-forest px-4 py-3 text-ivory ${KEEP}`}>
                <dt className="text-xs font-semibold uppercase tracking-widest text-gold-soft">Total</dt>
                <dd className="font-display text-2xl tabular-nums">{usd.format(t.total)}</dd>
              </div>
              {t.paid > 0 && <div className="flex justify-between pt-2"><dt className="text-ink-soft">Paid</dt><dd className="tabular-nums">−{usd.format(t.paid)}</dd></div>}
              {t.paid > 0 && <div className="flex justify-between border-t border-gray-200 pt-2 font-semibold text-black"><dt>Balance due</dt><dd className="tabular-nums">{usd.format(t.balance)}</dd></div>}
            </dl>
          </div>

          {(notes || settings.terms) && (
            <section className="mt-12 grid gap-6 border-t border-gray-200 pt-6 text-sm sm:grid-cols-2 break-inside-avoid">
              {notes && <div><p className={label}>Notes</p><p className="mt-1 whitespace-pre-line">{notes}</p></div>}
              {settings.terms && <div><p className={label}>Terms</p><p className="mt-1 whitespace-pre-line">{settings.terms}</p></div>}
            </section>
          )}
        </div>
      </article>
    </div>
  );
}
