import { describe, expect, it } from "vitest";
import { catalogueUrl, linkStatus, shareLinkSchema, stylePriceSchema } from "@/lib/share";
import { can, isPublicPath } from "@/lib/permissions";

const id = "11111111-1111-4111-8111-111111111111";

describe("share links", () => {
  it("accepts a name with or without an expiry, and rejects a missing name or a bad number of days", () => {
    expect(shareLinkSchema.safeParse({ label: "Cali", show_prices: true, days: "" }).success).toBe(true);
    expect(shareLinkSchema.safeParse({ label: "Cali", show_prices: false, days: "30" }).success).toBe(true);
    expect(shareLinkSchema.safeParse({ label: " ", show_prices: false, days: "" }).success).toBe(false);
    for (const days of ["0", "366", "abc", "-5", "1.5"]) expect(shareLinkSchema.safeParse({ label: "X", show_prices: false, days }).success, days).toBe(false);
  });
  it("tells active, expired and revoked apart", () => {
    const now = new Date("2026-12-12T10:00:00Z");
    expect(linkStatus({ revoked_at: null, expires_at: null }, now)).toBe("active");
    expect(linkStatus({ revoked_at: null, expires_at: "2026-12-13T00:00:00Z" }, now)).toBe("active");
    expect(linkStatus({ revoked_at: null, expires_at: "2026-12-11T00:00:00Z" }, now)).toBe("expired");
    expect(linkStatus({ revoked_at: "2026-12-01T00:00:00Z", expires_at: null }, now)).toBe("revoked");
  });
  it("builds the address", () => expect(catalogueUrl("https://x.app/", "abc")).toBe("https://x.app/catalogue/abc"));
  it("the catalogue page needs no login; only owner and staff manage links", () => {
    expect(isPublicPath("/catalogue/abc")).toBe(true);
    expect(isPublicPath("/cataloguex")).toBe(false);
    expect(["owner", "staff", "seller", "pv_staff"].map((r) => can(r as "owner", "share.manage"))).toEqual([true, true, false, false]);
  });
});

describe("style price", () => {
  it("accepts a price, or empty to remove it", () => {
    for (const price of ["1200", "1200.5", "1200.50", ""]) expect(stylePriceSchema.safeParse({ style_id: id, price }).success, price).toBe(true);
  });
  it("rejects zero, negatives, three decimals, letters and a bad id", () => {
    for (const price of ["0", "-5", "5.555", "abc", "1,000"]) expect(stylePriceSchema.safeParse({ style_id: id, price }).success, price).toBe(false);
    expect(stylePriceSchema.safeParse({ style_id: "nope", price: "5" }).success).toBe(false);
  });
});
