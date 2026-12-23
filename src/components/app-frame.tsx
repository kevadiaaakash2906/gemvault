"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AppShell } from "@astryxdesign/core/AppShell";
import { Avatar } from "@astryxdesign/core/Avatar";
import { LinkProvider } from "@astryxdesign/core/Link";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { SideNav, SideNavHeading, SideNavItem, SideNavSection } from "@astryxdesign/core/SideNav";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { Theme } from "@astryxdesign/core/theme";
import { ArrowLeftRight, Banknote, Building2, Contact, EyeOff, Gem, HandCoins, Images, Inbox, LayoutDashboard, LogOut, Package, ReceiptText, RotateCcw, Settings, Store, TrendingUp, Users, Wallet } from "lucide-react";
import { logout } from "@/app/actions/auth";
import { themes, defaultThemeSlug } from "@/astryx-themes";
import { GemMark } from "@/components/gem-mark";

export type NavItem = {
  href: string;
  label: string;
  /** Joins this menu group when its page is not in GROUPS. */
  group?: string;
  icon: "overview" | "team" | "orders" | "styles" | "trading" | "pvinere" | "memos" | "expenses" | "settings" | "receivables" | "profit" | "returns" | "buyers" | "out" | "money" | "inventory" | "requests" | "private";
  badge?: number;
};

const ICONS = { overview: LayoutDashboard, team: Users, orders: Gem, styles: Images, trading: ArrowLeftRight, pvinere: Building2, memos: ReceiptText, expenses: Wallet, settings: Settings, receivables: HandCoins, profit: TrendingUp, returns: RotateCcw, buyers: Contact, out: Package, money: Banknote, inventory: Store, requests: Inbox, private: EyeOff };

/** The menu is shown in these groups. A signed-in buyer's browser can load this file, so a supplier's page is not named
 * here: its item says which `group` it joins, at the end. A page the person may not open is missing from `items`, and an empty group is not drawn. */
const GROUPS: { label: string; hrefs: string[] }[] = [
  { label: "Sales", hrefs: ["/dashboard/requests", "/dashboard/inventory", "/dashboard/private", "/dashboard/orders", "/dashboard/trading", "/dashboard/pvinere"] },
  { label: "Ledger", hrefs: ["/dashboard/memos", "/dashboard/buyers", "/dashboard/receivables", "/dashboard/money", "/dashboard/returns", "/dashboard/styles", "/dashboard/out"] },
  { label: "Reports", hrefs: ["/dashboard/expenses", "/dashboard/profit"] },
  { label: "Admin", hrefs: ["/dashboard/settings", "/dashboard/team", "/dashboard/buyer-access"] },
];

/**
 * The frame around every staff page: the near-black side menu (the website's colours, drawn by the Vinere theme
 * in its dark mode) and the content area. Below the tablet breakpoint the menu moves into a drawer opened from a top bar.
 */
export function AppFrame({ items, name, roleLabel, children }: { items: NavItem[]; name: string; roleLabel: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const [isCollapsed, setCollapsed] = useState(false);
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
  const byHref = new Map(items.map((i) => [i.href, i] as const));
  const grouped = new Set(GROUPS.flatMap((g) => g.hrefs));
  const sections = [
    { label: "Home", hidden: true, items: items.filter((i) => i.href === "/dashboard") },
    ...GROUPS.map((g) => ({ label: g.label, hidden: false, items: g.hrefs.map((h) => byHref.get(h)).filter((i): i is NavItem => !!i).concat(items.filter((i) => i.group === g.label)) })),
    { label: "More", hidden: false, items: items.filter((i) => i.href !== "/dashboard" && !i.group && !grouped.has(i.href)) },
  ].filter((s) => s.items.length > 0);

  const isCurrent = (href: string) => (href === "/dashboard" ? pathname === href : pathname === href || pathname.startsWith(href + "/"));

  const sideNav = (
      <SideNav
        aria-label="Main"
        collapsible={{ isCollapsed, onCollapsedChange: setCollapsed }}
        header={
          <SideNavHeading
            as={Link}
            icon={<GemMark className="size-7 text-rose-soft" />}
            heading="Vinere"
            subheading="Jewellery"
            headingHref="/dashboard"
          />
        }
        footer={
          isCompact ? (
            <VStack gap={1} hAlign="center" paddingBlock={1}>
              <Avatar name={name} size="sm" tooltip={`${name} · ${roleLabel}`} />
              <form action={logout}>
                <Button type="submit" variant="ghost" size="sm" label="Sign out" isIconOnly icon={<LogOut className="size-4" aria-hidden />} tooltip="Sign out" />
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
                <Button type="submit" variant="ghost" size="sm" label="Sign out" isIconOnly icon={<LogOut className="size-4" aria-hidden />} tooltip="Sign out" />
              </form>
            </HStack>
          )
        }
      >
        {sections.map((s) => (
          <SideNavSection key={s.label} title={s.label} isHeaderHidden={s.hidden}>
            {s.items.map(({ href, label, icon, badge }) => (
              <SideNavItem
                key={href}
                as={Link}
                href={href}
                label={label}
                icon={ICONS[icon]}
                isSelected={isCurrent(href)}
                size="sm"
                endContent={badge ? <Badge variant="neutral" label={<>{badge}<span className="sr-only"> new</span></>} /> : undefined}
              />
            ))}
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
