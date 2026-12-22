import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { VStack } from "@astryxdesign/core/Stack";
import { BackLink } from "@/components/back-link";
import { PageHeader } from "@/components/page-header";
import { PieceView, type PieceSale } from "@/components/piece-view";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { DeleteButton } from "@/components/delete-button";
import { ReturnPiece } from "@/components/return-piece";
import { OrderHoldPanel, type Hold } from "@/components/order-hold-panel";
import { OrderSaleForm } from "@/components/order-sale-form";
import { getMemoPreview } from "@/lib/memo-preview";
import { fmtDate, num } from "@/lib/ledger";
import { stylePhotoUrl } from "@/lib/style-photo";
import type { AdornetValues } from "@/lib/adornet";
import { AdornetForm } from "../adornet-form";

export const metadata: Metadata = { title: "ADORNET piece" };
const s = (v: unknown) => (v === null || v === undefined ? "" : String(v));

/** One ADORNET piece: opens to read; ?edit=1 opens the form (sellers get only the sale). */
export default async function AdornetPiecePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ edit?: string }> }) {
  const session = await requirePermission("orders.view");
  if (session.role === "pv_staff") redirect("/dashboard");
  const [{ id }, { edit: editing }] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const [{ data: co }, { data: o }, { data: buyers }, { data: cost }, holdRes] = await Promise.all([
    supabase.from("orders").select("company").eq("id", id).maybeSingle(),
    supabase.from("order_overview").select("*").eq("id", id).maybeSingle(),
    supabase.from("buyers").select("name").order("name").limit(500),
    supabase.from("order_costs").select("usd_cost").eq("order_id", id).maybeSingle(),
    // Empty when the piece is not out, or when the database update for holds has not been run yet.
    supabase.from("order_holds").select("held_by,held_since,note,memo_no").eq("order_id", id).maybeSingle(),
  ]);
  if (co?.company !== "adornet" || !o) notFound();
  const names = (buyers ?? []).map((b) => b.name);
  const purchase = num(cost?.usd_cost) > 0 ? num(cost?.usd_cost) : null;
  const path = `/dashboard/adornet/${id}`;
  const title = `ADORNET ${o.sr_no}`;
  const edit = can(session.role, "orders.edit") ? "all" : can(session.role, "orders.sale") ? "sale" : null;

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
    const initial: AdornetValues = {
      id: o.id, sr_no: s(o.sr_no), style_no: o.style_no, jewelry_type: s(o.jewelry_type), diamond_shape: s(o.diamond_shape), in_ct: s(o.in_ct),
      purchase_price: s(purchase), sold_to: s(o.sold_to), memo_no: s(o.memo_no), sale_price: s(o.sale_price), date_sold: s(o.date_sold),
    };
    return (
      <VStack gap={5} className="max-w-4xl">
        <BackLink href={path} label={title} />
        <PageHeader title={`Edit ${title}`} />
        <AdornetForm initial={initial} buyers={names} />
      </VStack>
    );
  }

  const hold = (holdRes.data as Hold | null) ?? null;
  return (
    <PieceView
      path={path} back={{ href: "/dashboard/adornet", label: "All ADORNET pieces" }} title={title} name={o.style_no}
      photo={await stylePhotoUrl(supabase, o.style_thumb_path)} sale={o as PieceSale} hold={hold}
      cost={can(session.role, "costs.view") ? purchase : undefined} since={o.order_date} edit={edit} showInvoice
      sections={[{ title: "Piece", facts: [
        ["Type", o.jewelry_type], ["Diamond shape", o.diamond_shape], ["Carat weight", o.in_ct === null ? null : `${o.in_ct} ct`], ["Date added", o.order_date ? fmtDate(o.order_date) : null],
      ] }]}
    >
      {o.sale_price === null && can(session.role, "orders.hold") && <OrderHoldPanel orderId={id} hold={hold} buyers={names} />}
      {o.sale_price !== null && can(session.role, "returns.record") && (
        <ReturnPiece kind="order" id={id} label={o.style_no} buyer={o.sold_to} salePrice={Number(o.sale_price)}
          memoPaid={Number(o.memo_paid)} memoBill={Number(o.memo_paid) + Number(o.memo_balance)} />
      )}
      {can(session.role, "records.delete") && o.sale_price === null && <DeleteButton kind="order" id={id} redirectTo="/dashboard/adornet" label="Delete this piece" />}
    </PieceView>
  );
}
