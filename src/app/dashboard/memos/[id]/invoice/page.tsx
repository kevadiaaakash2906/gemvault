import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fmtDate, num, usd } from "@/lib/ledger";
import { INVOICE, addDays, invoiceTotals } from "@/lib/invoice";
import { PrintButton } from "@/components/print-button";

export const metadata: Metadata = { title: "Invoice" };
const KEEP_COLORS = "[-webkit-print-color-adjust:exact] [print-color-adjust:exact]";

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("memos.view");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const [{ data: m }, { data: orders }, { data: trades }] = await Promise.all([
    supabase.from("memo_summary").select("*").eq("id", id).maybeSingle(),
    supabase.from("orders").select("sr_no,style_no,jewelry_type,diamond_shape,sale_price").eq("memo_id", id).order("sr_no"),
    supabase.from("trades").select("sr_no,item,sale_price").eq("memo_id", id).order("sr_no"),
  ]);
  if (!m) notFound();

  const lines = [
    ...(orders ?? []).map((o) => ({ key: `o${o.sr_no}`, text: [o.style_no, o.jewelry_type, o.diamond_shape].filter(Boolean).join(" · "), amount: num(o.sale_price) })),
    ...(trades ?? []).map((t) => ({ key: `t${t.sr_no}`, text: String(t.item), amount: num(t.sale_price) })),
  ];
  const t = invoiceTotals(lines.map((l) => l.amount), INVOICE.taxRate, num(m.total_paid));
  const today = new Date().toISOString().slice(0, 10);
  const due = addDays(today, INVOICE.termsDays);
  const label = "text-[10px] font-semibold uppercase tracking-wider text-ink-soft";

  return (
    <div className="max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={`/dashboard/memos/${id}`} className="text-sm text-gold-deep underline underline-offset-4">← Back to memo</Link>
        <PrintButton label="Print / Save as PDF" />
      </div>

      <article className="rounded-md border border-gold-soft bg-white p-8 text-charcoal sm:p-10 print:border-0 print:p-0">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b-[3px] border-black pb-6">
          <h1 className="text-4xl font-extrabold tracking-tight text-black">INVOICE</h1>
          <div className="text-right text-sm text-ink-soft">
            <p className="font-bold text-black">{INVOICE.seller.name}</p>
            {INVOICE.seller.lines.map((l) => <p key={l}>{l}</p>)}
            <p>{INVOICE.seller.email}</p>
          </div>
        </header>

        <section className="mt-6 flex flex-wrap justify-between gap-4 text-sm">
          <div>
            <p className={label}>Bill to</p>
            <p className="font-semibold text-black">{m.buyer}</p>
          </div>
          <dl className="space-y-0.5 text-right">
            <div><dt className={`${label} inline`}>Invoice no. </dt><dd className="inline">INV-{m.memo_no}</dd></div>
            <div><dt className={`${label} inline`}>Date </dt><dd className="inline">{fmtDate(today)}</dd></div>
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
            {INVOICE.taxRate > 0 && <tr><td className="py-1.5">Tax ({INVOICE.taxRate}%)</td><td className="py-1.5 text-right">{usd.format(t.tax)}</td></tr>}
            <tr className={`bg-[#ffd95a] text-base font-extrabold text-black ${KEEP_COLORS}`}>
              <td className="border-2 border-black px-3 py-2">Total</td>
              <td className="border-2 border-black px-3 py-2 text-right">{usd.format(t.total)}</td>
            </tr>
            {t.paid > 0 && <tr><td className="pt-3 pb-1.5">Paid</td><td className="pt-3 pb-1.5 text-right">−{usd.format(t.paid)}</td></tr>}
            {t.paid > 0 && <tr className="font-bold"><td className="py-1.5">Balance due</td><td className="py-1.5 text-right">{usd.format(t.balance)}</td></tr>}
          </tbody>
        </table>

        <section className="mt-8 space-y-4 text-sm">
          {INVOICE.notes && <div><p className={label}>Notes</p><p>{INVOICE.notes}</p></div>}
          {INVOICE.terms && <div><p className={label}>Terms</p><p>{INVOICE.terms}</p></div>}
        </section>
      </article>
    </div>
  );
}
