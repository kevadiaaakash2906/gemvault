import type { Metadata } from "next";
import { Banner } from "@astryxdesign/core/Banner";
import { Card } from "@astryxdesign/core/Card";
import { Divider } from "@astryxdesign/core/Divider";
import { Grid } from "@astryxdesign/core/Grid";
import { Link as TextLink } from "@astryxdesign/core/Link";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Heading, Text } from "@astryxdesign/core/Text";
import { LinkTabs } from "@/components/link-tabs";
import { PageHeader } from "@/components/page-header";
import { StatementLine } from "@/components/statement";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { fetchAllRows } from "@/lib/fetch-all";
import { buildQuery, parsePage, pickSort, usd } from "@/lib/ledger";
import { PIECE_KINDS, fmtPct, marginPct, mergeBuyers, mergeMonths, monthLabel, type CompanyBuyer, type CompanyMonth } from "@/lib/reports";
import { TopBars, type BarRow } from "@/components/charts";
import { PieceProfitBrowser, type PieceRow } from "@/components/piece-profit-browser";
import { Breakdown } from "./breakdown";

export const metadata: Metadata = { title: "Profit" };
const VIEWS = ["month", "buyer", "piece"] as const;
const VIEW_LABEL = { month: "By month", buyer: "By buyer", piece: "By piece" } as const;
/** Each company's profit, in the order it is shown everywhere on this page. */
const COMPANIES = [["order_profit", "Vinere"], ["pv_profit", "P-Vinere"], ["ad_profit", "ADORNET"], ["trade_profit", "Trading"]] as const;
const COMPANY_HEADS = COMPANIES.map(([, name]) => name);
const orEmpty = (n: number) => (n === 0 ? "" : usd.format(n));
type SP = { view?: string; q?: string; kind?: string; missing?: string; page?: string };

