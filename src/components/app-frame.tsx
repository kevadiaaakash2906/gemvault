"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AppShell } from "@astryxdesign/core/AppShell";
import { Avatar } from "@astryxdesign/core/Avatar";
import { LinkProvider } from "@astryxdesign/core/Link";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { SideNav, SideNavCollapseButton, SideNavHeading, SideNavItem, SideNavSection } from "@astryxdesign/core/SideNav";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { Theme } from "@astryxdesign/core/theme";
import { ArrowLeftRight, Banknote, Building2, Contact, EyeOff, Gem, HandCoins, Handshake, Images, Inbox, LayoutDashboard, LogOut, Package, ReceiptText, Percent, RotateCcw, Settings, Store, TrendingUp, UserCheck, Users, Wallet } from "lucide-react";
import { logout } from "@/app/actions/auth";
import { themes, defaultThemeSlug } from "@/astryx-themes";
import { saveMenuState, type MenuState } from "@/lib/menu-state";
import { GemMark } from "@/components/gem-mark";

export type NavItem = {
  href: string;
  label: string;
  /** Sits under this page in the menu when its page is not named in MENU. */
  under?: string;
  icon: "overview" | "team" | "orders" | "styles" | "trading" | "pvinere" | "memos" | "expenses" | "settings" | "receivables" | "profit" | "returns" | "buyers" | "out" | "money" | "inventory" | "requests" | "private" | "supplier" | "access" | "rates";
  badge?: number;
};

const ICONS = { overview: LayoutDashboard, team: Users, orders: Gem, styles: Images, trading: ArrowLeftRight, pvinere: Building2, memos: ReceiptText, expenses: Wallet, settings: Settings, receivables: HandCoins, profit: TrendingUp, returns: RotateCcw, buyers: Contact, out: Package, money: Banknote, inventory: Store, requests: Inbox, private: EyeOff, supplier: Handshake, access: UserCheck, rates: Percent };

type Entry = { href?: string; label?: string; icon?: NavItem["icon"]; under?: string[] };

/** The menu, by the job being done. `under` pages open from their parent's arrow; an entry with no `href` is only a
 * heading that opens. A signed-in buyer's browser can load this file, so a supplier's page is not named here: its item
 * says which page it sits `under`. A page the person may not open is missing from `items`, and nothing is drawn for it. */
const MENU: { label: string; hidden?: boolean; entries: Entry[] }[] = [
  { label: "Today", hidden: true, entries: [{ href: "/dashboard" }] },
  { label: "Selling", entries: [{ href: "/dashboard/orders", under: ["/dashboard/trading", "/dashboard/pvinere"] }, { href: "/dashboard/memos" }, { href: "/dashboard/returns" }, { href: "/dashboard/buyers", under: ["/dashboard/requests", "/dashboard/buyer-access"] }] },
  { label: "Stock", entries: [{ href: "/dashboard/inventory", under: ["/dashboard/private"] }, { href: "/dashboard/styles" }, { href: "/dashboard/out" }] },
  { label: "Accounts", entries: [{ href: "/dashboard/receivables" }, { href: "/dashboard/money" }, { href: "/dashboard/expenses" }, { href: "/dashboard/pv-expenses" }, { href: "/dashboard/profit" }] },
  { label: "Settings", hidden: true, entries: [{ label: "Settings", icon: "settings", under: ["/dashboard/settings", "/dashboard/team"] }] },
];

const newCount = (n?: number) => (n ? <Badge variant="neutral" label={<>{n}<span className="sr-only"> new</span></>} /> : undefined);

type Row = Omit<NavItem, "href" | "under"> & { key: string; href?: string; children: NavItem[] };

/**
 * The frame around every staff page: the near-black side menu (the website's colours, drawn by the Vinere theme
 * in its dark mode) and the content area. Below the tablet breakpoint the menu moves into a drawer opened from a top bar.
 */
