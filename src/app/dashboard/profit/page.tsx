import type { Metadata } from "next";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { List, ListItem } from "@astryxdesign/core/List";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Table, TableBody, TableCell, TableFooter, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Heading, Text } from "@astryxdesign/core/Text";
import { KpiStrip, type Kpi } from "@/components/kpi";
import { LinkTabs } from "@/components/link-tabs";
import { MoreLink } from "@/components/more-link";
import { PageHeader } from "@/components/page-header";
import { requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fetchAllRows } from "@/lib/fetch-all";
import { buildQuery, num, parsePage, pickSort, usd } from "@/lib/ledger";
import { PIECE_KINDS, fmtPct, marginPct, mergeBuyers, mergeMonths, monthLabel, type CompanyPiece } from "@/lib/reports";
import { SalesProfitChart, TopBars, shortMonth } from "@/components/charts";
import { PieceProfitBrowser, type PieceRow } from "@/components/piece-profit-browser";

export const metadata: Metadata = { title: "Profit" };
const VIEWS = ["piece", "month", "buyer"] as const;
const VIEW_LABEL = { piece: "Per piece", month: "By month", buyer: "By buyer" } as const;
type SP = { view?: string; q?: string; kind?: string; missing?: string; page?: string };
type Held = { kind: string; piece_id: string; held_by: string; memo_no: string | null; cost: number | null };
type HeldGroup = { memo: string | null; who: string; pieces: number; cost: number };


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
  const bad = (v: number) => (v < 0 ? ("bad" as const) : undefined);
  const cards: Kpi[] = [
    { label: "Sales", value: usd.format(sum("sales")), sub: "all companies and trading" },
    { label: "Vinere profit", value: usd.format(orderProfit), sub: "orders sold", tone: bad(orderProfit) },
    { label: "P-Vinere profit", value: usd.format(pvProfit), sub: "pieces sold", tone: bad(pvProfit) },
    { label: "ADORNET profit", value: usd.format(adProfit), sub: "pieces sold", tone: bad(adProfit) },
    { label: "Trading profit", value: usd.format(tradeProfit), sub: "items sold", tone: bad(tradeProfit) },
    { label: "Expenses", value: usd.format(expenses), sub: "taken off net profit" },
    { label: "Net profit", value: usd.format(net), sub: "profit minus expenses", tone: bad(net) },
    { label: "Margin on costed sales", value: fmtPct(marginPct(gross, sum("costed_sales"))), sub: "pieces with a cost on file" },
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

  const right = "text-end";
  const amount = (n: number, strong?: boolean) => <Text type={strong ? "label" : "body"} hasTabularNumbers className={n < 0 ? "text-ax-error" : undefined}>{usd.format(n)}</Text>;
  const noCostNote = (n: number) => n > 0 && <Text type="supporting" color="secondary"> · {n} without cost</Text>;

  return (
    <VStack gap={5}>
      <PageHeader
        title="Profit"
        description="Vinere, P-Vinere, ADORNET and Trading together, each company's profit shown on its own. All figures in US dollars. Profit is counted when a piece is sold, whether or not it has been paid for yet. A returned piece is taken out of sales and profit."
      />

      <KpiStrip cards={cards} label="Profit summary" />
      {noCost > 0 && (
        <Banner
          status="warning"
          collapsible={false}
          title={`${noCost} sold ${noCost === 1 ? "piece has" : "pieces have"} no cost or purchase price on file (${usd.format(sum("no_cost_sales"))} of sales). ${noCost === 1 ? "It is" : "They are"} left out of profit until a cost is entered.`}
          endContent={<Button href={`/dashboard/profit${buildQuery({ view: "piece", missing: "1" })}`} label="Show them" variant="secondary" size="sm" />}
        />
      )}
      {(monthError || viewError) && <Banner status="error" collapsible={false} title="Could not load the report. Please refresh the page." />}
      {companyRes.failed && <Banner status="error" collapsible={false} title="Could not load the P-Vinere and ADORNET pieces, so they are missing from the figures below. Please refresh the page; if it keeps happening, the database update supabase/migrations/20261219000033_company_profit.sql has not been run yet." />}

      {held.length > 0 && (
        <Card padding={6}>
          <VStack gap={3} as="section" aria-labelledby="out-memo">
            <HStack gap={3} justify="between" vAlign="start" wrap="wrap">
              <VStack gap={1}>
                <HStack gap={2} vAlign="center">
                  <StatusDot variant="warning" label="Not counted yet" />
                  <Heading level={2} id="out-memo">Out on memo, not in profit yet</Heading>
                </HStack>
                <Text type="supporting" color="secondary">
                  {held.length} {held.length === 1 ? "piece is" : "pieces are"} out with {heldCustomers} {heldCustomers === 1 ? "customer" : "customers"}, cost tied up {usd.format(heldCost)}
                  {heldNoCost > 0 ? ` (${heldNoCost} without a cost on file)` : ""}. Each one counts when it is sold.
                </Text>
              </VStack>
              <MoreLink href="/dashboard/out">All pieces out</MoreLink>
            </HStack>
            <List hasDividers edge="flush" density="compact" aria-label="Pieces out on memo">
              {heldGroups.slice(0, 8).map((g) => (
                <ListItem
                  key={`${g.memo}-${g.who}`}
                  label={g.who}
                  description={g.memo ? `Memo ${g.memo}` : "No memo"}
                  endContent={<Text type="supporting" color="secondary" hasTabularNumbers>{g.pieces} {g.pieces === 1 ? "piece" : "pieces"}{g.cost > 0 ? ` · cost ${usd.format(g.cost)}` : ""}</Text>}
                />
              ))}
            </List>
            {heldGroups.length > 8 && <Text type="supporting" color="secondary">And {heldGroups.length - 8} more under All pieces out.</Text>}
          </VStack>
        </Card>
      )}

      <Grid columns={{ minWidth: 320, repeat: "fit" }} gap={4}>
        <Card padding={6}>
          <VStack gap={3} as="section" aria-labelledby="chart-months">
            <VStack gap={1}>
              <Heading level={2} id="chart-months">Sales vs net profit</Heading>
              <Text type="supporting" color="secondary">By month, last {points.length || 12} months. Net profit = profit of all companies and trading − expenses.</Text>
            </VStack>
            <SalesProfitChart data={points} label="Sales and net profit by month" />
          </VStack>
        </Card>
        <Card padding={6}>
          <VStack gap={3} as="section" aria-labelledby="chart-buyers">
            <VStack gap={1}>
              <Heading level={2} id="chart-buyers">Top buyers</Heading>
              <Text type="supporting" color="secondary">The five biggest by sales</Text>
            </VStack>
            <TopBars rows={topBuyers} />
          </VStack>
        </Card>
      </Grid>

      <LinkTabs label="Report view" value={view} tabs={VIEWS.map((v) => ({ value: v, label: VIEW_LABEL[v], href: `/dashboard/profit${buildQuery({ view: v })}` }))} />

      {view === "piece" && (
        <PieceProfitBrowser rows={pieceRows}
          initial={{ q: (sp.q ?? "").slice(0, 80), kind: (PIECE_KINDS as readonly string[]).includes(sp.kind ?? "") ? (sp.kind as string) : "", missing: sp.missing === "1", page: parsePage(sp.page) }} />
      )}

      {view === "month" && (
        <>
          <Card padding={0} className="hidden md:block">
            <Table aria-label="Profit by month" density="compact" hasHover>
              <TableHeader>
                <TableRow isHeaderRow>
                  <TableHeaderCell scope="col">Month</TableHeaderCell>
                  {["Pieces sold", "Sales", "Vinere", "P-Vinere", "ADORNET", "Trading", "Expenses", "Net profit"].map((h) => <TableHeaderCell key={h} scope="col" className={right}>{h}</TableHeaderCell>)}
                </TableRow>
              </TableHeader>
              <TableBody>
                {months.map((m) => (
                  <TableRow key={String(m.month)}>
                    <TableHeaderCell scope="row"><Text type="label">{monthLabel(m.month)}</Text>{noCostNote(m.no_cost_pieces)}</TableHeaderCell>
                    <TableCell className={right}><Text hasTabularNumbers>{m.pieces_sold}</Text></TableCell>
                    <TableCell className={right}>{amount(m.sales)}</TableCell>
                    <TableCell className={right}>{amount(m.order_profit)}</TableCell>
                    <TableCell className={right}>{amount(m.pv_profit)}</TableCell>
                    <TableCell className={right}>{amount(m.ad_profit)}</TableCell>
                    <TableCell className={right}>{amount(m.trade_profit)}</TableCell>
                    <TableCell className={right}>{amount(m.expenses)}</TableCell>
                    <TableCell className={right}>{amount(m.net_profit, true)}</TableCell>
                  </TableRow>
                ))}
                {months.length === 0 && !monthError && <TableRow><TableCell colSpan={9}><Text color="secondary" justify="center" display="block">No sales or expenses yet.</Text></TableCell></TableRow>}
              </TableBody>
              {months.length > 0 && (
                <TableFooter>
                  <TableRow>
                    <TableHeaderCell scope="row"><Text type="label">Total</Text></TableHeaderCell>
                    <TableCell className={right}><Text type="label" hasTabularNumbers>{sum("pieces_sold")}</Text></TableCell>
                    <TableCell className={right}>{amount(sum("sales"), true)}</TableCell>
                    <TableCell className={right}>{amount(orderProfit, true)}</TableCell>
                    <TableCell className={right}>{amount(pvProfit, true)}</TableCell>
                    <TableCell className={right}>{amount(adProfit, true)}</TableCell>
                    <TableCell className={right}>{amount(tradeProfit, true)}</TableCell>
                    <TableCell className={right}>{amount(expenses, true)}</TableCell>
                    <TableCell className={right}>{amount(net, true)}</TableCell>
                  </TableRow>
                </TableFooter>
              )}
            </Table>
          </Card>
          <Card padding={0} className="md:hidden">
            {months.length === 0 && !monthError ? <VStack padding={6}><Text color="secondary">No sales or expenses yet.</Text></VStack> : (
              <List hasDividers edge="padded" aria-label="Profit by month">
                {months.map((m) => (
                  <ListItem
                    key={String(m.month)}
                    align="start"
                    label={monthLabel(m.month)}
                    description={
                      <VStack gap={0.5} as="span">
                        <Text type="supporting" color="secondary">{m.pieces_sold} sold · sales {usd.format(m.sales)} · expenses {usd.format(m.expenses)}</Text>
                        <Text type="supporting" color="secondary">Vinere {usd.format(m.order_profit)} · P-Vinere {usd.format(m.pv_profit)} · ADORNET {usd.format(m.ad_profit)} · Trading {usd.format(m.trade_profit)}</Text>
                        {m.no_cost_pieces > 0 && <Text type="supporting" color="secondary">{m.no_cost_pieces} without cost</Text>}
                      </VStack>
                    }
                    endContent={<VStack gap={0} hAlign="end" as="span">{amount(m.net_profit, true)}<Text type="supporting" color="secondary">net</Text></VStack>}
                  />
                ))}
              </List>
            )}
          </Card>
          <Text type="supporting" color="secondary">Sales and profit fall in the month of Date Sold; expenses in the month of their date. Net profit = Vinere + P-Vinere + ADORNET + trading profit − expenses.</Text>
        </>
      )}

      {view === "buyer" && (
        <>
          <Card padding={0} className="hidden md:block">
            <Table aria-label="Profit by buyer" density="compact" hasHover>
              <TableHeader>
                <TableRow isHeaderRow>
                  <TableHeaderCell scope="col">Buyer</TableHeaderCell>
                  {["Pieces sold", "Sales", "Vinere", "P-Vinere", "ADORNET", "Trading", "Total profit", "Margin"].map((h) => <TableHeaderCell key={h} scope="col" className={right}>{h}</TableHeaderCell>)}
                </TableRow>
              </TableHeader>
              <TableBody>
                {buyers.map((b) => (
                  <TableRow key={b.buyer_id}>
                    <TableHeaderCell scope="row"><Text type="label">{b.buyer}</Text>{noCostNote(b.no_cost_pieces)}</TableHeaderCell>
                    <TableCell className={right}><Text hasTabularNumbers>{b.pieces_sold}</Text></TableCell>
                    <TableCell className={right}>{amount(b.sales)}</TableCell>
                    <TableCell className={right}>{amount(b.order_profit)}</TableCell>
                    <TableCell className={right}>{amount(b.pv_profit)}</TableCell>
                    <TableCell className={right}>{amount(b.ad_profit)}</TableCell>
                    <TableCell className={right}>{amount(b.trade_profit)}</TableCell>
                    <TableCell className={right}>{amount(b.profit, true)}</TableCell>
                    <TableCell className={right}><Text hasTabularNumbers>{fmtPct(marginPct(b.profit, b.costed_sales))}</Text></TableCell>
                  </TableRow>
                ))}
                {buyers.length === 0 && !viewError && <TableRow><TableCell colSpan={9}><Text color="secondary" justify="center" display="block">No sales yet.</Text></TableCell></TableRow>}
              </TableBody>
            </Table>
          </Card>
          <Card padding={0} className="md:hidden">
            {buyers.length === 0 && !viewError ? <VStack padding={6}><Text color="secondary">No sales yet.</Text></VStack> : (
              <List hasDividers edge="padded" aria-label="Profit by buyer">
                {buyers.map((b) => (
                  <ListItem
                    key={b.buyer_id}
                    align="start"
                    label={b.buyer}
                    description={
                      <VStack gap={0.5} as="span">
                        <Text type="supporting" color="secondary">{b.pieces_sold} sold · sales {usd.format(b.sales)} · margin {fmtPct(marginPct(b.profit, b.costed_sales))}</Text>
                        <Text type="supporting" color="secondary">Vinere {usd.format(b.order_profit)} · P-Vinere {usd.format(b.pv_profit)} · ADORNET {usd.format(b.ad_profit)} · Trading {usd.format(b.trade_profit)}</Text>
                        {b.no_cost_pieces > 0 && <Text type="supporting" color="secondary">{b.no_cost_pieces} without cost</Text>}
                      </VStack>
                    }
                    endContent={amount(b.profit, true)}
                  />
                ))}
              </List>
            )}
          </Card>
          <Text type="supporting" color="secondary">Expenses are not tied to a buyer, so they appear only in the summary above and the month totals. Margin = profit ÷ sales of pieces that have a cost.</Text>
        </>
      )}
    </VStack>
  );
}
