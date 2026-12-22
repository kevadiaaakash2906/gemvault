import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { VStack } from "@astryxdesign/core/Stack";
import { BackLink } from "@/components/back-link";
import { PageHeader } from "@/components/page-header";
import { PieceView, type PieceSale } from "@/components/piece-view";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { getRates } from "@/lib/rates";
import { DeleteButton } from "@/components/delete-button";
import { ReturnPiece } from "@/components/return-piece";
import { OrderForm } from "../order-form";
import { OrderSaleForm } from "@/components/order-sale-form";
import { OrderHoldPanel, type Hold } from "@/components/order-hold-panel";
import { fmtDate, inr, num } from "@/lib/ledger";
import { getMemoPreview } from "@/lib/memo-preview";
import { stylePhotoUrl } from "@/lib/style-photo";
import type { OrderValues } from "@/lib/validation";

export const metadata: Metadata = { title: "Order" };
const s = (v: unknown) => (v === null || v === undefined ? "" : String(v));

/** One order or P-Vinere piece: opens to read; ?edit=1 opens the form (sellers get only the sale). */
export default async function OrderPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ edit?: string }> }) {
  const session = await requirePermission("orders.view");
  const [{ id }, { edit: editing }] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const owner = can(session.role, "costs.view");
  const [{ data: co }, { data: o }, { data: buyers }, costRes, holdRes] = await Promise.all([
    supabase.from("orders").select("company").eq("id", id).maybeSingle(),
    supabase.from("order_overview").select("*").eq("id", id).maybeSingle(),
    supabase.from("buyers").select("name").order("name").limit(500),
    owner ? supabase.from("order_costs").select("*").eq("order_id", id).maybeSingle() : Promise.resolve({ data: null }),
    // Empty when the piece is not out, or when the database update for holds has not been run yet.
    supabase.from("order_holds").select("held_by,held_since,note,memo_no").eq("order_id", id).maybeSingle(),
  ]);
  if (co?.company === "adornet") redirect(`/dashboard/adornet/${id}`);
  if (!o) notFound();
  const pv = co?.company === "pvinere";
  const listPath = pv ? "/dashboard/pvinere" : "/dashboard/orders";
  const path = `${listPath}/${id}`;
  const title = `${pv ? "P-Vinere" : "Order"} ${o.sr_no}`;
  const names = (buyers ?? []).map((b) => b.name);
  const c = costRes.data;
  // P-Vinere staff can edit P-Vinere pieces only (the database hides every other piece from them). Sellers fill in the sale.
  const edit = can(session.role, "orders.edit") || (pv && can(session.role, "pvinere.edit")) ? "all" : can(session.role, "orders.sale") ? "sale" : null;

  if (editing && edit === "sale") {
    const memo = o.memo_no ? await getMemoPreview(supabase, s(o.memo_no), id) : null;
    return (
      <VStack gap={5} className="max-w-4xl">
        <BackLink href={path} label={title} />
        <PageHeader title={`${title}: ${o.sale_price !== null ? "edit" : "record"} sale`} description={o.style_no} />
        <OrderSaleForm id={id} backTo={path} alreadySold={o.sale_price !== null} initialMemo={memo && memo.found ? memo : null} buyers={names}
          initial={{ sold_to: s(o.sold_to), memo_no: s(o.memo_no), sale_price: s(o.sale_price), date_sold: s(o.date_sold) }} />
      </VStack>
    );
  }

  if (editing && edit === "all") {
    const rates = owner ? await getRates() : null;
    const pg = Number(o.net_wt) * Number(o.multiplier);
    const impliedRate = c && pg > 0 ? String(Math.round(Number(c.gold_amount) / pg)) : String(rates?.goldRate ?? "");
    const flat = !!c && Number(c.labor_amount) === Number(c.l_charges) && Math.round(Number(o.net_wt) * Number(c.l_charges)) !== Number(c.l_charges);
    const initial: OrderValues = {
      id: o.id, sr_no: s(o.sr_no), customer: s(o.customer), style_no: o.style_no, jewelry_type: s(o.jewelry_type), diamond_shape: s(o.diamond_shape),
      order_date: s(o.order_date), gross_wt: s(o.gross_wt), dia_qty: s(o.dia_qty), in_ct: s(o.in_ct), colour_stone: s(o.colour_stone),
      net_wt: s(o.net_wt), multiplier: s(o.multiplier), sold_to: s(o.sold_to), memo_no: s(o.memo_no), sale_price: s(o.sale_price), date_sold: s(o.date_sold),
      cost: owner ? { gold_rate: impliedRate, diam_amount: s(c?.diam_amount), l_charges: s(c?.l_charges ?? rates?.defaultLabor), flat_labor: flat } : undefined,
    };
    return (
      <VStack gap={5} className="max-w-4xl">
        <BackLink href={path} label={title} />
        <PageHeader title={`Edit ${title}`} />
        <OrderForm initial={initial} isOwner={owner} usdRate={rates?.usdRate ?? null} company={pv ? "pvinere" : undefined} buyers={names} />
      </VStack>
    );
  }

  const hold = (holdRes.data as Hold | null) ?? null;
  const g = (v: unknown) => (v === null || v === undefined ? null : `${v} g`);
  return (
    <PieceView
      path={path} back={{ href: listPath, label: pv ? "All P-Vinere orders" : "All orders" }} title={title} name={o.style_no}
      photo={await stylePhotoUrl(supabase, o.style_thumb_path)} sale={o as PieceSale} hold={hold}
      cost={owner ? (num(c?.usd_cost) > 0 ? num(c?.usd_cost) : null) : undefined} since={o.order_date} edit={edit}
      showInvoice={session.role !== "pv_staff"}
      sections={[
        { title: "Piece", facts: [
          ["Type", o.jewelry_type], ["Diamond shape", o.diamond_shape], ["Customer", o.customer], ["Order date", o.order_date ? fmtDate(o.order_date) : null],
        ] },
        { title: "Weights", facts: [
          ["Gross weight", g(o.gross_wt)], ["Net weight", g(o.net_wt)], ["Pure gold", g(o.pg_wt)], ["Multiplier", o.multiplier],
          ["Diamonds", o.dia_qty], ["Diamond carats", o.in_ct === null ? null : `${o.in_ct} ct`], ["Colour stone", o.colour_stone],
        ] },
        { title: "Cost", facts: c ? [
          ["Gold", inr.format(num(c.gold_amount))], ["Diamonds", inr.format(num(c.diam_amount))], ["Labour", inr.format(num(c.labor_amount))], ["Sub total", inr.format(num(c.sub_total))],
        ] : [] },
      ]}
    >
      {o.sale_price === null && can(session.role, "orders.hold") && <OrderHoldPanel orderId={id} hold={hold} buyers={names} />}
      {o.sale_price !== null && can(session.role, "returns.record") && (
        <ReturnPiece kind="order" id={id} label={o.style_no} buyer={o.sold_to} salePrice={Number(o.sale_price)}
          memoPaid={Number(o.memo_paid)} memoBill={Number(o.memo_paid) + Number(o.memo_balance)} />
      )}
      {can(session.role, "records.delete") && o.sale_price === null && <DeleteButton kind="order" id={id} redirectTo={listPath} label="Delete this order" />}
    </PieceView>
  );
}
