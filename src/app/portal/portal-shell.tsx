import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";
import { ArrowLeft, LayoutGrid, LogOut, ReceiptText, Send } from "lucide-react";
import { logout } from "@/app/actions/auth";
import { LUX } from "@/lib/lux-theme";

const PAGES = [
  { href: "/portal", label: "Catalogue", icon: LayoutGrid },
  { href: "/portal/requests", label: "Requests", icon: Send },
  { href: "/portal/account", label: "Account", icon: ReceiptText },
] as const;
type Page = (typeof PAGES)[number]["href"];

/** The name to greet a buyer by: their company as they gave it at sign-up, else the start of their email. */
export function buyerName(fullName: string | null, email: string): string {
  const n = (fullName ?? "").replace(/^Buyer:\s*/i, "").trim();
  return n || email.split("@")[0];
}

/**
 * The frame around every buyer page: a slim bar with the logo and one round menu button (the buyer's initial),
 * which opens Catalogue, Requests, Account and Sign out. While the buyer waits for approval the menu has only Sign out.
 */
export function PortalShell({ active, tabs = true, name, children }: { active?: Page; tabs?: boolean; name?: string; children: React.ReactNode }) {
  const initial = (name?.trim()[0] ?? "V").toUpperCase();
  return (
    <div className={`${LUX} min-h-dvh bg-pearl`}>
      <header className="lux-bar sticky top-0 z-30 print:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-2.5 sm:px-6">
          <Link href="/portal" aria-label="Catalogue"><Image src="/vinere-logo-white.png" alt="Vinere Jewellery" width={212} height={92} priority className="h-10 w-auto" /></Link>
          <details className="group relative">
            <summary aria-label="Menu" className="flex size-11 cursor-pointer list-none items-center justify-center rounded-full bg-white/10 font-display text-lg text-white ring-1 ring-white/20 transition hover:bg-white/20 group-open:bg-white group-open:text-noir [&::-webkit-details-marker]:hidden">
              {initial}
            </summary>
            <div className="pop-in absolute right-0 mt-2 w-64 overflow-hidden rounded-2xl bg-white text-noir shadow-2xl ring-1 ring-black/5">
              {name && (
                <div className="border-b border-gold-soft px-4 py-3">
                  <p className="text-xs text-ink-soft">Signed in as</p>
                  <p className="truncate font-medium">{name}</p>
                </div>
              )}
              {tabs && (
                <nav aria-label="Buyer pages" className="p-1.5">
                  {PAGES.map(({ href, label, icon: Icon }) => (
                    <Link key={href} href={href} aria-current={active === href ? "page" : undefined}
                      className={clsx("flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm transition", active === href ? "bg-parchment font-medium text-forest" : "hover:bg-parchment/60")}>
                      <Icon className="size-4 text-ink-soft" aria-hidden />{label}
                    </Link>
                  ))}
                </nav>
              )}
              <form action={logout} className={clsx("p-1.5", tabs && "border-t border-gold-soft")}>
                <button type="submit" className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm text-ink-soft transition hover:bg-parchment/60 hover:text-noir">
                  <LogOut className="size-4" aria-hidden />Sign out
                </button>
              </form>
            </div>
          </details>
        </div>
      </header>
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 pb-28 sm:px-6 sm:py-8">{children}</main>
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
          <h1 className="font-display text-3xl font-light text-forest sm:text-4xl">{title}</h1>
          {sub && <p className="mt-0.5 text-sm text-ink-soft">{sub}</p>}
        </div>
        {children}
      </div>
    </div>
  );
}

export { RowChevron } from "./row-chevron";
