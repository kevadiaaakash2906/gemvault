import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { DeleteButton } from "@/components/delete-button";
import { ReturnPiece } from "@/components/return-piece";
import { InvoiceLink } from "@/components/invoice-link";
import { OrderHoldPanel, type Hold } from "@/components/order-hold-panel";
import { OrderSaleForm } from "@/components/order-sale-form";
import { getMemoPreview } from "@/lib/memo-preview";
import { usd } from "@/lib/ledger";
import type { AdornetValues } from "@/lib/adornet";
import { AdornetForm } from "../adornet-form";

export const metadata: Metadata = { title: "ADORNET piece" };
const s = (v: unknown) => (v === null || v === undefined ? "" : String(v));

export default async function EditAdornetPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requirePermission("orders.view");
  if (session.role === "pv_staff") redirect("/dashboard");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const [{ data: co }, { data: o }, { data: buyers }, { data: types }, { data: cost }] = await Promise.all([
    supabase.from("orders").select("company").eq("id", id).maybeSingle(),
    supabase.from("order_overview").select("*").eq("id", id).maybeSingle(),
    supabase.from("buyers").select("name").order("name").limit(500),
    supabase.from("orders").select("jewelry_type").not("jewelry_type", "is", null).limit(2000),
    supabase.from("order_costs").select("usd_cost").eq("order_id", id).maybeSingle(),
  ]);
  if (co?.company !== "adornet" || !o) notFound();
  const names = (buyers ?? []).map((b) => b.name);
  const purchase = Number(cost?.usd_cost) > 0 ? s(cost?.usd_cost) : "";

  // A seller sees the piece to read, and fills in the sale.
  if (!can(session.role, "orders.edit")) {
    if (!can(session.role, "orders.sale")) notFound();
    const initialMemo = o.memo_no ? await getMemoPreview(supabase, s(o.memo_no), id) : null;
    const facts: [string, string][] = [
      ["Style", s(o.style_no)], ["Type", s(o.jewelry_type)], ["Diamond shape", s(o.diamond_shape)], ["Carat weight", s(o.in_ct)],
      ...(purchase ? [["Purchase price", usd.format(Number(purchase))] as [string, string]] : []),
    ];
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-3xl text-forest">ADORNET {o.sr_no}</h1>
          {o.memo_id && <InvoiceLink memoId={String(o.memo_id)} />}
        </div>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-md border border-gold-soft bg-white p-4 text-sm sm:grid-cols-4">
          {facts.map(([k, v]) => <div key={k} className="min-w-0"><dt className="text-ink-soft">{k}</dt><dd className="break-words font-medium">{v || "—"}</dd></div>)}
        </dl>
        <OrderSaleForm id={id} alreadySold={o.sale_price !== null} initialMemo={initialMemo && initialMemo.found ? initialMemo : null} buyers={names}
          initial={{ sold_to: s(o.sold_to), memo_no: s(o.memo_no), sale_price: s(o.sale_price), date_sold: s(o.date_sold) }} />
      </div>
    );
  }

  const holdRes = o.sale_price === null && can(session.role, "orders.hold")
    ? await supabase.from("order_holds").select("held_by,held_since,note,memo_no").eq("order_id", id).maybeSingle()
    : null;
  const initial: AdornetValues = {
    id: o.id, sr_no: s(o.sr_no), style_no: o.style_no, jewelry_type: s(o.jewelry_type), diamond_shape: s(o.diamond_shape), in_ct: s(o.in_ct),
    purchase_price: purchase, sold_to: s(o.sold_to), memo_no: s(o.memo_no), sale_price: s(o.sale_price), date_sold: s(o.date_sold),
  };
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl text-forest">ADORNET {o.sr_no}</h1>
        {o.memo_id && <InvoiceLink memoId={String(o.memo_id)} />}
      </div>
      <AdornetForm initial={initial} buyers={names} types={[...new Set((types ?? []).map((t) => t.jewelry_type as string))].sort()} />
      {o.sale_price === null && can(session.role, "orders.hold") && (
        <OrderHoldPanel orderId={id} hold={(holdRes?.data as Hold | null) ?? null} buyers={names} />
      )}
      {o.sale_price !== null && can(session.role, "returns.record") && (
        <ReturnPiece kind="order" id={id} label={o.style_no} buyer={o.sold_to} salePrice={Number(o.sale_price)}
          memoPaid={Number(o.memo_paid)} memoBill={Number(o.memo_paid) + Number(o.memo_balance)} />
      )}
      {can(session.role, "records.delete") && o.sale_price === null && (
        <DeleteButton kind="order" id={id} redirectTo="/dashboard/adornet" label="Delete this piece" />
      )}
    </div>
  );
}
