import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { num } from "@/lib/ledger";
import { duplicateGroups } from "@/lib/similar-buyers";
import { MergeBuyers } from "@/components/buyer-tools";
import { BuyersBrowser, type BuyerRow } from "@/components/buyers-browser";

export const metadata: Metadata = { title: "Buyers" };

export default async function BuyersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const session = await requirePermission("buyers.view");
  const sp = await searchParams;
  const supabase = await createClient();
  const [{ data: buyers, error }, { data: money }] = await Promise.all([
    supabase.from("buyers").select("id,name").order("name").limit(1000),
    supabase.from("buyer_receivables").select("buyer_id,memos,total_billed,total_paid,balance_due").limit(1000),
  ]);
  const all = (buyers ?? []) as { id: string; name: string }[];
  type Money = { buyer_id: string; memos: number; total_billed: number; total_paid: number; balance_due: number };
  const byId = new Map(((money ?? []) as Money[]).map((m) => [String(m.buyer_id), m] as const));
  const rows: BuyerRow[] = all.map((b) => {
    const m = byId.get(b.id);
    return { id: b.id, name: b.name, memos: num(m?.memos), billed: num(m?.total_billed), paid: num(m?.total_paid), due: num(m?.balance_due) };
  });
  const groups = duplicateGroups(all);
  const owner = can(session.role, "buyers.manage");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-forest">Buyers</h1>
        <p className="text-ink-soft">{all.length} buyers. Open one to see everything they have bought, paid and still owe, and to print a statement.</p>
      </div>

      {groups.length > 0 && (
        <section aria-labelledby="dupes" className="space-y-3 rounded-md border border-amber-300 bg-amber-50 p-4 sm:p-5">
          <h2 id="dupes" className="font-display text-xl text-forest">Possible duplicates</h2>
          <p className="text-sm">These names look alike. If they are the same business, merge them so their memos and balances are in one place.</p>
          {groups.map((g) => (
            <div key={g[0].id} className="space-y-2 rounded-md border border-gold-soft bg-white p-3">
              <p className="font-medium">{g.map((b) => b.name).join("  ·  ")}</p>
              {owner ? g.slice(1).map((other) => (
                <div key={other.id} className="flex flex-wrap gap-3">
                  <MergeBuyers from={other} into={g[0]} />
                  <MergeBuyers from={g[0]} into={other} />
                </div>
              )) : <p className="text-sm text-ink-soft">Only an owner can merge buyers.</p>}
            </div>
          ))}
        </section>
      )}

      {error && <p role="alert" className="rounded-md border border-danger/40 bg-red-50 p-3 text-danger">Could not load buyers. Please refresh the page.</p>}
      <BuyersBrowser rows={rows} initialQ={(sp.q ?? "").slice(0, 80)} />
    </div>
  );
}
