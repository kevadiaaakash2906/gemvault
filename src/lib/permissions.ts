export type Role = "owner" | "staff" | "seller" | "pv_staff";
export const ROLES: Role[] = ["owner", "staff", "seller", "pv_staff"];

export const ROLE_LABEL: Record<Role, string> = {
  owner: "Owner",
  staff: "Staff",
  seller: "Independent seller",
  pv_staff: "P-Vinere staff",
};

/** What each role may do. The database enforces the same rules, so hiding a button is never the only protection. */
export const PERMISSIONS = {
  // Owner: everything. Staff: everything except Team. Seller: sees what staff see (except Rates), records sales on orders, marks pieces out with customers, and adds and edits Trading.
  // P-Vinere staff: only the P-Vinere pieces (the database hides everything else from them).
  // Buyers are not a role at all: an approved buyer has no role and only reads the catalogue through buyer_catalogue().
  "team.manage": ["owner"],
  "settings.edit": ["owner", "staff"],   // the Rates tab
  "audit.view": ["owner"],
  "costs.view": ["owner", "staff", "seller", "pv_staff"],
  "dashboard.view": ["owner", "staff", "seller", "pv_staff"],
  "styles.view": ["owner", "staff", "seller", "pv_staff"],
  "styles.edit": ["owner", "staff"],
  "styles.delete": ["owner", "staff"],
  "share.manage": ["owner", "staff"],   // private catalogue links for buyers
  "catalogue.private": ["owner"],       // keep chosen pieces out of the buyer catalogue and share links
  "requests.view": ["owner", "staff"],    // enquiries, hold and memo requests sent by approved buyers
  "requests.manage": ["owner", "staff"],  // mark a buyer's request done or declined
  "requests.delete": ["owner"],           // delete a buyer's request for good
  "orders.view": ["owner", "staff", "seller", "pv_staff"],
  "orders.edit": ["owner", "staff"],
  "pvinere.edit": ["owner", "staff", "pv_staff"],   // add and edit P-Vinere pieces
  "pvexpenses.manage": ["pv_staff"],   // P-Vinere staff log their own expenses (rupees); nobody else sees them, and they are in no total
  "orders.hold": ["owner", "staff", "seller", "pv_staff"],   // mark a piece as out with a customer (not sold)
  "orders.sale": ["owner", "staff", "seller", "pv_staff"],   // Sold To, Memo, Sale Price, Date Sold on an existing order
  "trades.view": ["owner", "staff", "seller"],
  "trades.edit": ["owner", "staff", "seller"],
  "memos.view": ["owner", "staff", "seller", "pv_staff"],
  "memos.delete": ["owner", "staff", "seller"],   // permanently, only an empty memo, with the person's own password
  "payments.record": ["owner", "staff"],
  "payments.void": ["owner", "staff"],
  "records.delete": ["owner", "staff"],
  "expenses.view": ["owner", "staff", "seller"],
  "expenses.manage": ["owner", "staff"],
  "buyers.view": ["owner", "staff", "seller"],
  "buyers.manage": ["owner"],   // rename and merge buyers
  "receivables.view": ["owner", "staff", "seller"],
  "reports.profit": ["owner", "staff", "seller"],
  "returns.record": ["owner", "staff"],
  "returns.view": ["owner", "staff", "seller"],
  "returns.delete": ["owner", "staff", "seller"],   // permanently, with the person's own password
  // Money ledger: people only ever see their own transfers; the owner sees all of them.
  "money.view": ["owner", "staff", "seller"],
  "money.send": ["seller"],      // a seller enters money they have sent to a staff member (it waits until that person accepts)
  "money.respond": ["staff"],    // staff accept or reject money sent to them
  "money.reverse": ["owner"],    // take a logged transfer back out, with a reason
  "money.delete": ["owner"],     // remove a transfer from the ledger altogether (mistakes and tests), with the owner's password
} as const satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof PERMISSIONS;

export function can(role: Role | null | undefined, permission: Permission): boolean {
  if (!role) return false;
  return (PERMISSIONS[permission] as readonly Role[]).includes(role);
}

const PUBLIC_PREFIXES = ["/login", "/register", "/forgot-password", "/reset-password", "/auth", "/catalogue", "/collection"];

export function isPublicPath(path: string): boolean {
  if (path === "/") return true;                 // the public website's home page
  return PUBLIC_PREFIXES.some((p) => path === p || path.startsWith(p + "/"));
}

/** The signed-in parts of the site. Signed out, these ask you to sign in; any other private or unknown address shows "page not found". */
export function needsSignIn(path: string): boolean {
  return ["/dashboard", "/portal"].some((p) => path === p || path.startsWith(p + "/"));
}

/** Only allow redirects to pages inside this website. */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return "/dashboard";
  return next;
}
