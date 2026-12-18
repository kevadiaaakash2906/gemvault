import "server-only";
import { SITE } from "@/lib/site";
import { REQUEST_KIND_SHORT, type RequestKind, type RequestLine } from "@/lib/buyer-requests";

export type RequestAlert = { kind: RequestKind; items: RequestLine[]; note?: string; buyerName: string | null; buyerEmail: string; siteUrl: string };

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** The alert email for a new buyer request: subject, HTML and plain text. Everything the buyer typed is escaped. */
export function requestAlertEmail(a: RequestAlert) {
  const who = a.buyerName?.replace(/^Buyer:\s*/i, "").trim() || a.buyerEmail;
  const pieces = a.items.reduce((n, i) => n + i.qty, 0);
  const what = REQUEST_KIND_SHORT[a.kind];
  const subject = `${what} from ${who}: ${a.items.length} ${a.items.length === 1 ? "design" : "designs"}`;
  const link = `${a.siteUrl.replace(/\/$/, "")}/dashboard/requests`;
  const line = (i: RequestLine) => `${i.title}${i.kind === "Trading" ? " (trading)" : ""}${i.qty > 1 ? ` × ${i.qty}` : ""}`;
  const text = [
    `${what} from ${who} (${a.buyerEmail})`,
    `${a.items.length} ${a.items.length === 1 ? "design" : "designs"}, ${pieces} ${pieces === 1 ? "piece" : "pieces"}:`,
    ...a.items.map((i) => `- ${line(i)}`),
    ...(a.note ? ["", `Note: ${a.note}`] : []),
    "", `Open it: ${link}`,
  ].join("\n");
  const html = `<div style="font-family:Arial,sans-serif;color:#1f1a17;max-width:560px">
<p style="font-size:18px;margin:0 0 4px"><strong>${esc(what)}</strong> from ${esc(who)}</p>
<p style="color:#6b5e57;margin:0 0 16px"><a href="mailto:${esc(a.buyerEmail)}" style="color:#6b5e57">${esc(a.buyerEmail)}</a> · ${a.items.length} ${a.items.length === 1 ? "design" : "designs"}, ${pieces} ${pieces === 1 ? "piece" : "pieces"}</p>
<ul style="padding-left:18px;margin:0 0 16px">${a.items.map((i) => `<li>${esc(line(i))}</li>`).join("")}</ul>
${a.note ? `<p style="background:#f6efe6;padding:12px;border-radius:8px;white-space:pre-line;margin:0 0 16px"><strong>Note:</strong> ${esc(a.note)}</p>` : ""}
<p><a href="${esc(link)}" style="background:#173a2e;color:#fff;padding:10px 18px;border-radius:999px;text-decoration:none;display:inline-block">Open Buyer requests</a></p>
</div>`;
  return { subject, html, text };
}

/**
 * Emails the owner about a new buyer request through Resend (https://resend.com). Does nothing when RESEND_API_KEY
 * is not set. Never throws: a failed alert must not fail the buyer's request, which is already saved.
 * Settings (Vercel > Project > Settings > Environment Variables):
 *   RESEND_API_KEY    the API key from Resend (secret)
 *   ALERT_EMAIL_TO    who gets alerts, comma-separated (default: the site email)
 *   ALERT_EMAIL_FROM  the sender, on a domain verified in Resend (default: Resend's test sender, which only
 *                     delivers to the email address of your own Resend account)
 */
export async function sendRequestAlert(a: RequestAlert): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return;
  const to = (process.env.ALERT_EMAIL_TO || SITE.email).split(",").map((s) => s.trim()).filter(Boolean);
  if (!to.length) return;
  const { subject, html, text } = requestAlertEmail(a);
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.ALERT_EMAIL_FROM || `${SITE.name} <onboarding@resend.dev>`, to, reply_to: a.buyerEmail, subject, html, text }),
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) console.error(`Request alert email failed: ${res.status} ${(await res.text()).slice(0, 300)}`);
  } catch (e) {
    console.error("Request alert email failed:", e instanceof Error ? e.message : e);
  }
}
