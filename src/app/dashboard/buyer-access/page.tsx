import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { BuyerAccessRow } from "@/components/buyer-access-row";

export const metadata: Metadata = { title: "Buyer access" };

export default async function BuyerAccessPage() {
  await requirePermission("team.manage");
  const supabase = await createClient();
  const [{ data: profiles, error }, { data: roles }, linkedRes, { data: buyers }] = await Promise.all([
    supabase.from("profiles").select("id,email,full_name,is_active,created_at").order("created_at", { ascending: false }).limit(500),
    supabase.from("user_roles").select("user_id"),
    supabase.from("buyer_accounts").select("user_id,show_prices,buyer_id"),
    supabase.from("buyers").select("id,name").order("name").limit(2000),
  ]);
  // Before the buyer-portal database update there is no buyer_id column: fall back to the old list, without linking.
  const canLink = !linkedRes.error;
  const accounts: { user_id: string; show_prices: boolean; buyer_id?: string | null }[] =
    linkedRes.data ?? (await supabase.from("buyer_accounts").select("user_id,show_prices")).data ?? [];
  const team = new Set((roles ?? []).map((r) => String(r.user_id)));
  const account = new Map(accounts.map((a) => [String(a.user_id), Boolean(a.show_prices)] as const));
  const linked = new Map(accounts.map((a) => [String(a.user_id), a.buyer_id ?? null] as const));
  const buyerOptions = (buyers ?? []).map((b) => ({ id: String(b.id), name: String(b.name) }));
  const all = profiles ?? [];
  const pending = all.filter((p) => p.is_active && !team.has(p.id) && !account.has(p.id));
  const approved = all.filter((p) => account.has(p.id));

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-3xl text-forest">Buyer access</h1>
        <p className="mt-1 max-w-prose text-ink-soft">Buyers sign up at /register with their email and a password. They see nothing until you approve them here. Link an approved buyer to their name in the books, and they can see their own memos, payments and balance under My account. People without a role who are not buyers (for example future staff) also appear in the waiting list, so approve only the buyers.</p>
      </div>
      {error && <p role="alert" className="rounded-md border border-danger/40 bg-red-50 p-3 text-danger">Could not load the list. Please refresh the page.</p>}

      <section aria-labelledby="pending" className="space-y-3">
        <h2 id="pending" className="font-display text-xl text-forest">Waiting for approval ({pending.length})</h2>
        <ul className="divide-y divide-gold-soft rounded-md border border-gold-soft bg-white">
          {pending.map((p) => <BuyerAccessRow key={p.id} userId={p.id} name={p.full_name} email={p.email} approved={false} showPrices={false} />)}
          {pending.length === 0 && <li className="p-4 text-ink-soft">Nobody is waiting.</li>}
        </ul>
      </section>

      <section aria-labelledby="approved" className="space-y-3">
        <h2 id="approved" className="font-display text-xl text-forest">Approved buyers ({approved.length})</h2>
        <ul className="divide-y divide-gold-soft rounded-md border border-gold-soft bg-white">
          {approved.map((p) => <BuyerAccessRow key={p.id} userId={p.id} name={p.full_name} email={p.email} approved showPrices={account.get(p.id) ?? false}
            buyers={canLink ? buyerOptions : undefined} buyerId={linked.get(p.id) ?? null} />)}
          {approved.length === 0 && <li className="p-4 text-ink-soft">No approved buyers yet.</li>}
        </ul>
      </section>
    </div>
  );
}
