import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Printer } from "lucide-react";
import { requireSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PortalShell, PortalTitle, buyerName } from "../portal-shell";
import { AccountView, PrintLink, type Account } from "./account-view";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Account" };

/** A buyer's own statement: balance, pieces out on memo, invoices and payments. */
export default async function AccountPage() {
  const session = await requireSession();
  if (session.role) redirect("/dashboard");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("my_account");
  if (!error && data === null) redirect("/portal");
  const acc = (data ?? null) as Account | null;

  return (
    <PortalShell active="/portal/account" name={buyerName(session.fullName, session.email)}>
      <PortalTitle title="Account" sub={acc?.linked ? acc.buyer : undefined}>
        {acc?.linked && <PrintLink><Printer className="size-4" aria-hidden /> Statement</PrintLink>}
      </PortalTitle>
      <AccountView acc={acc} failed={!!error} />
    </PortalShell>
  );
}
