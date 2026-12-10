import { describe, expect, it } from "vitest";
import { PERMISSIONS, ROLES, ROLE_LABEL, can, type Permission } from "@/lib/permissions";

const ALL = Object.keys(PERMISSIONS) as Permission[];

describe("P-Vinere staff", () => {
  it("is a role with a label", () => {
    expect(ROLES).toContain("pv_staff");
    expect(ROLE_LABEL.pv_staff).toBe("P-Vinere staff");
  });
  it("may do only the P-Vinere work", () => {
    expect(ALL.filter((p) => can("pv_staff", p)).sort()).toEqual(
      ["costs.view", "dashboard.view", "memos.view", "orders.hold", "orders.sale", "orders.view", "pvexpenses.manage", "pvinere.edit", "styles.view"].sort(),
    );
  });
  it("cannot reach the main company's money, trading, profit or people", () => {
    for (const p of ["orders.edit", "trades.view", "trades.edit", "expenses.view", "receivables.view", "reports.profit", "money.view", "returns.view",
      "buyers.view", "payments.record", "payments.void", "settings.edit", "team.manage", "records.delete", "memos.delete"] as const) {
      expect(can("pv_staff", p), p).toBe(false);
    }
  });
  it("owner and staff can add P-Vinere pieces, a seller cannot", () => {
    expect(["owner", "staff", "seller", "pv_staff"].map((r) => can(r as "owner", "pvinere.edit"))).toEqual([true, true, false, true]);
  });
  it("only P-Vinere staff have the expense log", () => {
    expect(["owner", "staff", "seller", "pv_staff"].map((r) => can(r as "owner", "pvexpenses.manage"))).toEqual([false, false, false, true]);
  });
});
