import { describe, expect, it, vi, afterEach } from "vitest";
vi.mock("server-only", () => ({}));
import { parseSender, requestAlertEmail, sendRequestAlert } from "@/lib/alerts";

const base = { kind: "hold" as const, items: [{ title: "CLBR-0423A", kind: "Order" as const, qty: 2 }, { title: "T-1", kind: "Trading" as const, qty: 1 }],
  buyerName: "Buyer: Arpan Diamonds", buyerEmail: "buyer@example.com", siteUrl: "https://shop.example/" };

describe("request alert email", () => {
  it("names the buyer, the request and every design", () => {
    const m = requestAlertEmail(base);
    expect(m.subject).toBe("Hold request from Arpan Diamonds: 2 designs");
    expect(m.text).toContain("- CLBR-0423A × 2");
    expect(m.text).toContain("- T-1 (trading)");
    expect(m.text).toContain("https://shop.example/dashboard/requests");
  });
  it("escapes whatever the buyer typed", () => {
    const m = requestAlertEmail({ ...base, note: '<script>alert("x")</script>', items: [{ title: "<b>R</b>", kind: "Order", qty: 1 }] });
    expect(m.html).not.toContain("<script>");
    expect(m.html).not.toContain("<b>R</b>");
    expect(m.html).toContain("&lt;script&gt;");
  });
});

describe("sending", () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
  it("does nothing without an email key", async () => {
    const f = vi.fn(); vi.stubGlobal("fetch", f);
    vi.stubEnv("RESEND_API_KEY", ""); vi.stubEnv("BREVO_API_KEY", "");
    await sendRequestAlert(base);
    expect(f).not.toHaveBeenCalled();
  });
  it("sends to the alert address and never throws when Resend fails", async () => {
    const f = vi.fn().mockRejectedValue(new Error("down")); vi.stubGlobal("fetch", f);
    vi.stubEnv("BREVO_API_KEY", ""); vi.stubEnv("RESEND_API_KEY", "re_test"); vi.stubEnv("ALERT_EMAIL_TO", "a@x.com, b@x.com");
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(sendRequestAlert(base)).resolves.toBeUndefined();
    const body = JSON.parse(f.mock.calls[0][1].body);
    expect(f.mock.calls[0][0]).toBe("https://api.resend.com/emails");
    expect(body.to).toEqual(["a@x.com", "b@x.com"]);
    expect(body.reply_to).toBe("buyer@example.com");
    expect(f.mock.calls[0][1].headers.Authorization).toBe("Bearer re_test");
    err.mockRestore();
  });
  it("uses Brevo when its key is set, with a verified sender and the buyer as reply-to", async () => {
    const f = vi.fn().mockResolvedValue({ ok: true }); vi.stubGlobal("fetch", f);
    vi.stubEnv("BREVO_API_KEY", "xkeysib-test"); vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubEnv("ALERT_EMAIL_TO", "owner@x.com"); vi.stubEnv("ALERT_EMAIL_FROM", "Vinere Alerts <alerts@x.com>");
    await sendRequestAlert(base);
    const [url, init] = f.mock.calls[0];
    const body = JSON.parse(init.body);
    expect(url).toBe("https://api.brevo.com/v3/smtp/email");
    expect(init.headers["api-key"]).toBe("xkeysib-test");
    expect(body.sender).toEqual({ name: "Vinere Alerts", email: "alerts@x.com" });
    expect(body.to).toEqual([{ email: "owner@x.com" }]);
    expect(body.replyTo).toEqual({ email: "buyer@example.com" });
    expect(body.subject).toBe("Hold request from Arpan Diamonds: 2 designs");
  });
});

describe("sender address", () => {
  it("reads a name and address, or an address alone", () => {
    expect(parseSender("Vinere <a@x.com>", "V")).toEqual({ name: "Vinere", email: "a@x.com" });
    expect(parseSender(" a@x.com ", "V")).toEqual({ name: "V", email: "a@x.com" });
  });
});
