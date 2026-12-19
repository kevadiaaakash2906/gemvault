import type { Metadata } from "next";
import Link from "next/link";
import clsx from "clsx";
import { requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fetchAllRows } from "@/lib/fetch-all";
import { buildQuery, num, parsePage, pickSort, usd } from "@/lib/ledger";
import { PIECE_KINDS, fmtPct, marginPct, mergeBuyers, mergeMonths, monthLabel, type CompanyPiece } from "@/lib/reports";
import { Tile, TileEmpty } from "@/components/tiles";
import { SalesProfitChart, TopBars, shortMonth } from "@/components/charts";
import { PieceProfitBrowser, type PieceRow } from "@/components/piece-profit-browser";

export const metadata: Metadata = { title: "Profit" };
const VIEWS = ["piece", "month", "buyer"] as const;
const VIEW_LABEL = { piece: "Per piece", month: "By month", buyer: "By buyer" } as const;
type SP = { view?: string; q?: string; kind?: string; missing?: string; page?: string };
type Held = { kind: string; piece_id: string; held_by: string; memo_no: string | null; cost: number | null };
type HeldGroup = { memo: string | null; who: string; pieces: number; cost: number };

const money = (n: number) => <span className={n < 0 ? "text-danger" : ""}>{usd.format(n)}</span>;
const th = (label: string, right?: boolean) => <th key={label} scope="col" className={`px-3 py-2 font-medium whitespace-nowrap ${right ? "text-right" : "text-left"}`}>{label}</th>;

