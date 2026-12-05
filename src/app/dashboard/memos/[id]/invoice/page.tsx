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

export const metadata: Metadata = { title: "Invoice" };
const KEEP = "[-webkit-print-color-adjust:exact] [print-color-adjust:exact]";
type SP = { date?: string; due?: string; tax?: string; notes?: string; buyer?: string };

export default async function InvoicePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<SP> }) {
  const session = await requirePermission("memos.view");
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const [{ data: m }, { data: orders }, { data: trades }, settings] = await Promise.all([
    supabase.from("memo_summary").select("*").eq("id", id).maybeSingle(),
    supabase.from("orders").select("sr_no,style_no,jewelry_type,diamond_shape,sale_price").eq("memo_id", id).order("sr_no"),
    supabase.from("trades").select("sr_no,item,sale_price").eq("memo_id", id).order("sr_no"),
    getInvoiceSettings(),
  ]);
  if (!m) notFound();

  // This invoice only: anything typed in the panel above overrides the saved settings.
  const customised = !!(sp.date || sp.due || sp.tax || sp.notes !== undefined || sp.buyer !== undefined);
  const date = isIsoDate(sp.date) ? sp.date : new Date().toISOString().slice(0, 10);
  const due = isIsoDate(sp.due) ? sp.due : addDays(date, settings.termsDays);
  const taxRate = parseTax(sp.tax) ?? settings.taxRate;
  const notes = sp.notes !== undefined ? sp.notes.trim().slice(0, 500) : settings.notes;
  // The buyer's real name stays on the memo; only this printed invoice shows the name typed here.
  const billedTo = (sp.buyer ?? "").trim().slice(0, 120) || String(m.buyer);

  const lines = [
    ...(orders ?? []).map((o) => ({ key: `o${o.sr_no}`, title: String(o.style_no), sub: [o.jewelry_type, o.diamond_shape].filter(Boolean).join(" · "), amount: num(o.sale_price) })),
    ...(trades ?? []).map((t) => ({ key: `t${t.sr_no}`, title: String(t.item), sub: "", amount: num(t.sale_price) })),
  ];
  const t = invoiceTotals(lines.map((l) => l.amount), taxRate, num(m.total_paid));
  const addressLines = settings.address.split("\n").map((l) => l.trim()).filter(Boolean);
  const label = "text-[11px] font-semibold uppercase tracking-widest text-ink-soft";

  return (
    <div className="max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={`/dashboard/memos/${id}`} className="text-sm text-gold-deep underline underline-offset-4">← Back to memo</Link>
        <div className="flex flex-wrap items-center gap-4">
          {can(session.role, "settings.edit") && <Link href="/dashboard/settings/invoice" className="text-sm text-gold-deep underline underline-offset-4">Edit invoice settings</Link>}
          <PrintButton label="Print / Save as PDF" />
        </div>
      </div>

      <details open={customised} className="group rounded-xl border border-gold-soft bg-white shadow-sm print:hidden">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-4 text-sm font-semibold text-forest [&::-webkit-details-marker]:hidden">
          <SlidersHorizontal className="size-4" aria-hidden /> Customize this invoice
          <span className="ml-auto text-xs font-normal text-ink-soft group-open:hidden">buyer name, date, due date, tax, notes</span>
        </summary>
        <form method="get" className="grid gap-3 border-t border-gold-soft p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2 lg:col-span-4">
            <Field id="inv-buyer" name="buyer" label="Billed to (this invoice only)" defaultValue={billedTo} maxLength={120}
              hint={`Memo buyer: ${m.buyer}. Changing the name here does not change the buyer in the ledger.`} />
          </div>
          <Field id="inv-date" name="date" type="date" label="Invoice date" defaultValue={date} />
          <Field id="inv-due" name="due" type="date" label="Due date" defaultValue={due} />
          <Field id="inv-tax" name="tax" inputMode="decimal" label="Tax (%)" defaultValue={String(taxRate)} />
          <Field id="inv-notes" name="notes" label="Notes (this invoice only)" defaultValue={notes} maxLength={500} />
          <div className="flex flex-wrap items-center gap-3 sm:col-span-2 lg:col-span-4">
            <Button type="submit">Update invoice</Button>
            <Link href={`/dashboard/memos/${id}/invoice`} className="text-sm text-gold-deep underline underline-offset-4">Reset to saved settings</Link>
            <span className="text-xs text-ink-soft">If you change the invoice date, check the due date too. Nothing here is saved.</span>
          </div>
        </form>
      </details>

      <article className="overflow-hidden rounded-xl border border-gold-soft bg-white text-charcoal shadow-sm print:rounded-none print:border-0 print:shadow-none">
        <div className={`h-2 bg-forest ${KEEP}`} aria-hidden />
        <div className="p-8 sm:p-12 print:p-0 print:pt-6">
          <header className="flex flex-wrap items-start justify-between gap-6">
            <div>
              <p className={label}>Invoice</p>
              <h1 className="mt-1 font-display text-4xl text-forest">INV-{m.memo_no}</h1>
            </div>
            <div className="text-right text-sm text-ink-soft">
              <p className="font-display text-xl text-forest">{settings.sellerName}</p>
              {addressLines.map((l, i) => <p key={i}>{l}</p>)}
              {settings.email && <p>{settings.email}</p>}
            </div>
          </header>

          <section className="mt-10 grid gap-6 rounded-lg bg-ivory p-5 text-sm sm:grid-cols-3 print:bg-transparent print:p-0 print:border-y print:border-gray-200 print:py-4">
            <div>
              <p className={label}>Billed to</p>
              <p className="mt-1 font-semibold text-black">{billedTo}</p>
            </div>
            <div>
              <p className={label}>Invoice date</p>
              <p className="mt-1 font-medium tabular-nums">{fmtDate(date)}</p>
            </div>
            <div>
              <p className={label}>Due date</p>
              <p className="mt-1 font-medium tabular-nums">{fmtDate(due)}</p>
            </div>
          </section>

          <table className="mt-10 w-full text-sm">
            <thead>
              <tr className="border-b-2 border-forest text-left">
                <th scope="col" className={`${label} pb-2`}>Description</th>
                <th scope="col" className={`${label} pb-2 text-right`}>Qty</th>
                <th scope="col" className={`${label} pb-2 text-right`}>Price</th>
                <th scope="col" className={`${label} pb-2 text-right`}>Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {lines.map((l) => (
                <tr key={l.key} className="break-inside-avoid">
                  <td className="py-3.5 pr-3">
                    <p className="font-medium text-black">{l.title}</p>
                    {l.sub && <p className="text-xs text-ink-soft">{l.sub}</p>}
                  </td>
                  <td className="py-3.5 text-right tabular-nums">1</td>
                  <td className="py-3.5 text-right tabular-nums">{usd.format(l.amount)}</td>
                  <td className="py-3.5 text-right font-semibold tabular-nums text-black">{usd.format(l.amount)}</td>
                </tr>
              ))}
              {lines.length === 0 && <tr><td colSpan={4} className="py-8 text-center text-ink-soft">No pieces on this memo.</td></tr>}
            </tbody>
          </table>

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
