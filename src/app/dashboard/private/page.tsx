import type { Metadata } from "next";
import Link from "next/link";
import clsx from "clsx";
import { requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { COMPANIES, SHOWS, cleanSearch, type CompanyFilter, type PrivateRow, type Show } from "@/lib/private-pieces";
import { PrivateList } from "./private-list";

export const metadata: Metadata = { title: "Private pieces" };
const LIMIT = 300;

/** Owner only: choose pieces that never appear in the buyer catalogue or share links. The team still sees them everywhere else. */
export default async function PrivatePiecesPage({ searchParams }: { searchParams: Promise<{ q?: string; company?: string; show?: string }> }) {
  await requirePermission("catalogue.private");
  const sp = await searchParams;
  const q = cleanSearch(sp.q);
  const company = (COMPANIES.some((c) => c.value === sp.company) ? sp.company : "") as CompanyFilter | "";
  const show = (SHOWS.some((s) => s.value === sp.show) ? sp.show : "unsold") as Show;
  const supabase = await createClient();
  const sr = /^[0-9]{1,6}$/.test(q) ? Number(q) : null;

  const ordersQuery = () => {
    let r = supabase.from("orders").select("id,company,sr_no,style_no,jewelry_type,sale_price,catalogue_hidden").neq("style_no", "");
    if (company && company !== "trading") r = r.eq("company", company);
    if (show === "unsold") r = r.is("sale_price", null);
    if (show === "private") r = r.eq("catalogue_hidden", true);
    if (q) r = sr !== null ? r.or(`style_no.ilike.%${q}%,sr_no.eq.${sr}`) : r.ilike("style_no", `%${q}%`);
    return r.order("company").order("sr_no").limit(LIMIT + 1);
  };
  const tradesQuery = () => {
    let r = supabase.from("trades").select("id,sr_no,item,sale_price,catalogue_hidden");
    if (show === "unsold") r = r.is("sale_price", null);
    if (show === "private") r = r.eq("catalogue_hidden", true);
    if (q) r = sr !== null ? r.or(`item.ilike.%${q}%,sr_no.eq.${sr}`) : r.ilike("item", `%${q}%`);
    return r.order("sr_no").limit(LIMIT + 1);
  };
  const [ordersRes, tradesRes, heldRes, countRes] = await Promise.all([
    company === "trading" ? Promise.resolve({ data: [], error: null }) : ordersQuery(),
    company && company !== "trading" ? Promise.resolve({ data: [], error: null }) : tradesQuery(),
    supabase.from("held_pieces").select("piece_id").limit(5000),
    Promise.all([
      supabase.from("orders").select("id", { count: "exact", head: true }).eq("catalogue_hidden", true),
      supabase.from("trades").select("id", { count: "exact", head: true }).eq("catalogue_hidden", true),
    ]),
  ]);
  const missing = [ordersRes.error, tradesRes.error].some((e) => e && (e.code === "42703" || e.message.includes("catalogue_hidden")));
  const held = new Set((heldRes.data ?? []).map((h) => String(h.piece_id)));
  const status = (id: string, sale: unknown): PrivateRow["status"] => (sale != null ? "sold" : held.has(id) ? "held" : "in_stock");
  const label = (c: string) => COMPANIES.find((x) => x.value === c)?.label ?? c;

  const rows: PrivateRow[] = [
    ...(ordersRes.data ?? []).map((o) => ({
      id: String(o.id), kind: "order" as const, company: label(String(o.company)), srNo: o.sr_no as number | null, title: String(o.style_no),
      type: (o.jewelry_type as string | null) || null, status: status(String(o.id), o.sale_price), hidden: Boolean(o.catalogue_hidden),
    })),
    ...(tradesRes.data ?? []).map((t) => ({
      id: String(t.id), kind: "trade" as const, company: "Trading", srNo: t.sr_no as number | null, title: String(t.item),
      type: null, status: status(String(t.id), t.sale_price), hidden: Boolean(t.catalogue_hidden),
    })),
  ];
  const more = (ordersRes.data ?? []).length > LIMIT || (tradesRes.data ?? []).length > LIMIT;
  const privateCount = (countRes[0].count ?? 0) + (countRes[1].count ?? 0);
  const href = (patch: Record<string, string>) => {
    const p = new URLSearchParams({ ...(q ? { q } : {}), ...(company ? { company } : {}), ...(show !== "unsold" ? { show } : {}), ...patch });
    for (const [k, v] of [...p.entries()]) if (!v || (k === "show" && v === "unsold")) p.delete(k);
    const s = p.toString();
    return s ? `/dashboard/private?${s}` : "/dashboard/private";
  };
  const chip = (on: boolean) => clsx("inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium", on ? "border-forest bg-forest text-ivory" : "border-gold-soft bg-white hover:bg-parchment");

  return (
    <div className="max-w-5xl space-y-6">
      <div>
        <h1 className="font-display text-3xl text-forest">Private pieces</h1>
        <p className="mt-1 max-w-prose text-ink-soft">
          Pieces you make private never appear in the buyer catalogue or on share links: they are not counted, and a design whose pieces are all private is not shown at all, not even as out of stock.
          You and your team still see them everywhere else. Only owners can change this. {privateCount > 0 && <strong className="font-medium text-forest">{privateCount} {privateCount === 1 ? "piece is" : "pieces are"} private now.</strong>}
        </p>
      </div>

      {missing ? (
        <p role="alert" className="rounded-md border border-danger/40 bg-red-50 p-3 text-danger">This page needs its database update first (supabase/migrations/20261219000032_private_pieces.sql).</p>
      ) : (
        <>
          <form className="flex flex-wrap items-end gap-3 rounded-md border border-gold-soft bg-white p-4" action="/dashboard/private">
            <div className="min-w-56 flex-1">
              <label htmlFor="q" className="block text-sm font-medium">Search</label>
              <input id="q" name="q" defaultValue={q} placeholder="Style no., item or Sr. No." autoComplete="off" className="mt-1 block min-h-11 w-full rounded-md border border-gold-soft bg-white px-3" />
            </div>
            {company && <input type="hidden" name="company" value={company} />}
            {show !== "unsold" && <input type="hidden" name="show" value={show} />}
            <button type="submit" className="min-h-11 rounded-md bg-forest px-5 font-medium text-ivory hover:bg-forest-deep">Search</button>
            {q && <Link href={href({ q: "" })} className="inline-flex min-h-11 items-center px-2 text-sm font-medium text-forest underline-offset-4 hover:underline">Clear</Link>}
          </form>

          <div className="flex flex-wrap gap-x-6 gap-y-3">
            <nav aria-label="Company" className="flex flex-wrap gap-2">
              <Link href={href({ company: "" })} aria-current={!company ? "page" : undefined} className={chip(!company)}>All</Link>
              {COMPANIES.map((c) => <Link key={c.value} href={href({ company: c.value })} aria-current={company === c.value ? "page" : undefined} className={chip(company === c.value)}>{c.label}</Link>)}
            </nav>
            <nav aria-label="Which pieces" className="flex flex-wrap gap-2">
              {SHOWS.map((s) => <Link key={s.value} href={href({ show: s.value })} aria-current={show === s.value ? "page" : undefined} className={chip(show === s.value)}>{s.label}</Link>)}
            </nav>
          </div>

          <PrivateList rows={rows} />
          {more && <p className="text-sm text-ink-soft">Showing the first {LIMIT} of each kind. Search or pick a company to find others.</p>}
        </>
      )}
    </div>
  );
}
