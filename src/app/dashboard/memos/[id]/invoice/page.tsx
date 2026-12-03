import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { fmtDate, num, usd } from "@/lib/ledger";
import { addDays, invoiceTotals, isIsoDate, parseTax } from "@/lib/invoice";
import { getInvoiceSettings } from "@/lib/invoice-settings";
import { Button, Field } from "@/components/ui";
import { PrintButton } from "@/components/print-button";

export const metadata: Metadata = { title: "Invoice" };
const KEEP_COLORS = "[-webkit-print-color-adjust:exact] [print-color-adjust:exact]";
type SP = { date?: string; due?: string; tax?: string; notes?: string };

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

  // This invoice only: anything typed in the bar above overrides the saved settings.
  const date = isIsoDate(sp.date) ? sp.date : new Date().toISOString().slice(0, 10);
  const due = isIsoDate(sp.due) ? sp.due : addDays(date, settings.termsDays);
  const taxRate = parseTax(sp.tax) ?? settings.taxRate;
  const notes = sp.notes !== undefined ? sp.notes.trim().slice(0, 500) : settings.notes;

  const lines = [
    ...(orders ?? []).map((o) => ({ key: `o${o.sr_no}`, text: [o.style_no, o.jewelry_type, o.diamond_shape].filter(Boolean).join(" · "), amount: num(o.sale_price) })),
    ...(trades ?? []).map((t) => ({ key: `t${t.sr_no}`, text: String(t.item), amount: num(t.sale_price) })),
  ];
  const t = invoiceTotals(lines.map((l) => l.amount), taxRate, num(m.total_paid));
  const addressLines = settings.address.split("\n").map((l) => l.trim()).filter(Boolean);
  const label = "text-[10px] font-semibold uppercase tracking-wider text-ink-soft";

  return (
    <div className="max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={`/dashboard/memos/${id}`} className="text-sm text-gold-deep underline underline-offset-4">← Back to memo</Link>
        <div className="flex flex-wrap items-center gap-4">
          {can(session.role, "settings.edit") && <Link href="/dashboard/settings/invoice" className="text-sm text-gold-deep underline underline-offset-4">Edit invoice settings</Link>}
          <PrintButton label="Print / Save as PDF" />
        </div>
      </div>

      <form method="get" className="grid gap-3 rounded-md border border-gold-soft bg-white p-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_8rem_2fr_auto] print:hidden">
        <Field id="inv-date" name="date" type="date" label="Invoice date" defaultValue={date} />
        <Field id="inv-due" name="due" type="date" label="Due date" defaultValue={due} />
        <Field id="inv-tax" name="tax" inputMode="decimal" label="Tax (%)" defaultValue={String(taxRate)} />
        <Field id="inv-notes" name="notes" label="Notes (this invoice only)" defaultValue={notes} maxLength={500} />
        <Button type="submit" className="self-end">Update</Button>
      </form>

      <article className="rounded-md border border-gold-soft bg-white p-8 text-charcoal sm:p-10 print:border-0 print:p-0">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b-[3px] border-black pb-6">
          <h1 className="text-4xl font-extrabold tracking-tight text-black">INVOICE</h1>
          <div className="text-right text-sm text-ink-soft">
            <p className="font-bold text-black">{settings.sellerName}</p>
            {addressLines.map((l, i) => <p key={i}>{l}</p>)}
            {settings.email && <p>{settings.email}</p>}
          </div>
        </header>

        <section className="mt-6 flex flex-wrap justify-between gap-4 text-sm">
          <div>
            <p className={label}>Bill to</p>
            <p className="font-semibold text-black">{m.buyer}</p>
          </div>
          <dl className="space-y-0.5 text-right">
            <div><dt className={`${label} inline`}>Invoice no. </dt><dd className="inline">INV-{m.memo_no}</dd></div>
            <div><dt className={`${label} inline`}>Date </dt><dd className="inline">{fmtDate(date)}</dd></div>
            <div><dt className={`${label} inline`}>Due date </dt><dd className="inline">{fmtDate(due)}</dd></div>
          </dl>
        </section>

        <table className="mt-8 w-full text-sm">
          <thead>
            <tr className={`bg-black text-[10px] font-bold uppercase tracking-wider text-white ${KEEP_COLORS}`}>
              <th scope="col" className="px-3 py-2 text-left">Description</th>
              <th scope="col" className="px-3 py-2 text-right">Qty</th>
              <th scope="col" className="px-3 py-2 text-right">Price</th>
              <th scope="col" className="px-3 py-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {lines.map((l) => (
              <tr key={l.key}>
                <td className="px-3 py-3">{l.text}</td>
                <td className="px-3 py-3 text-right">1</td>
                <td className="px-3 py-3 text-right">{usd.format(l.amount)}</td>
                <td className="px-3 py-3 text-right font-bold">{usd.format(l.amount)}</td>
              </tr>
            ))}
            {lines.length === 0 && <tr><td colSpan={4} className="px-3 py-6 text-center text-ink-soft">No pieces on this memo.</td></tr>}
          </tbody>
        </table>

        <table className="ml-auto mt-6 w-72 text-sm">
          <tbody>
            <tr><td className="py-1.5">Subtotal</td><td className="py-1.5 text-right">{usd.format(t.subtotal)}</td></tr>
            {taxRate > 0 && <tr><td className="py-1.5">Tax ({taxRate}%)</td><td className="py-1.5 text-right">{usd.format(t.tax)}</td></tr>}
            <tr className={`bg-[#ffd95a] text-base font-extrabold text-black ${KEEP_COLORS}`}>
              <td className="border-2 border-black px-3 py-2">Total</td>
              <td className="border-2 border-black px-3 py-2 text-right">{usd.format(t.total)}</td>
            </tr>
            {t.paid > 0 && <tr><td className="pt-3 pb-1.5">Paid</td><td className="pt-3 pb-1.5 text-right">−{usd.format(t.paid)}</td></tr>}
            {t.paid > 0 && <tr className="font-bold"><td className="py-1.5">Balance due</td><td className="py-1.5 text-right">{usd.format(t.balance)}</td></tr>}
          </tbody>
        </table>

        <section className="mt-8 space-y-4 text-sm">
          {notes && <div><p className={label}>Notes</p><p className="whitespace-pre-line">{notes}</p></div>}
          {settings.terms && <div><p className={label}>Terms</p><p className="whitespace-pre-line">{settings.terms}</p></div>}
        </section>
      </article>
    </div>
  );
}
