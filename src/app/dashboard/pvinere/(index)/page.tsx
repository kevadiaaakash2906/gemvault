import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Heading, Text } from "@astryxdesign/core/Text";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { num, parsePage, pickSort } from "@/lib/ledger";
import { KpiStrip } from "@/components/kpi";
import { ColumnPicker } from "@/components/column-picker";
import { OrdersBrowser, type CostRow, type HoldInfo, type OrderRow } from "@/components/orders-browser";
import { COLUMNS } from "@/lib/columns";
import { getHiddenColumns } from "@/lib/column-prefs";
import { ordersCards, pvineIds } from "@/lib/company-orders";

export const metadata: Metadata = { title: "P-Vinere" };
const SORTS = ["sr_no", "order_date", "style_no", "in_ct", "sale_price", "date_sold"] as const;
const STATUSES = ["Not Sold", "Out", "Unpaid", "Partial", "Paid"];
type SP = { q?: string; ct?: string; status?: string; type?: string; sort?: string; dir?: string; page?: string };
type Client = Awaited<ReturnType<typeof createClient>>;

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

export default async function PVinerePage({ searchParams }: { searchParams: Promise<SP> }) {
  const session = await requirePermission("orders.view");
  const sp = await searchParams;
  const owner = can(session.role, "costs.view");
  const limited = session.role === "pv_staff";   // P-Vinere staff never see payments, so payment columns and cards are left out
  const sort = pickSort(sp.sort, SORTS, "sr_no");
  const dir = sp.dir === "asc" ? "asc" : sp.dir === "desc" ? "desc" : sort === "sr_no" ? "desc" : "asc";
  const supabase = await createClient();

  const [orders, costs, kRes, stockRes, hidden, holdRes, pv] = await Promise.all([
    fetchAll(supabase, "order_overview", "sr_no"),
    owner ? fetchAll(supabase, "order_costs", "order_id") : Promise.resolve({ rows: [] as Record<string, unknown>[], failed: false }),
    Promise.resolve(supabase.from("company_orders_kpi").select("*").eq("company", "pvinere").maybeSingle()),
    Promise.resolve(supabase.rpc("live_stock_value_company", { p_company: "pvinere" })),
    getHiddenColumns(supabase, "orders"),
    Promise.resolve(supabase.from("held_pieces").select("piece_id,held_by,memo_no,memo_id").eq("kind", "Order").limit(5000)),
    pvineIds(supabase),
  ]);
  let rows = (orders.rows as unknown as OrderRow[]).filter((r) => pv.has(String(r.id)));
  if (limited) rows = rows.map((r) => ({ ...r, payment_status: r.sale_price !== null ? "Sold" : r.payment_status, memo_paid: null, memo_balance: null }));
  const holds: Record<string, HoldInfo> = {};
  (holdRes.data ?? []).forEach((h) => { holds[String(h.piece_id)] = { held_by: String(h.held_by), memo_no: h.memo_no ? String(h.memo_no) : null, memo_id: h.memo_id ? String(h.memo_id) : null }; });

  const paths = [...new Set(rows.map((r) => r.style_thumb_path).filter((p): p is string => !!p))];
  const thumbs: Record<string, string> = {};
  if (paths.length) {
    const { data: signed } = await supabase.storage.from("style-photos").createSignedUrls(paths, 3600);
    (signed ?? []).forEach((x) => { if (x.path && x.signedUrl) thumbs[x.path] = x.signedUrl; });
  }
  const costMap: Record<string, CostRow> = {};
  costs.rows.forEach((c) => { costMap[String(c.order_id)] = c as unknown as CostRow; });

  const k = kRes.data;
  const cards = ordersCards(k, owner, num(stockRes.data ?? k?.stock_value), limited);

  return (
    <VStack gap={5}>
      <HStack gap={3} justify="between" vAlign="end" wrap="wrap">
        <VStack gap={1}>
          <Heading level={1} type="display-2">P-Vinere</Heading>
          <Text color="secondary">{limited ? "Your pieces: add them, record sales, and mark pieces out with customers." : "Pieces of P-Vinere. Their profit is kept apart from Vinere. They can share a memo with Orders and Trading pieces."}</Text>
        </VStack>
        <HStack gap={2} wrap="wrap">
          <HStack className="hidden lg:flex"><ColumnPicker table="orders" columns={COLUMNS.orders.filter((c) => owner || !c.ownerOnly)} initialHidden={hidden} /></HStack>
          {can(session.role, "pvinere.edit") && <Button href="/dashboard/pvinere/new" label="Add order" variant="primary" icon={<Plus className="size-4" aria-hidden />} />}
        </HStack>
      </HStack>

      {cards.length > 0 && <KpiStrip cards={cards} label="P-Vinere summary" />}

      {(orders.failed || costs.failed) && <Banner status="error" collapsible={false} title="Could not load all pieces. Please refresh the page." />}

      <OrdersBrowser rows={rows} costs={costMap} thumbs={thumbs} holds={holds} owner={owner} basePath="/dashboard/pvinere"
        initial={{
          q: (sp.q ?? "").slice(0, 80), ct: (sp.ct ?? "").slice(0, 20), status: STATUSES.includes(sp.status ?? "") ? (sp.status as string) : "",
          type: sp.type ?? "", sort, dir, page: parsePage(sp.page),
        }} />
    </VStack>
  );
}
