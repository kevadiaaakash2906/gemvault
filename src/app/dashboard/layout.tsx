import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth";
import { can, ROLE_LABEL } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { AppFrame, type NavItem } from "@/components/app-frame";
import { MENU_COOKIE, readMenuState } from "@/lib/menu-state";
import { ToastProvider } from "@/components/toast";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession();

  // An approved buyer has no role. They belong in the catalogue, never in the dashboard.
  if (!session.role) {
    const { data } = await (await createClient()).rpc("is_approved_buyer");
    if (data === true) redirect("/portal");
  }

  const items: NavItem[] = [{ href: "/dashboard", label: "Overview", icon: "overview" }];
  if (session.role === "pv_staff") {
    // P-Vinere staff: only their own pieces and their own expense log.
    items.push({ href: "/dashboard/pvinere", label: "P-Vinere", icon: "pvinere" });
    items.push({ href: "/dashboard/out", label: "Out with customers", icon: "out" });
    if (can(session.role, "pvexpenses.manage")) items.push({ href: "/dashboard/pv-expenses", label: "My expenses", icon: "expenses" });
  } else {
    if (can(session.role, "requests.view")) {
      // How many buyer requests are waiting; nothing is shown before the database update is in.
      const { count } = await (await createClient()).from("buyer_requests").select("id", { count: "exact", head: true }).eq("status", "new");
      items.push({ href: "/dashboard/requests", label: "Buyer requests", icon: "requests", badge: count ?? 0 });
    }
    if (can(session.role, "orders.view")) items.push({ href: "/dashboard/inventory", label: "Inventory", icon: "inventory" });
    if (can(session.role, "catalogue.private")) items.push({ href: "/dashboard/private", label: "Private pieces", icon: "private" });
    if (can(session.role, "orders.view")) items.push({ href: "/dashboard/orders", label: "Orders", icon: "orders" });
    if (can(session.role, "styles.view")) items.push({ href: "/dashboard/styles", label: "Styles", icon: "styles" });
    if (can(session.role, "trades.view")) items.push({ href: "/dashboard/trading", label: "Trading", icon: "trading" });
    if (can(session.role, "orders.view")) items.push({ href: "/dashboard/pvinere", label: "P-Vinere", icon: "pvinere" });
    if (can(session.role, "orders.view")) items.push({ href: "/dashboard/adornet", label: "ADORNET Jewels", icon: "supplier", under: "/dashboard/orders" });
    if (can(session.role, "memos.view")) items.push({ href: "/dashboard/memos", label: "Memos", icon: "memos" });
    if (can(session.role, "buyers.view")) items.push({ href: "/dashboard/buyers", label: "Buyers", icon: "buyers" });
    if (can(session.role, "orders.view")) items.push({ href: "/dashboard/out", label: "Out with customers", icon: "out" });
    if (can(session.role, "receivables.view")) items.push({ href: "/dashboard/receivables", label: "Who owes me", icon: "receivables" });
    if (can(session.role, "money.view")) items.push({ href: "/dashboard/money", label: "Money", icon: "money" });
    if (can(session.role, "returns.view")) items.push({ href: "/dashboard/returns", label: "Returns", icon: "returns" });
    if (can(session.role, "expenses.view")) items.push({ href: "/dashboard/expenses", label: "Expenses", icon: "expenses" });
    if (can(session.role, "reports.profit")) items.push({ href: "/dashboard/profit", label: "Profit", icon: "profit" });
    if (can(session.role, "settings.edit")) items.push({ href: "/dashboard/settings", label: "Rates", icon: "rates" });
    if (can(session.role, "team.manage")) items.push({ href: "/dashboard/team", label: "Team", icon: "team" });
    if (can(session.role, "team.manage")) items.push({ href: "/dashboard/buyer-access", label: "Buyer access", icon: "access" });
  }

  const menu = readMenuState((await cookies()).get(MENU_COOKIE)?.value);

  return (
    <ToastProvider>
      <AppFrame
        items={items}
        menu={menu}
        name={session.fullName || session.email}
        roleLabel={session.role ? ROLE_LABEL[session.role] : "No role yet"}
      >
        <section id="main" className="font-ax lining-nums text-ax-text min-h-full min-w-0 bg-app-ground px-5 py-8 lg:px-10 print:p-0">{children}</section>
      </AppFrame>
    </ToastProvider>
  );
}
