import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fetchAllRows } from "@/lib/fetch-all";
import { fmtDate, num } from "@/lib/ledger";
import { PvExpenseDelete, PvExpenseForm } from "@/components/pv-expense-form";

export const metadata: Metadata = { title: "My expenses" };
const rupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 });
type Row = { id: string; sr_no: number; expense_date: string; description: string; amount_inr: number; notes: string | null };

export default async function PvExpensesPage() {
  await requirePermission("pvexpenses.manage");
  const list = await fetchAllRows(await createClient(), "pv_expenses", "sr_no");
  const rows = list.rows as unknown as Row[];
  rows.sort((a, b) => String(b.expense_date).localeCompare(String(a.expense_date)) || b.sr_no - a.sr_no);

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-3xl text-forest">My expenses</h1>
        <p className="text-ink-soft">Delivery charges and similar costs, in rupees. A private log only you can see.</p>
      </div>
      <PvExpenseForm />
      {list.failed && <p role="alert" className="rounded-md border border-danger/40 bg-red-50 p-3 text-danger">Could not load the log. If you have not run the database update 20261210000023_pv_expenses.sql yet, run it first, then refresh.</p>}
      <p className="text-sm text-ink-soft">{rows.length} {rows.length === 1 ? "entry" : "entries"}</p>
      <div className="overflow-x-auto rounded-md border border-gold-soft bg-white">
        <table className="w-full min-w-[36rem] text-sm">
          <caption className="sr-only">My expenses</caption>
          <thead className="bg-parchment"><tr className="text-left">
            <th scope="col" className="px-3 py-2 font-medium">Date</th><th scope="col" className="px-3 py-2 font-medium">Description</th>
            <th scope="col" className="px-3 py-2 text-right font-medium">Amount</th><th scope="col" className="px-3 py-2 font-medium">Notes</th><th scope="col" className="px-3 py-2"><span className="sr-only">Actions</span></th>
          </tr></thead>
          <tbody className="divide-y divide-gold-soft">
            {rows.map((r) => (
              <tr key={r.id} className="align-top hover:bg-ivory">
                <td className="px-3 py-2 whitespace-nowrap">{fmtDate(r.expense_date)}</td>
                <td className="px-3 py-2">{r.description}</td>
                <td className="px-3 py-2 text-right">{rupees.format(num(r.amount_inr))}</td>
                <td className="px-3 py-2">{r.notes ?? ""}</td>
                <td className="px-3 py-2 text-right"><PvExpenseDelete id={r.id} /></td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={5} className="px-3 py-10 text-center text-ink-soft">Nothing logged yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
