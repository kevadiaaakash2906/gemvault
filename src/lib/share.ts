import { z } from "zod";

export const TOKEN_RE = /^[0-9a-f]{36}$/;

export const shareLinkSchema = z.object({
  label: z.string().trim().min(1, "Enter a name for this link, for example the buyer's name.").max(80, "The name is too long (80 characters at most)."),
  show_prices: z.boolean(),
  days: z.string().trim().refine((v) => v === "" || (/^\d{1,3}$/.test(v) && Number(v) >= 1 && Number(v) <= 365), "Days: a whole number from 1 to 365, or leave empty for no expiry."),
});
export const shareIdSchema = z.object({ id: z.uuid() });
export const stylePriceSchema = z.object({
  style_id: z.uuid(),
  price: z.string().trim().refine((v) => v === "" || (/^\d{1,12}(\.\d{1,2})?$/.test(v) && Number(v) > 0), "Price: a number above zero like 1200 or 1200.50, or leave empty to remove it."),
});

export type LinkStatus = "active" | "expired" | "revoked";
export function linkStatus(l: { revoked_at: string | null; expires_at: string | null }, now: Date = new Date()): LinkStatus {
  if (l.revoked_at) return "revoked";
  if (l.expires_at && new Date(l.expires_at) <= now) return "expired";
  return "active";
}

export const catalogueUrl = (base: string, token: string) => `${base.replace(/\/$/, "")}/catalogue/${token}`;

export const bulkPricesSchema = z.object({
  items: z.array(z.object({
    style_id: z.uuid(),
    price: z.string().trim().refine((v) => v === "" || (/^\d{1,12}(\.\d{1,2})?$/.test(v) && Number(v) > 0), "Prices: a number above zero like 1200 or 1200.50, or leave empty to remove it."),
  })).min(1, "Change at least one price first.").max(500, "Too many styles at once (500 at most)."),
});
