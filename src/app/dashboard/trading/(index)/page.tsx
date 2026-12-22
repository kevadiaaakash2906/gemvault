import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { DownloadButton } from "@/components/download-button";
import { PageHeader } from "@/components/page-header";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { num, parsePage, usd } from "@/lib/ledger";
import { KpiStrip, type Kpi } from "@/components/kpi";
import { signedUsd } from "@/lib/reports";
import { ColumnPicker } from "@/components/column-picker";
import { COLUMNS } from "@/lib/columns";
import { getHiddenColumns } from "@/lib/column-prefs";
import { TradingBrowser, type TradeCost, type TradeRow } from "@/components/trading-browser";
import type { HoldInfo } from "@/components/orders-browser";

export const metadata: Metadata = { title: "Trading" };
const STATUSES = ["Not Sold", "Out", "Unpaid", "Partial", "Paid"];
type SP = { q?: string; status?: string; page?: string };
type Client = Awaited<ReturnType<typeof createClient>>;
type StockRow = { id: string; trade_costs: { purchase_price: number } | { purchase_price: number }[] | null };

/** Reads a whole table, 1000 rows at a time (the database returns at most 1000 per request). */
async function fetchAll(supabase: Client, table: string, order: string): Promise<{ rows: Record<string, unknown>[]; failed: boolean }> {
  const rows: Record<string, unknown>[] = [];
  for (let from = 0; from < 20000; from += 1000) {
    const { data, error } = await supabase.from(table).select("*").order(order, { ascending: false }).range(from, from + 999);
    if (error) return { rows, failed: true };
    rows.push(...(data ?? []));
    if ((data ?? []).length < 1000) break;
  }
  return { rows, failed: false };
}

export default async function TradingPage({ searchParams }: { searchParams: Promise<SP> }) {
  const session = await requirePermission("trades.view");
  const sp = await searchParams;
  const owner = can(session.role, "costs.view");
  const supabase = await createClient();

  // Everything is asked for at the same time, once. After this, searching never calls the server.
  const [trades, costs, kRes, stockRes, heldRes, hidden] = await Promise.all([
    fetchAll(supabase, "trade_overview", "sr_no"),
    owner ? fetchAll(supabase, "trade_costs", "trade_id") : Promise.resolve({ rows: [] as Record<string, unknown>[], failed: false }),
    Promise.resolve(supabase.from("trades_kpi").select("*").maybeSingle()),
    // Unsold pieces with their purchase price (a returned piece is unsold again, so it is included).
    Promise.resolve(supabase.from("trades").select("id,trade_costs(purchase_price)").is("sale_price", null).limit(5000)),
    Promise.resolve(supabase.from("held_pieces").select("piece_id,held_by,memo_no,memo_id").eq("kind", "Trade").limit(5000)),   // items out with a customer
    getHiddenColumns(supabase, "trading"),
  ]);

  const rows = trades.rows as unknown as TradeRow[];
  const costMap: Record<string, TradeCost> = {};
  costs.rows.forEach((c) => { costMap[String(c.trade_id)] = c as unknown as TradeCost; });
  const holds: Record<string, HoldInfo> = {};
  (heldRes.data ?? []).forEach((h) => { holds[String(h.piece_id)] = { held_by: String(h.held_by), memo_no: h.memo_no ? String(h.memo_no) : null, memo_id: h.memo_id ? String(h.memo_id) : null }; });

  const k = kRes.data;
  const stockRows = (stockRes.data ?? []) as unknown as StockRow[];
  const stockCount = stockRows.length;
  const stockValue = stockRows.reduce((sum, r) => {
    const c = Array.isArray(r.trade_costs) ? r.trade_costs[0] : r.trade_costs;
    return sum + num(c?.purchase_price);
  }, 0);
  const stockNote = `${stockCount} ${stockCount === 1 ? "piece" : "pieces"} not sold yet`;
  const cards: Kpi[] = !k ? [] : owner ? [
    { label: "Total invested", value: usd.format(num(k.invested)), sub: `in ${num(k.total_trades)} ${num(k.total_trades) === 1 ? "item" : "items"}` },
    { label: "Total sales", value: usd.format(num(k.sales)), sub: "from the items sold" },
    { label: "Net profit / loss", value: signedUsd(num(k.net_pl)), sub: "on sold items only", tone: num(k.net_pl) < 0 ? "bad" : undefined },
    { label: "Collected", value: usd.format(num(k.collected)), sub: "from buyers so far" },
    { label: "Outstanding", value: usd.format(num(k.outstanding)), sub: "still owed by buyers", tone: num(k.outstanding) > 0 ? "warn" : undefined },
    { label: "Stock value", value: usd.format(stockValue), sub: `${stockNote}, at purchase price` },
  ] : [
    { label: "Total sales", value: usd.format(num(k.sales)), sub: "from the items sold" },
    { label: "Collected", value: usd.format(num(k.collected)), sub: "from buyers so far" },
    { label: "Outstanding", value: usd.format(num(k.outstanding)), sub: "still owed by buyers", tone: num(k.outstanding) > 0 ? "warn" : undefined },
    { label: "Stock on hand", value: String(stockCount), sub: "pieces not sold yet" },
  ];

  return (
    <VStack gap={5}>
      <PageHeader
        title="Trading"
        description="Pieces bought from other dealers to sell on, with what each cost and sold for."
        actions={<>
          <HStack className="hidden lg:flex"><ColumnPicker table="trading" columns={COLUMNS.trading.filter((c) => owner || !c.ownerOnly)} initialHidden={hidden} /></HStack>
          <DownloadButton href="/dashboard/export?sheet=trading" />
          {can(session.role, "trades.edit") && <Button href="/dashboard/trading/new" label="Add item" variant="primary" icon={<Plus className="size-4" aria-hidden />} />}
        </>}
      />

      {cards.length > 0 && <KpiStrip cards={cards} label="Trading summary" />}

      {(trades.failed || costs.failed) && <Banner status="error" collapsible={false} title="Could not load all trades. Please refresh the page." />}

      <TradingBrowser rows={rows} costs={costMap} holds={holds} owner={owner} canEdit={can(session.role, "trades.edit")}
        initial={{ q: (sp.q ?? "").slice(0, 80), status: STATUSES.includes(sp.status ?? "") ? (sp.status as string) : "", page: parsePage(sp.page) }} />
    </VStack>
  );
}