export function AppFrame({ items, menu, name, roleLabel, children }: { items: NavItem[]; menu: MenuState; name: string; roleLabel: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const [isCollapsed, setCollapsed] = useState(menu.rail);
  // Below lg the menu lives in a drawer that always shows labels, so the footer shows the full name there too.
  const [isWide, setWide] = useState(true);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setWide(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  const isCompact = isCollapsed && isWide;
  const isCurrent = (href: string) => (href === "/dashboard" ? pathname === href : pathname === href || pathname.startsWith(href + "/"));

  const byHref = new Map(items.map((i) => [i.href, i] as const));
  const sections = MENU.map((s) => ({
    ...s,
    rows: s.entries.flatMap((e): Row[] => {
      const self = e.href ? byHref.get(e.href) : undefined;
      const children = (e.under ?? []).map((h) => byHref.get(h)).filter((i): i is NavItem => !!i).concat(items.filter((i) => i.under && i.under === e.href));
      if (self) return [{ ...self, key: self.href, children }];
      // No parent to open them from (or only one page inside a heading): the pages stand in the menu themselves.
      if (!e.label || children.length < 2) return children.map((c) => ({ ...c, key: c.href, children: [] }));
      return [{ key: e.label, label: e.label, icon: e.icon!, children }];
    }),
  })).filter((s) => s.rows.length > 0);

  // A row with pages under it opens by itself while one of them is on screen, until the person closes it.
  const [choice, setChoice] = useState<Record<string, boolean>>(() => Object.fromEntries(menu.open.map((k) => [k, true])));
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setChoice((c) => Object.fromEntries(Object.entries(c).filter(([, isOpen]) => isOpen)));
  }
  const save = (rail: boolean, open: Record<string, boolean>) => saveMenuState({ rail, open: Object.keys(open).filter((k) => open[k]) });
  const collapsible = {
    isCollapsed,
    onCollapsedChange: (v: boolean) => { setCollapsed(v); save(v, choice); },
    hasButton: false,
  };

  const sideNav = (
      <SideNav
        aria-label="Main"
        collapsible={collapsible}
        header={
          <SideNavHeading
            as={Link}
            icon={<GemMark className="size-7 text-rose-soft" />}
            heading="Vinere"
            subheading="Jewellery"
            headingHref="/dashboard"
            headerEndContent={isWide ? <SideNavCollapseButton /> : undefined}
          />
        }
        footer={
          isCompact ? (
            <VStack gap={1} hAlign="center" paddingBlock={1}>
              {/* The heading has no room for this button once the menu is icons only. */}
              <SideNavCollapseButton />
              <Avatar name={name} size="sm" tooltip={`${name} · ${roleLabel}`} />
              <form action={logout}>
                <Button type="submit" variant="ghost" label="Sign out" isIconOnly icon={<LogOut className="size-4" aria-hidden />} tooltip="Sign out" />
              </form>
            </VStack>
          ) : (
            <HStack gap={2} vAlign="center" paddingInline={2} paddingBlock={1}>
              <Avatar name={name} size="sm" tooltip={false} />
              <VStack gap={0} className="min-w-0 flex-1">
                <Text type="label" maxLines={1}>{name}</Text>
                <Text type="supporting" color="secondary" maxLines={1}>{roleLabel}</Text>
              </VStack>
              <form action={logout}>
                <Button type="submit" variant="ghost" label="Sign out" isIconOnly icon={<LogOut className="size-4" aria-hidden />} tooltip="Sign out" />
              </form>
            </HStack>
          )
        }
      >
        {sections.map((s) => (
          <SideNavSection key={s.label} title={s.label} isHeaderHidden={s.hidden}>
            {s.rows.map((row) => {
              const inside = row.children.some((c) => isCurrent(c.href));
              const isOpen = choice[row.key] ?? inside;
              // A closed row carries its pages' count, so new buyer requests still show.
              const count = row.badge || (isOpen && !isCompact ? 0 : row.children.reduce((n, c) => n + (c.badge ?? 0), 0));
              // Shrunk, a row with pages under it is only a button that opens them, so its own page goes first in that list.
              const pages: NavItem[] = isCompact && row.href && row.children.length > 0 ? [{ href: row.href, label: row.label, icon: row.icon }, ...row.children] : row.children;
              return (
                <SideNavItem
                  key={row.key}
                  {...(row.href ? { as: Link, href: row.href } : {})}
                  label={row.label}
                  icon={ICONS[row.icon]}
                  isSelected={(!!row.href && isCurrent(row.href)) || (isCompact && inside)}
                  size={isWide ? "md" : "lg"}
                  endContent={newCount(count)}
                  collapsible={row.children.length > 0 ? { isCollapsed: !isOpen, onCollapsedChange: (v) => { const next = { ...choice, [row.key]: !v }; setChoice(next); save(isCollapsed, next); } } : undefined}
                >
                  {pages.length > 0 ? pages.map((c) => (
                    <SideNavItem key={c.href} as={Link} href={c.href} label={c.label} icon={ICONS[c.icon]} isSelected={isCurrent(c.href)} size={isWide ? "md" : "lg"} endContent={newCount(c.badge)} />
                  )) : undefined}
                </SideNavItem>
              );
            })}
          </SideNavSection>
        ))}
      </SideNav>
  );

  // The shell (side menu, phone top bar and menu drawer) is drawn in the theme's dark mode, the website's
  // near-black; the page itself sits in a light Theme inside it.
  const theme = themes[defaultThemeSlug];
  return (
    // Every Astryx link and link-button inside the app uses Next.js's Link, for in-app navigation without reloads.
    <LinkProvider component={Link}>
      <Theme theme={theme} mode="dark">
        <AppShell sideNav={sideNav} variant="elevated" mobileNav={{ breakpoint: "lg" }}>
          <Theme theme={theme} mode="light">{children}</Theme>
        </AppShell>
      </Theme>
    </LinkProvider>
  );
}
