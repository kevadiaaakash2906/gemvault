import { describe, expect, it } from "vitest";
import { cleanList, mailtoLink, requestMessage, requestSchema, requestStatusSchema } from "@/lib/buyer-requests";

describe("cleanList", () => {
  it("keeps valid entries and fixes quantities", () => {
    expect(cleanList([
      { key: "Order:R1", title: " R1 ", kind: "Order", qty: 3 },
      { key: "Order:R1", title: "R1", kind: "Order", qty: 1 },          // repeat
      { key: "Trading:X", title: "X", kind: "Trading", qty: 500 },
      { key: "Order:R2", title: "R2", kind: "Weird", qty: "abc" },
      { title: "no key" }, null, "text",
    ])).toEqual([
      { key: "Order:R1", title: "R1", kind: "Order", qty: 3 },
      { key: "Trading:X", title: "X", kind: "Trading", qty: 99 },
      { key: "Order:R2", title: "R2", kind: "Order", qty: 1 },
    ]);
  });
  it("returns an empty list for junk and caps at 50", () => {
    expect(cleanList("nope")).toEqual([]);
    expect(cleanList(Array.from({ length: 60 }, (_, n) => ({ key: `k${n}`, title: `T${n}`, qty: 1 })))).toHaveLength(50);
  });
});

describe("requestSchema", () => {
  it("accepts a normal request", () => {
    expect(requestSchema.safeParse({ kind: "hold", items: [{ title: "R1", kind: "Order", qty: 2 }], note: "Size 6" }).success).toBe(true);
  });
  it("rejects an empty list, a bad kind or a long note", () => {
    expect(requestSchema.safeParse({ kind: "hold", items: [] }).success).toBe(false);
    expect(requestSchema.safeParse({ kind: "buy", items: [{ title: "R1", kind: "Order", qty: 1 }] }).success).toBe(false);
    expect(requestSchema.safeParse({ kind: "memo", items: [{ title: "R1", kind: "Order", qty: 1 }], note: "x".repeat(1001) }).success).toBe(false);
    expect(requestSchema.safeParse({ kind: "memo", items: [{ title: "R1", kind: "Order", qty: 0 }] }).success).toBe(false);
  });
  it("checks status changes", () => {
    expect(requestStatusSchema.safeParse({ id: "8d6f1a4e-2b3c-4d5e-8f70-112233445566", status: "done" }).success).toBe(true);
    expect(requestStatusSchema.safeParse({ id: "x", status: "done" }).success).toBe(false);
    expect(requestStatusSchema.safeParse({ id: "8d6f1a4e-2b3c-4d5e-8f70-112233445566", status: "open" }).success).toBe(false);
  });
});

describe("messages", () => {
  const lines = [{ title: "R1", kind: "Order" as const, qty: 1 }, { title: "Tennis", kind: "Trading" as const, qty: 2 }];
  it("writes the list as plain text", () => {
    expect(requestMessage("memo", lines, " Size 6 ", "Ann (a@b.com)")).toBe(
      "Send these to me on memo:\n- R1\n- Tennis (trading piece) × 2\n\nSize 6\n\nFrom: Ann (a@b.com)",
    );
  });
  it("builds an email link, or none without an address", () => {
    const link = mailtoLink("shop@x.com", "enquiry", lines);
    expect(link).toMatch(/^mailto:shop@x\.com\?subject=Enquiry%3A%202%20designs&body=/);
    expect(decodeURIComponent(link!.split("body=")[1])).toContain("- R1");
    expect(mailtoLink("", "enquiry", lines)).toBeNull();
  });
});
