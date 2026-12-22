import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { LUX } from "@/lib/lux-theme";
import { PortalHeader, type Page } from "./portal-header";


/** The name to greet a buyer by: their company as they gave it at sign-up, else the start of their email. */
export function buyerName(fullName: string | null, email: string): string {
  const n = (fullName ?? "").replace(/^Buyer:\s*/i, "").trim();
  return n || email.split("@")[0];
}

/**
 * The frame around every buyer page: the bar (see PortalHeader) and the page. While the buyer waits for approval
 * the menu has only Sign out.
 */
export function PortalShell({ active, tabs = true, name, children }: { active?: Page; tabs?: boolean; name?: string; children: React.ReactNode }) {
  return (
    <div className={`${LUX} min-h-dvh bg-white text-noir`}>
      <PortalHeader active={active} tabs={tabs} name={name} />
      <main className="mx-auto max-w-7xl space-y-6 px-5 py-10 pb-28 sm:px-6 sm:py-14">{children}</main>
    </div>
  );
}

/** The top of a secondary buyer page: a quiet way back to the catalogue, then the title. */
export function PortalTitle({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <Link href="/portal" className="inline-flex min-h-9 items-center gap-1.5 text-sm text-ink-soft hover:text-forest print:hidden"><ArrowLeft className="size-4" aria-hidden /> Catalogue</Link>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-5xl font-light leading-tight text-forest sm:text-6xl">{title}</h1>
          {sub && <p className="mt-0.5 text-sm text-ink-soft">{sub}</p>}
        </div>
        {children}
      </div>
    </div>
  );
}

export { RowChevron } from "./row-chevron";
