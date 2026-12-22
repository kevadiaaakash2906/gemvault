import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { VStack } from "@astryxdesign/core/Stack";
import { BackLink } from "@/components/back-link";
import { PageHeader } from "@/components/page-header";
import { PieceView, type PieceSale } from "@/components/piece-view";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { DeleteButton } from "@/components/delete-button";
import { ReturnPiece } from "@/components/return-piece";
import { TradeHoldPanel, type Hold } from "@/components/order-hold-panel";
import { fmtDate, num } from "@/lib/ledger";
import { TradeForm } from "../trade-form";
import type { TradeValues } from "@/lib/validation";

export const metadata: Metadata = { title: "Trading item" };
const s = (v: unknown) => (v === null || v === undefined ? "" : String(v));

/** One trading item: opens to read; ?edit=1 opens the form. */
export default async function TradePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ edit?: string }> }) {
  const session = await requirePermission("trades.edit");
  const [{ id }, { edit: editing }] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const owner = can(session.role, "costs.view");
  const supabase = await createClient();
  const [{ data: t }, { data: buyers }, costRes, holdRes] = await Promise.all([
    supabase.from("trade_overview").select("*").eq("id", id).maybeSingle(),
    supabase.from("buyers").select("name").order("name").limit(500),
    owner ? supabase.from("trade_costs").select("*").eq("trade_id", id).maybeSingle() : Promise.resolve({ data: null }),
    // Empty when the item is not out, or when the database update for holds has not been run yet.
    supabase.from("trade_holds").select("held_by,held_since,note,memo_no").eq("trade_id", id).maybeSingle(),
  ]);
  if (!t) notFound();
  const names = (buyers ?? []).map((b) => b.name);
  const path = `/dashboard/trading/${id}`;
  const title = `Trading item ${t.sr_no}`;
  const c = costRes.data;

  if (editing) {
    const initial: TradeValues = {
      id: t.id, trade_date: s(t.trade_date), item: t.item, notes: s(t.notes), sold_to: s(t.sold_to), memo_no: s(t.memo_no),
      sale_price: s(t.sale_price), date_sold: s(t.date_sold),
      cost: owner ? { vendor: s(c?.vendor), purchase_price: s(c?.purchase_price) } : undefined,
    };
    return (
      <VStack gap={5} className="max-w-3xl">
        <BackLink href={path} label={title} />
        <PageHeader title={`Edit trading item ${t.sr_no}`} />
        <TradeForm initial={initial} isOwner={owner} buyers={names} />
      </VStack>
    );
  }

  const hold = (holdRes.data as Hold | null) ?? null;
  return (
    <PieceView
      path={path} back={{ href: "/dashboard/trading", label: "All trading items" }} title={title} name={t.item}
      sale={t as PieceSale} hold={hold} cost={owner ? (num(c?.purchase_price) > 0 ? num(c?.purchase_price) : null) : undefined}
      since={t.trade_date} edit="all" showInvoice
      sections={[{ title: "Item", facts: [["Bought from", c?.vendor], ["Date bought", t.trade_date ? fmtDate(t.trade_date) : null], ["Notes", t.notes]] }]}
    >
      {t.sale_price === null && can(session.role, "orders.hold") && <TradeHoldPanel tradeId={id} hold={hold} buyers={names} />}
      {t.sale_price !== null && can(session.role, "returns.record") && (
        <ReturnPiece kind="trade" id={id} label={t.item} buyer={t.sold_to} salePrice={Number(t.sale_price)}
          memoPaid={Number(t.memo_paid)} memoBill={Number(t.memo_paid) + Number(t.memo_balance)} />
      )}
      {can(session.role, "records.delete") && t.sale_price === null && <DeleteButton kind="trade" id={id} redirectTo="/dashboard/trading" label="Delete this item" />}
    </PieceView>
  );
}