export default async function ProfitPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requirePermission("reports.profit");
  const sp = await searchParams;
  const view = pickSort(sp.view, VIEWS, "piece");
  const supabase = await createClient();

  // Everything this page needs is asked for at the same time, so you wait for ONE database round trip, not two.
  // Vinere and Trading come from the report views; P-Vinere and ADORNET pieces are added in beside them (company_piece_profit).
  const [{ data: monthRows, error: monthError }, pieceRes, buyerRes, companyRes, heldRes] = await Promise.all([
    supabase.from("monthly_profit").select("*").order("month", { ascending: false, nullsFirst: false }),
    view === "piece" ? fetchAllRows(supabase, "piece_profit", "sr_no") : Promise.resolve(null),
    supabase.from("buyer_profit").select("*"),
    fetchAllRows(supabase, "company_piece_profit", "sr_no"),
    supabase.from("held_pieces").select("kind,piece_id,held_by,memo_no,cost").limit(2000),   // pieces out with a customer (not sold)
  ]);
  const companyPieces = companyRes.rows as unknown as CompanyPiece[];
  const months = mergeMonths(monthRows ?? [], companyPieces);
  const sum = (k: Exclude<keyof (typeof months)[number], "month">) => months.reduce((n, m) => n + m[k], 0);
  const orderProfit = sum("order_profit");
  const pvProfit = sum("pv_profit");
  const adProfit = sum("ad_profit");
  const tradeProfit = sum("trade_profit");
  const expenses = sum("expenses");
  const gross = orderProfit + pvProfit + adProfit + tradeProfit;
  const net = gross - expenses;
  const noCost = sum("no_cost_pieces");
  const tone = (v: number) => (v < 0 ? "text-danger" : "");
  const cards = [
    { label: "Sales", value: usd.format(sum("sales")), tone: "" },
    { label: "Vinere profit", value: usd.format(orderProfit), tone: tone(orderProfit) },
    { label: "P-Vinere profit", value: usd.format(pvProfit), tone: tone(pvProfit) },
    { label: "ADORNET profit", value: usd.format(adProfit), tone: tone(adProfit) },
    { label: "Trading profit", value: usd.format(tradeProfit), tone: tone(tradeProfit) },
    { label: "Expenses", value: usd.format(expenses), tone: "" },
    { label: "Net profit", value: usd.format(net), tone: tone(net) },
    { label: "Margin on costed sales", value: fmtPct(marginPct(gross, sum("costed_sales"))), tone: "" },
  ];
  const points = months.filter((m) => m.month).slice(0, 12).reverse()
    .map((m) => ({ label: shortMonth(m.month), sales: m.sales, profit: m.net_profit }));
  const buyers = mergeBuyers(buyerRes.data ?? [], companyPieces);
  const topBuyers = [...buyers].filter((b) => b.sales > 0).sort((a, b) => b.sales - a.sales).slice(0, 5)
    .map((b) => ({ key: b.buyer_id, name: b.buyer, value: b.sales, note: `Profit ${usd.format(b.profit)}` }));

  // Pieces out on memo: shown on their own and never added to the profit above, until each one is sold.
  const held = (heldRes.data ?? []) as Held[];
  const heldCost = held.reduce((n, h) => n + num(h.cost), 0);
  const heldNoCost = held.filter((h) => h.cost === null).length;
  const heldMap = new Map<string, HeldGroup>();
  for (const h of held) {
    const key = `${(h.memo_no ?? "").toLowerCase()}|${h.held_by.trim().toLowerCase()}`;
    const g = heldMap.get(key) ?? { memo: h.memo_no, who: h.held_by, pieces: 0, cost: 0 };
    g.pieces += 1;
    g.cost += num(h.cost);
    heldMap.set(key, g);
  }
  const heldGroups = [...heldMap.values()];
  const heldCustomers = new Set(heldGroups.map((g) => g.who.trim().toLowerCase())).size;

  const viewError = !!(pieceRes?.failed || buyerRes.error);
  const pieceRows = [...(pieceRes?.rows ?? []), ...companyRes.rows] as unknown as PieceRow[];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-3xl text-forest">Profit</h1>
        <p className="text-ink-soft">Vinere, P-Vinere, ADORNET and Trading together, each company&apos;s profit shown on its own. All figures in US dollars. Profit is counted when a piece is sold, whether or not it has been paid for yet. A returned piece is taken out of sales and profit.</p>
      </div>

      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-md border border-gold-soft bg-white p-4"><dt className="text-sm text-ink-soft">{c.label}</dt><dd className={clsx("font-display text-3xl text-forest", c.tone)}>{c.value}</dd></div>
        ))}
      </dl>
      {noCost > 0 && (
        <p role="status" className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {noCost} sold {noCost === 1 ? "piece has" : "pieces have"} no cost or purchase price on file ({usd.format(sum("no_cost_sales"))} of sales). {noCost === 1 ? "It is" : "They are"} left out of profit until a cost is entered.{" "}
          <Link href={`/dashboard/profit${buildQuery({ view: "piece", missing: "1" })}`} className="font-medium underline underline-offset-4">Show them</Link>
        </p>
      )}
      {(monthError || viewError) && <p role="alert" className="rounded-md border border-danger/40 bg-red-50 p-3 text-danger">Could not load the report. Please refresh the page.</p>}
      {companyRes.failed && <p role="alert" className="rounded-md border border-danger/40 bg-red-50 p-3 text-danger">Could not load the P-Vinere and ADORNET pieces, so they are missing from the figures below. Please refresh the page; if it keeps happening, the database update supabase/migrations/20261219000033_company_profit.sql has not been run yet.</p>}

      {held.length > 0 && (
        <section aria-labelledby="out-memo" className="space-y-3 rounded-md border border-amber-300 bg-amber-50 p-4 sm:p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="out-memo" className="font-display text-xl text-forest">Out on memo, not in profit yet</h2>
            <Link href="/dashboard/out" className="text-sm font-medium text-forest underline underline-offset-4">All pieces out</Link>
          </div>
          <p className="text-sm">
            {held.length} {held.length === 1 ? "piece is" : "pieces are"} out with {heldCustomers} {heldCustomers === 1 ? "customer" : "customers"}. Cost tied up: <strong>{usd.format(heldCost)}</strong>
            {heldNoCost > 0 ? ` (${heldNoCost} without a cost on file)` : ""}. They are not in the sales or profit above; each one counts when it is sold.
          </p>
          <ul className="divide-y divide-gold-soft rounded-md border border-gold-soft bg-white text-sm">
            {heldGroups.slice(0, 8).map((g) => (
              <li key={`${g.memo}-${g.who}`} className="flex flex-wrap justify-between gap-3 px-3 py-2">
                <span>{g.who}{g.memo ? ` · Memo ${g.memo}` : " · no memo"}</span>
                <span className="text-ink-soft">{g.pieces} {g.pieces === 1 ? "piece" : "pieces"}{g.cost > 0 ? ` · cost ${usd.format(g.cost)}` : ""}</span>
              </li>
            ))}
          </ul>
          {heldGroups.length > 8 && <p className="text-sm text-ink-soft">And {heldGroups.length - 8} more. See all pieces out.</p>}
        </section>
      )}

      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <section aria-labelledby="chart-months" className="rounded-md border border-gold-soft bg-white p-4 sm:p-5">
          <h2 id="chart-months" className="font-display text-xl text-forest">Sales vs net profit</h2>
          <p className="text-sm text-ink-soft">By month, last {points.length || 12} months. Net profit = profit of all companies and trading − expenses.</p>
          <SalesProfitChart data={points} label="Sales and net profit by month" />
        </section>
        <section aria-labelledby="chart-buyers" className="rounded-md border border-gold-soft bg-white p-4 sm:p-5">
          <h2 id="chart-buyers" className="font-display text-xl text-forest">Top buyers</h2>
          <p className="text-sm text-ink-soft">The five biggest by sales</p>
          <TopBars rows={topBuyers} />
        </section>
      </div>

      <nav aria-label="Report view" className="flex flex-wrap gap-2">
        {VIEWS.map((v) => (
          <Link key={v} href={`/dashboard/profit${buildQuery({ view: v })}`} aria-current={v === view ? "page" : undefined}
            className={clsx("inline-flex min-h-11 items-center rounded-md px-4 text-sm font-semibold", v === view ? "bg-forest text-ivory" : "border border-gold-soft bg-white hover:bg-parchment")}>{VIEW_LABEL[v]}</Link>
        ))}
      </nav>

      {view === "piece" && (
        <PieceProfitBrowser rows={pieceRows}
          initial={{ q: (sp.q ?? "").slice(0, 80), kind: (PIECE_KINDS as readonly string[]).includes(sp.kind ?? "") ? (sp.kind as string) : "", missing: sp.missing === "1", page: parsePage(sp.page) }} />
      )}

      {view === "month" && (
        <>
          <div className="hidden overflow-x-auto rounded-md border border-gold-soft bg-white md:block">
            <table className="w-full min-w-[58rem] text-sm">
              <caption className="sr-only">Profit by month</caption>
              <thead className="bg-parchment"><tr>{th("Month")}{th("Pieces sold", true)}{th("Sales", true)}{th("Vinere", true)}{th("P-Vinere", true)}{th("ADORNET", true)}{th("Trading", true)}{th("Expenses", true)}{th("Net profit", true)}</tr></thead>
              <tbody className="divide-y divide-gold-soft">
                {months.map((m) => (
                  <tr key={String(m.month)} className="hover:bg-ivory">
                    <td className="px-3 py-2 font-medium">{monthLabel(m.month)}{m.no_cost_pieces > 0 && <span className="ml-2 text-xs font-normal text-amber-700">{m.no_cost_pieces} without cost</span>}</td>
                    <td className="px-3 py-2 text-right">{m.pieces_sold}</td><td className="px-3 py-2 text-right">{usd.format(m.sales)}</td>
                    <td className="px-3 py-2 text-right">{money(m.order_profit)}</td><td className="px-3 py-2 text-right">{money(m.pv_profit)}</td>
                    <td className="px-3 py-2 text-right">{money(m.ad_profit)}</td><td className="px-3 py-2 text-right">{money(m.trade_profit)}</td>
                    <td className="px-3 py-2 text-right">{usd.format(m.expenses)}</td><td className="px-3 py-2 text-right font-medium">{money(m.net_profit)}</td>
                  </tr>
                ))}
                {months.length === 0 && !monthError && <tr><td colSpan={9} className="px-3 py-10 text-center text-ink-soft">No sales or expenses yet.</td></tr>}
              </tbody>
              {months.length > 0 && (
                <tfoot className="border-t-2 border-gold-soft bg-parchment font-medium"><tr>
                  <td className="px-3 py-2">Total</td><td className="px-3 py-2 text-right">{sum("pieces_sold")}</td><td className="px-3 py-2 text-right">{usd.format(sum("sales"))}</td>
                  <td className="px-3 py-2 text-right">{money(orderProfit)}</td><td className="px-3 py-2 text-right">{money(pvProfit)}</td><td className="px-3 py-2 text-right">{money(adProfit)}</td>
                  <td className="px-3 py-2 text-right">{money(tradeProfit)}</td><td className="px-3 py-2 text-right">{usd.format(expenses)}</td><td className="px-3 py-2 text-right">{money(net)}</td>
                </tr></tfoot>
              )}
            </table>
          </div>
          <ul className="space-y-3 md:hidden" aria-label="Profit by month">
            {months.map((m) => (
              <Tile key={String(m.month)} title={monthLabel(m.month)} subtitle={`${m.pieces_sold} pieces sold`}
                right={<><p className="font-medium">{money(m.net_profit)}</p><p className="text-ink-soft">net</p></>}
                facts={[["Sales", usd.format(m.sales)], ["Vinere profit", money(m.order_profit)], ["P-Vinere profit", money(m.pv_profit)], ["ADORNET profit", money(m.ad_profit)], ["Trading profit", money(m.trade_profit)], ["Expenses", usd.format(m.expenses)], ["Net profit", money(m.net_profit)], ["Without cost", m.no_cost_pieces]]} />
            ))}
            {months.length === 0 && !monthError && <TileEmpty>No sales or expenses yet.</TileEmpty>}
          </ul>
          <p className="text-sm text-ink-soft">Sales and profit fall in the month of Date Sold; expenses in the month of their date. Net profit = Vinere + P-Vinere + ADORNET + trading profit − expenses.</p>
        </>
      )}

      {view === "buyer" && (
        <>
          <div className="hidden overflow-x-auto rounded-md border border-gold-soft bg-white md:block">
            <table className="w-full min-w-[58rem] text-sm">
              <caption className="sr-only">Profit by buyer</caption>
              <thead className="bg-parchment"><tr>{th("Buyer")}{th("Pieces sold", true)}{th("Sales", true)}{th("Vinere", true)}{th("P-Vinere", true)}{th("ADORNET", true)}{th("Trading", true)}{th("Total profit", true)}{th("Margin", true)}</tr></thead>
              <tbody className="divide-y divide-gold-soft">
                {buyers.map((b) => (
                  <tr key={b.buyer_id} className="hover:bg-ivory">
                    <td className="px-3 py-2 font-medium">{b.buyer}{b.no_cost_pieces > 0 && <span className="ml-2 text-xs font-normal text-amber-700">{b.no_cost_pieces} without cost</span>}</td>
                    <td className="px-3 py-2 text-right">{b.pieces_sold}</td><td className="px-3 py-2 text-right">{usd.format(b.sales)}</td>
                    <td className="px-3 py-2 text-right">{money(b.order_profit)}</td><td className="px-3 py-2 text-right">{money(b.pv_profit)}</td>
                    <td className="px-3 py-2 text-right">{money(b.ad_profit)}</td><td className="px-3 py-2 text-right">{money(b.trade_profit)}</td>
                    <td className="px-3 py-2 text-right font-medium">{money(b.profit)}</td><td className="px-3 py-2 text-right">{fmtPct(marginPct(b.profit, b.costed_sales))}</td>
                  </tr>
                ))}
                {buyers.length === 0 && !viewError && <tr><td colSpan={9} className="px-3 py-10 text-center text-ink-soft">No sales yet.</td></tr>}
              </tbody>
            </table>
          </div>
          <ul className="space-y-3 md:hidden" aria-label="Profit by buyer">
            {buyers.map((b) => (
              <Tile key={b.buyer_id} title={b.buyer} subtitle={`${b.pieces_sold} pieces sold`}
                right={<p className="font-medium">{money(b.profit)}</p>}
                facts={[["Sales", usd.format(b.sales)], ["Vinere profit", money(b.order_profit)], ["P-Vinere profit", money(b.pv_profit)], ["ADORNET profit", money(b.ad_profit)], ["Trading profit", money(b.trade_profit)], ["Total profit", money(b.profit)], ["Margin", fmtPct(marginPct(b.profit, b.costed_sales))], ["Without cost", b.no_cost_pieces]]} />
            ))}
            {buyers.length === 0 && !viewError && <TileEmpty>No sales yet.</TileEmpty>}
          </ul>
          <p className="text-sm text-ink-soft">Expenses are not tied to a buyer, so they appear only in the cards above and the month totals. Margin = profit ÷ sales of pieces that have a cost.</p>
        </>
      )}
    </div>
  );
}
