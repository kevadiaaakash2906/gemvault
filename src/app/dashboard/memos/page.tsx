import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { parsePage, pickSort } from "@/lib/ledger";
import { MEMO_SORTS, MEMO_TABS } from "@/lib/memo-filters";
import { MemoList, type MemoRow } from "@/components/memo-list";

export const metadata: Metadata = { title: "Memos" };
type SP = { q?: string; tab?: string; sort?: string; group?: string; page?: string };

/** Reads every memo, 1000 at a time (the database returns at most 1000 per request). */
async function fetchAll(supabase: Awaited<ReturnType<typeof createClient>>): Promise<{ rows: MemoRow[]; failed: boolean }> {
  const rows: MemoRow[] = [];
  for (let from = 0; from < 20000; from += 1000) {
    const { data, error } = await supabase.from("memo_list").select("*").order("created_at", { ascending: false }).order("id").range(from, from + 999);
    if (error) return { rows, failed: true };
    rows.push(...((data ?? []) as unknown as MemoRow[]));
    if ((data ?? []).length < 1000) break;
  }
  return { rows, failed: false };
}

export default async function MemosPage({ searchParams }: { searchParams: Promise<SP> }) {
  const session = await requirePermission("memos.view");
  if (session.role === "pv_staff") redirect("/dashboard");   // P-Vinere staff never see the money side
  const sp = await searchParams;
  const supabase = await createClient();
  const { rows, failed } = await fetchAll(supabase);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-3xl text-forest">Memos</h1>
        <p className="text-ink-soft">Each memo is one buyer&apos;s bill. A memo with pieces out is billed only for the pieces the buyer has kept.</p>
      </div>
      {failed && <p role="alert" className="rounded-md border border-danger/40 bg-red-50 p-3 text-danger">Could not load all memos. If you have not run the database update 20261209000022_memo_list.sql yet, run it first, then refresh.</p>}
      <MemoList rows={rows} canPay={can(session.role, "payments.record")}
        initial={{
          q: (sp.q ?? "").slice(0, 80), tab: pickSort(sp.tab, MEMO_TABS, "all"), sort: pickSort(sp.sort, MEMO_SORTS, "newest"),
          group: sp.group === "1", page: parsePage(sp.page),
        }} />
    </div>
  );
}
