"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";
import { ChevronDown, LayoutGrid, LogOut, ReceiptText, Send } from "lucide-react";
import { logout } from "@/app/actions/auth";

export const PAGES = [
  { href: "/portal", label: "Catalogue", icon: LayoutGrid },
  { href: "/portal/requests", label: "Requests", icon: Send },
  { href: "/portal/account", label: "Account", icon: ReceiptText },
] as const;
export type Page = (typeof PAGES)[number]["href"];

const HINT_KEY = "vinere-menu-hint-seen";
const hintListeners = new Set<() => void>();
const subscribeHint = (cb: () => void) => { hintListeners.add(cb); return () => { hintListeners.delete(cb); }; };
/** "1" once the buyer has seen the tip (and on the server, so the tip never flashes before the page loads). */
const readHint = () => { try { return window.localStorage.getItem(HINT_KEY) ?? ""; } catch { return "1"; } };

/**
 * The buyer bar: logo and a labelled "My account" menu (Catalogue, Requests, Account, Sign out).
 * It slides away while scrolling down and comes back on the first scroll up; it stays while the menu is open.
 * The first time, a line under the bar on the catalogue says what the menu holds, until the buyer dismisses it or opens the menu.
 */
export function PortalHeader({ active, tabs, name }: { active?: Page; tabs: boolean; name?: string }) {
  const initial = (name?.trim()[0] ?? "V").toUpperCase();
  const menu = useRef<HTMLDetailsElement>(null);
  const [hidden, setHidden] = useState(false);
  const hint = useSyncExternalStore(subscribeHint, readHint, () => "1") === "" && active === "/portal";

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (menu.current?.open) { last = y; return; }
      if (y < 80) setHidden(false);
      else if (y > last + 6) setHidden(true);
      else if (y < last - 4) setHidden(false);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const seen = () => {
    try { window.localStorage.setItem(HINT_KEY, "1"); } catch { /* storage blocked: the tip just shows again next time */ }
    hintListeners.forEach((l) => l());
  };

  return (
    <>
    <header className={clsx("lux-bar sticky top-0 z-30 transition-transform duration-300 print:hidden", hidden && "-translate-y-full")}>
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-2.5 sm:px-6">
        <Link href="/portal" aria-label="Catalogue"><Image src="/vinere-logo-white.png" alt="Vinere Jewellery" width={212} height={92} priority className="h-10 w-auto" /></Link>
        <details ref={menu} className="group relative" onToggle={(e) => { if ((e.target as HTMLDetailsElement).open) seen(); }}>
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-full bg-white/10 py-1 pl-1 pr-3 text-sm font-medium text-white ring-1 ring-white/20 transition hover:bg-white/20 group-open:bg-white group-open:text-noir [&::-webkit-details-marker]:hidden">
            <span className="grid size-9 place-items-center rounded-full bg-white/15 font-display text-base group-open:bg-parchment" aria-hidden>{initial}</span>
            My account
            <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden />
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
    {hint && (
      <div role="status" className="border-b border-gold-soft bg-parchment text-sm text-noir print:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2 sm:px-6">
          <p>Your requests, invoices and payments are under <strong className="font-medium">My account</strong>.</p>
          <button type="button" onClick={seen} className="min-h-11 shrink-0 px-2 font-medium text-gold-deep underline underline-offset-4">Got it</button>
        </div>
      </div>
    )}
    </>
  );
}
