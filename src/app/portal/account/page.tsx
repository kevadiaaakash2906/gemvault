import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PrintButton } from "@/components/print-button";
import { PortalHeading, PortalShell } from "../portal-shell";
import { AccountView, type Account } from "./account-view";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My account" };

/** A buyer's own statement: their memos and invoices, payments made, balance owed and pieces they have out on memo. */
export default async function MyAccountPage() {
  const session = await requireSession();
  if (session.role) redirect("/dashboard");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("my_account");
  if (!error && data === null) redirect("/portal");
  const acc = (data ?? null) as Account | null;

  return (
    <PortalShell active="/portal/account">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PortalHeading eyebrow={acc?.linked ? acc.buyer : "Your statement"} title="My" accent="account" />
        {acc?.linked && <div className="print:hidden"><PrintButton label="Print / PDF" /></div>}
      </div>

      <AccountView acc={acc} failed={!!error} />
    </PortalShell>
  );
}
