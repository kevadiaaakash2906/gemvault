import type { Metadata } from "next";
import { Banner } from "@astryxdesign/core/Banner";
import { VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { PageHeader } from "@/components/page-header";
import { requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { COMPANIES, SHOWS, cleanSearch, type CompanyFilter, type PrivateRow, type Show } from "@/lib/private-pieces";
import { PrivateFilters } from "./private-filters";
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
  return (
    <VStack gap={5} className="max-w-5xl">
      <PageHeader
        title="Private pieces"
        description={<>Pieces you make private never appear in the buyer catalogue or on share links: they are not counted, and a design whose pieces are all private is not shown at all, not even as out of stock. You and your team still see them everywhere else. Only owners can change this.{privateCount > 0 && <Text weight="medium"> {privateCount} {privateCount === 1 ? "piece is" : "pieces are"} private now.</Text>}</>}
      />

      {missing ? (
        <Banner status="error" collapsible={false} title="This page needs its database update first (supabase/migrations/20261219000032_private_pieces.sql)." />
      ) : (
        <>
          <PrivateFilters q={q} company={company} show={show} />
          <PrivateList rows={rows} />
          {more && <Text type="supporting" color="secondary">Showing the first {LIMIT} of each kind. Search or pick a company to find others.</Text>}
        </>
      )}
    </VStack>
  );
}
