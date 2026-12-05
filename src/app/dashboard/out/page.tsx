import type { Metadata } from "next";
import Link from "next/link";
import { requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fmtDate, num, usd } from "@/lib/ledger";
import { daysWaiting } from "@/lib/reports";

export const metadata: Metadata = { title: "Out with customers" };

type Row = { kind: string; piece_id: string; sr_no: number; label: string; held_by: string; memo_no: string | null; held_since: string; note: string | null; cost: number | null };

export default async function OutWithCustomersPage() {
  await requirePermission("orders.view");
  const supabase = await createClient();
  const { data, error } = await supabase.from("held_pieces").select("kind,piece_id,sr_no,label,held_by,memo_no,held_since,note,cost").order("held_since").limit(2000);
  const rows = (data ?? []) as Row[];
  const groups = new Map<string, { name: string; list: Row[] }>();
  for (const r of rows) {
    const key = r.held_by.trim().toLowerCase();
    const g = groups.get(key) ?? { name: r.held_by, list: [] };
    g.list.push(r);
    groups.set(key, g);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-forest">Out with customers</h1>
        <p className="text-ink-soft">Orders and trading items a customer has but has not bought. They are not sales, so they are not in revenue, profit or Who owes me, and they still count as stock. Each is billed only when it is sold.</p>
      </div>
      {error && <p role="alert" className="rounded-md border border-danger/40 bg-red-50 p-3 text-danger">Could not load this list. If you have not yet run the database update 20261205000016_holds_memo_trades.sql, run it first.</p>}
      {!error && rows.length === 0 && <p className="rounded-md border border-gold-soft bg-white p-5 text-ink-soft">Nothing is out. To mark a piece, open an unsold order or trading item and use “Out with a customer”.</p>}
      {[...groups.values()].map(({ name, list }) => {
        const cost = list.reduce((n, r) => n + num(r.cost), 0);
        return (
          <section key={name.toLowerCase()} aria-label={name} className="space-y-2 rounded-md border border-gold-soft bg-white p-5">
            <h2 className="font-display text-xl text-forest">{name} <span className="text-base text-ink-soft">· {list.length} {list.length === 1 ? "piece" : "pieces"}{cost > 0 ? ` · cost ${usd.format(cost)}` : ""}</span></h2>
            <ul className="divide-y divide-gold-soft text-sm">
              {list.map((r) => (
                <li key={`${r.kind}-${r.piece_id}`} className="flex flex-wrap justify-between gap-3 py-2">
                  <Link href={`/dashboard/${r.kind === "Order" ? "orders" : "trading"}/${r.piece_id}`} className="underline underline-offset-4">
                    {r.kind} {r.sr_no} · {r.label}{r.memo_no ? ` · Memo ${r.memo_no}` : ""}
                  </Link>
                  <span className="text-ink-soft">Since {fmtDate(r.held_since)} ({daysWaiting(r.held_since) ?? 0} days){r.note ? ` · ${r.note}` : ""}</span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
