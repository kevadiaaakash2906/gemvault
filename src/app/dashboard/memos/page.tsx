import type { Metadata } from "next";
import Link from "next/link";
import { requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PAGE_SIZE, buildQuery, cleanSearch, fmtDate, num, parsePage, usd } from "@/lib/ledger";
import { Tile, TileEmpty } from "@/components/tiles";
import { Pagination } from "@/components/pagination";
import { ScrollToMemo } from "@/components/scroll-to-memo";

export const metadata: Metadata = { title: "Memos" };
const STATUSES = ["Unpaid", "Partial", "Paid"];
const UUID = /^[0-9a-f-]{36}$/i;
const natural = new Intl.Collator("en", { numeric: true });

export default async function MemosPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; buyer?: string; page?: string; focus?: string }> }) {
  await requirePermission("memos.view");
  const sp = await searchParams;
  const q = cleanSearch(sp.q);
  const page = parsePage(sp.page);
  const status = STATUSES.includes(sp.status ?? "") ? sp.status : undefined;
  const buyer = (sp.buyer ?? "").trim().slice(0, 120) || undefined;
  const focus = UUID.test(sp.focus ?? "") ? sp.focus : undefined;
  const supabase = await createClient();

  // Memo numbers are text ("99" would sort above "119"), so load the matches and sort them naturally here.
  const build = () => {
    let query = supabase.from("memo_summary").select("*");
    if (status) query = query.eq("payment_status", status);
    if (buyer) query = query.eq("buyer", buyer);
    if (q) query = query.or(`memo_no.ilike.%${q}%,buyer.ilike.%${q}%`);
    return query.order("created_at", { ascending: false }).order("id");
  };
  const all: Record<string, unknown>[] = [];
  for (let f = 0; f < 20000; f += 1000) {
    const { data } = await build().range(f, f + 999);
    all.push(...(data ?? []));
    if ((data ?? []).length < 1000) break;
  }
  all.sort((a, b) => natural.compare(String(b.memo_no), String(a.memo_no)));
  const total = all.length;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const current = Math.min(page, pages);
  const rows = all.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  // Pieces out on these memos (not billed yet).
  const nos = rows.map((m) => String(m.memo_no));
  const { data: heldRows } = nos.length ? await supabase.from("held_pieces").select("memo_no").in("memo_no", nos) : { data: [] };
  const out = new Map<string, number>();
  (heldRows ?? []).forEach((h) => out.set(String(h.memo_no), (out.get(String(h.memo_no)) ?? 0) + 1));
  const statusOf = (m: { memo_no: unknown; payment_status: unknown }) => {
    const n = out.get(String(m.memo_no)) ?? 0;
    const ps = String(m.payment_status);
    const base = ps === "Not Sold" && n > 0 ? "Out" : ps;
    return n > 0 ? `${base} · ${n} out` : base;
  };

  const base = { q: q || undefined, status, buyer };
  // Remembered by the memo page, so its "back" link returns to this exact page and filters.
  const here = buildQuery({ ...base, page: current > 1 ? String(current) : undefined }).slice(1);
  const open = (id: string) => `/dashboard/memos/${id}${buildQuery({ back: here || undefined })}`;

  return (
    <div className="space-y-5">
      <ScrollToMemo id={focus} />
      <div><h1 className="font-display text-3xl text-forest">Memos</h1><p className="text-ink-soft">Each memo is one buyer&apos;s bill, highest memo number first. Open one to record or view payments. A memo with pieces out is billed only for the pieces the buyer has kept.</p></div>
      {buyer && <p className="text-sm">Showing memos for <strong>{buyer}</strong> · <Link href={`/dashboard/memos${buildQuery({ q: q || undefined, status })}`} className="text-forest underline underline-offset-4">Show all buyers</Link></p>}
      <form method="get" className="grid gap-3 rounded-md border border-gold-soft bg-white p-4 sm:grid-cols-[2fr_1fr_auto]">
        {buyer && <input type="hidden" name="buyer" value={buyer} />}
        <div><label htmlFor="q" className="block text-sm font-medium">Search</label><input id="q" name="q" defaultValue={q} placeholder="Memo number or buyer" className="mt-1 min-h-11 w-full rounded-md border border-gold-soft px-3" /></div>
        <div><label htmlFor="status" className="block text-sm font-medium">Payment status</label>
          <select id="status" name="status" defaultValue={status ?? ""} className="mt-1 min-h-11 w-full rounded-md border border-gold-soft bg-white px-3"><option value="">All</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></div>
        <button className="min-h-11 self-end rounded-md bg-forest px-5 text-sm font-semibold text-ivory hover:bg-forest-deep">Apply</button>
      </form>
      <div className="hidden overflow-x-auto rounded-md border border-gold-soft bg-white md:block">
        <table className="w-full min-w-[40rem] text-sm">
          <caption className="sr-only">Memos</caption>
          <thead className="bg-parchment"><tr className="text-left"><th className="px-3 py-2 font-medium">Memo</th><th className="px-3 py-2 font-medium">Sold To</th><th className="px-3 py-2 text-right font-medium">Pieces</th><th className="px-3 py-2 text-right font-medium">Bill</th><th className="px-3 py-2 text-right font-medium">Paid</th><th className="px-3 py-2 text-right font-medium">Balance</th><th className="px-3 py-2 font-medium">Status</th></tr></thead>
          <tbody className="divide-y divide-gold-soft">
            {rows.map((m) => (
              <tr key={String(m.id)} data-anchor={String(m.id)} className={`hover:bg-ivory ${focus === String(m.id) ? "bg-parchment/60" : ""}`}>
                <td className="px-3 py-2"><Link href={open(String(m.id))} className="font-medium text-forest underline underline-offset-4">{String(m.memo_no)}</Link><p className="text-xs text-ink-soft">{fmtDate(String(m.created_at).slice(0, 10))}</p></td>
                <td className="px-3 py-2">{String(m.buyer)}</td><td className="px-3 py-2 text-right">{String(m.pieces)}</td>
                <td className="px-3 py-2 text-right">{usd.format(num(m.total_bill))}</td><td className="px-3 py-2 text-right">{usd.format(num(m.total_paid))}</td>
                <td className="px-3 py-2 text-right font-medium">{usd.format(num(m.balance))}</td><td className="px-3 py-2">{statusOf(m)}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={7} className="px-3 py-10 text-center text-ink-soft">No memos yet. A memo appears when you record a sale or put a piece out with a customer.</td></tr>}
          </tbody>
        </table>
      </div>

      <ul className="space-y-3 md:hidden" aria-label="Memos">
        {rows.map((m) => (
          <Tile key={String(m.id)} anchor={String(m.id)} title={`Memo ${m.memo_no}`} subtitle={String(m.buyer)}
            right={<><p className="font-medium">{usd.format(num(m.balance))}</p><p className="text-ink-soft">{statusOf(m)}</p></>}
            facts={[["Pieces", String(m.pieces)], ["Status", statusOf(m)], ["Bill", usd.format(num(m.total_bill))], ["Paid", usd.format(num(m.total_paid))], ["Balance", usd.format(num(m.balance))], ["Created", fmtDate(String(m.created_at).slice(0, 10))]]}
            href={open(String(m.id))} hrefLabel="Open memo and payments" />
        ))}
        {rows.length === 0 && <TileEmpty>No memos yet.</TileEmpty>}
      </ul>
      <Pagination basePath="/dashboard/memos" params={base} page={current} pages={pages} />
    </div>
  );
}
