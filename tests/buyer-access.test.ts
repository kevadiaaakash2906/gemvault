import { describe, expect, it } from "vitest";
import { approveBuyerSchema, registerBuyerSchema } from "@/lib/buyer-access";
import { isPublicPath } from "@/lib/permissions";

const ok = { company: "Cali Jewelers", email: " buyer@x.com ", password: "GoodPass1234", confirm: "GoodPass1234" };

describe("buyer registration", () => {
  it("accepts a normal request and trims the email", () => {
    const r = registerBuyerSchema.safeParse(ok);
    expect(r.success).toBe(true);
    expect(r.success && r.data.email).toBe("buyer@x.com");
  });
  it("rejects a missing company, a bad email, a weak password and a mismatch", () => {
    expect(registerBuyerSchema.safeParse({ ...ok, company: " " }).success).toBe(false);
    expect(registerBuyerSchema.safeParse({ ...ok, email: "nope" }).success).toBe(false);
    expect(registerBuyerSchema.safeParse({ ...ok, password: "short1", confirm: "short1" }).success).toBe(false);
    expect(registerBuyerSchema.safeParse({ ...ok, password: "onlyletterslong", confirm: "onlyletterslong" }).success).toBe(false);
    expect(registerBuyerSchema.safeParse({ ...ok, confirm: "Different1234" }).success).toBe(false);
  });
});

describe("approving buyers", () => {
  it("needs a real user id", () => {
    expect(approveBuyerSchema.safeParse({ userId: "11111111-1111-4111-8111-111111111111", show_prices: true }).success).toBe(true);
    expect(approveBuyerSchema.safeParse({ userId: "nope", show_prices: false }).success).toBe(false);
  });
  it("the register page is public, the portal is not", () => {
    expect(isPublicPath("/register")).toBe(true);
    expect(isPublicPath("/portal")).toBe(false);
  });
});
