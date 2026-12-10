"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { buildQuery, num, usd } from "@/lib/ledger";
import { matchText } from "@/lib/order-search";

export type BuyerRow = { id: string; name: string; memos: number; billed: number; paid: number; due: number };

export function BuyersBrowser({ rows, initialQ }: { rows: BuyerRow[]; initialQ: string }) {
  const [q, setQ] = useState(initialQ);
  const shown = useMemo(() => rows.filter((b) => matchText([b.name], q)), [rows, q]);

  useEffect(() => {
    window.history.replaceState(null, "", `/dashboard/buyers${buildQuery({ q: q.trim() || undefined })}`);
  }, [q]);

  return (
    <>
      <form role="search" onSubmit={(e) => e.preventDefault()} className="grid gap-3 rounded-md border border-gold-soft bg-white p-4 sm:grid-cols-[1fr_auto]">
        <div><label htmlFor="q" className="block text-sm font-medium">Search buyer</label>
          <input id="q" value={q} autoComplete="off" onChange={(e) => setQ(e.target.value)} className="mt-1 min-h-11 w-full rounded-md border border-gold-soft px-3" /></div>
        <button type="button" onClick={() => setQ("")} disabled={!q.trim()} className="min-h-11 self-end rounded-md border border-gold-soft bg-white px-4 text-sm font-semibold hover:bg-parchment disabled:opacity-40">Clear</button>
      </form>
      <p role="status" aria-live="polite" className="text-sm text-ink-soft">{shown.length === rows.length ? `${rows.length} buyers` : `Showing ${shown.length} of ${rows.length} buyers`}</p>

      <div className="overflow-x-auto rounded-md border border-gold-soft bg-white">
        <table className="w-full min-w-[40rem] text-sm">
          <caption className="sr-only">Buyers</caption>
          <thead className="bg-parchment"><tr className="text-left">
            <th scope="col" className="px-3 py-2 font-medium">Buyer</th><th scope="col" className="px-3 py-2 text-right font-medium">Memos</th>
            <th scope="col" className="px-3 py-2 text-right font-medium">Total billed</th><th scope="col" className="px-3 py-2 text-right font-medium">Total paid</th><th scope="col" className="px-3 py-2 text-right font-medium">Balance due</th>
          </tr></thead>
          <tbody className="divide-y divide-gold-soft">
            {shown.map((b) => (
              <tr key={b.id} className="hover:bg-ivory">
                <td className="px-3 py-2"><Link href={`/dashboard/buyers/${b.id}`} className="font-medium text-forest underline underline-offset-4">{b.name}</Link></td>
                <td className="px-3 py-2 text-right">{num(b.memos)}</td>
                <td className="px-3 py-2 text-right">{usd.format(num(b.billed))}</td>
                <td className="px-3 py-2 text-right">{usd.format(num(b.paid))}</td>
                <td className={`px-3 py-2 text-right ${num(b.due) > 0 ? "font-semibold text-amber-700" : ""}`}>{usd.format(num(b.due))}</td>
              </tr>
            ))}
            {shown.length === 0 && <tr><td colSpan={5} className="px-3 py-6 text-center text-ink-soft">No buyers match.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