export default async function ProfitPage({ searchParams }: { searchParams: Promise<SP> }) {
  const session = await requirePermission("reports.profit");
  const sp = await searchParams;
  const view = pickSort(sp.view, VIEWS, "month");
  const supabase = await createClient();

  // Everything this page needs is asked for at the same time, so you wait for ONE database round trip, not two.
  // Vinere and Trading come from the report views; P-Vinere and ADORNET are added in beside them (the company_ views).
  const [{ data: monthRows, error: monthError }, companyMonths, pieceRes, companyPieces, buyerRes, companyBuyers] = await Promise.all([
    supabase.from("monthly_profit").select("*").order("month", { ascending: false, nullsFirst: false }),
    supabase.from("company_monthly_profit").select("*"),
    view === "piece" ? fetchAllRows(supabase, "piece_profit", "sr_no") : null,
    view === "piece" ? fetchAllRows(supabase, "company_piece_profit", "sr_no") : null,
    view === "buyer" ? supabase.from("buyer_profit").select("*") : null,
    view === "buyer" ? supabase.from("company_buyer_profit").select("*") : null,
  ]);
  const companyFailed = !!(companyMonths.error || companyPieces?.failed || companyBuyers?.error);
  const months = mergeMonths(monthRows ?? [], (companyMonths.data ?? []) as CompanyMonth[]);
  const sum = (k: Exclude<keyof (typeof months)[number], "month">) => months.reduce((n, m) => n + m[k], 0);
  const expenses = sum("expenses");
  const gross = COMPANIES.reduce((n, [k]) => n + sum(k), 0);
  const net = gross - expenses;
  const noCost = sum("no_cost_pieces");
  const parts: BarRow[] = [
    ...COMPANIES.map(([k, name]) => ({ key: k, name, value: sum(k) })),
    { key: "expenses", name: "Expenses", value: -expenses, isCost: true },
  ].filter((p) => p.value !== 0);
  const failed = !!(monthError || pieceRes?.failed || buyerRes?.error);

  return (
    <VStack gap={5}>
      <PageHeader title="Profit" description="A piece counts once it is sold, paid or not. Returned pieces are taken out." />

      {failed && <Banner status="error" collapsible={false} title="Could not load the report. Please refresh the page." />}
      {companyFailed && <Banner status="error" collapsible={false} title="Could not load the P-Vinere and ADORNET pieces, so they are missing from the figures below. Please refresh the page; if it keeps happening, the database update supabase/migrations/20270102000037_company_totals.sql has not been run yet." />}

      <Card padding={6}>
        <Grid columns={{ minWidth: 280, repeat: "fit" }} gap={8}>
          <VStack gap={4} justify="between">
            <VStack gap={1}>
              <Heading level={2}>Net profit</Heading>
              <Text type="large" size="4xl" weight="medium" hasTabularNumbers className={net < 0 ? "text-ax-error" : undefined}>{usd.format(net)}</Text>
            </VStack>
            <VStack gap={0}>
              <StatementLine label="Sales" value={usd.format(sum("sales"))} />
              <Divider />
              <StatementLine label="Margin before expenses" value={fmtPct(marginPct(gross, sum("costed_sales")))} />
              {noCost > 0 && (
                <>
                  <Divider />
                  <HStack gap={2} paddingBlock={2}>
                    <HStack vAlign="center" className="h-5 shrink-0"><StatusDot variant="warning" label="Needs attention" /></HStack>
                    <Text type="supporting">
                      {noCost} sold {noCost === 1 ? "piece has" : "pieces have"} no cost, so {usd.format(sum("no_cost_sales"))} of sales is not in the profit.{" "}
                      <TextLink href={`/dashboard/profit${buildQuery({ view: "piece", missing: "1" })}`} type="supporting">Add the {noCost === 1 ? "cost" : "costs"}</TextLink>
                    </Text>
                  </HStack>
                </>
              )}
            </VStack>
          </VStack>
          <VStack gap={2}>
            <Heading level={2}>Where it came from</Heading>
            <TopBars rows={parts} />
          </VStack>
        </Grid>
      </Card>

      <LinkTabs label="Report view" value={view} tabs={VIEWS.map((v) => ({ value: v, label: VIEW_LABEL[v], href: `/dashboard/profit${buildQuery({ view: v })}` }))} />

      {view === "month" && !monthError && (
        <Breakdown label="Profit by month" nameHead="Month" heads={[...COMPANY_HEADS, "Expenses"]} profitHead="Net profit"
          rows={months.map((m) => ({
            key: String(m.month), name: monthLabel(m.month), sold: m.pieces_sold, noCost: m.no_cost_pieces, sales: m.sales, profit: m.net_profit,
            cells: [...COMPANIES.map(([k]) => orEmpty(m[k])), orEmpty(-m.expenses)],
          }))} />
      )}
      {buyerRes && !buyerRes.error && (
        <Breakdown label="Profit by buyer" nameHead="Buyer" heads={[...COMPANY_HEADS, "Margin"]} profitHead="Profit before expenses"
          rows={mergeBuyers(buyerRes.data ?? [], (companyBuyers?.data ?? []) as CompanyBuyer[]).map((b) => ({
            key: b.buyer_id, name: b.buyer, href: can(session.role, "buyers.view") ? `/dashboard/buyers/${b.buyer_id}` : undefined, sold: b.pieces_sold, noCost: b.no_cost_pieces, sales: b.sales, profit: b.profit,
            cells: [...COMPANIES.map(([k]) => orEmpty(b[k])), b.costed_sales > 0 ? fmtPct(marginPct(b.profit, b.costed_sales)) : ""],
          }))} />
      )}
      {pieceRes && (
        <PieceProfitBrowser rows={[...pieceRes.rows, ...(companyPieces?.rows ?? [])] as unknown as PieceRow[]}
          initial={{ q: (sp.q ?? "").slice(0, 80), kind: (PIECE_KINDS as readonly string[]).includes(sp.kind ?? "") ? (sp.kind as string) : "", missing: sp.missing === "1", page: parsePage(sp.page) }} />
      )}
    </VStack>
  );
}
