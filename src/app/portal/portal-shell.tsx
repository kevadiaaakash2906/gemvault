import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";
import { logout } from "@/app/actions/auth";
import { LUX } from "@/lib/lux-theme";

const TABS = [
  { href: "/portal", label: "Catalogue" },
  { href: "/portal/requests", label: "My requests" },
  { href: "/portal/account", label: "My account" },
] as const;

/** The frame around every buyer page: logo, tabs and sign out. Tabs are hidden while the buyer waits for approval. */
export function PortalShell({ active, tabs = true, children }: { active?: (typeof TABS)[number]["href"]; tabs?: boolean; children: React.ReactNode }) {
  return (
    <div className={`${LUX} min-h-dvh bg-pearl`}>
      <header className="lux-bar print:hidden">
        <div className="flex items-center justify-between px-5 py-4">
          <Image src="/vinere-logo-white.png" alt="Vinere Jewellery" width={212} height={92} priority className="h-12 w-auto sm:h-14" />
          <form action={logout}><button type="submit" className="min-h-11 rounded-full px-4 text-[0.72rem] font-medium uppercase tracking-[0.2em] text-rose-soft hover:bg-white/10 hover:text-white">Sign out</button></form>
        </div>
        {tabs && (
          <nav aria-label="Buyer pages" className="flex gap-1 overflow-x-auto px-3 sm:px-5">
            {TABS.map((t) => (
              <Link key={t.href} href={t.href} aria-current={active === t.href ? "page" : undefined}
                className={clsx("nav-link relative min-h-11 shrink-0 px-3 py-3 text-[0.72rem] font-medium uppercase tracking-[0.2em] transition-colors",
                  active === t.href ? "text-white" : "text-rose-soft/80 hover:text-white")}>
                {t.label}
              </Link>
            ))}
          </nav>
        )}
      </header>
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 pb-28 sm:px-6">{children}</main>
    </div>
  );
}

export function PortalHeading({ eyebrow, title, accent, children }: { eyebrow: string; title: string; accent?: string; children?: React.ReactNode }) {
  return (
    <div className="text-center sm:text-left">
      <p className="text-[0.7rem] font-medium uppercase tracking-[0.32em] text-rose-deep">{eyebrow}</p>
      <h1 className="mt-2 font-display text-4xl font-light text-forest sm:text-5xl">{title}{accent && <> <em className="rose-text-dark">{accent}</em></>}</h1>
      {children && <div className="mt-2 font-light text-ink-soft">{children}</div>}
    </div>
  );
}
