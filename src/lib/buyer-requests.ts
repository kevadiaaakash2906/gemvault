import { z } from "zod";

/** What a buyer can ask for when sending their list of designs. */
export const REQUEST_KINDS = ["enquiry", "hold", "memo"] as const;
export type RequestKind = (typeof REQUEST_KINDS)[number];
export const REQUEST_KIND_LABEL: Record<RequestKind, string> = {
  enquiry: "Ask about these pieces",
  hold: "Please hold these for me",
  memo: "Send these to me on memo",
};
export const REQUEST_KIND_SHORT: Record<RequestKind, string> = { enquiry: "Enquiry", hold: "Hold request", memo: "Memo request" };

export const REQUEST_STATUSES = ["new", "done", "declined"] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];
export const REQUEST_STATUS_LABEL: Record<RequestStatus, string> = { new: "Waiting for reply", done: "Done", declined: "Declined" };

/** One design on a buyer's list. `key` identifies the catalogue card; only title, kind and qty are sent. */
export type ListItem = { key: string; title: string; kind: "Order" | "Trading"; qty: number };
export type RequestLine = { title: string; kind: "Order" | "Trading"; qty: number };
/** In the staff inbox `style_no` is the real style number when `title` is the number we show buyers. */
export type StaffRequestLine = RequestLine & { style_no?: string };

/** A request as the staff inbox lists it (buyer_request_list). */
export type RequestRow = {
  id: string; kind: RequestKind; items: StaffRequestLine[]; note: string | null; status: RequestStatus; staff_note: string | null;
  created_at: string; handled_at: string | null; email: string; full_name: string | null; buyer_name: string | null; handled_by_name: string | null;
};

export const MAX_LIST = 50;
export const MAX_QTY = 99;

export const requestSchema = z.object({
  kind: z.enum(REQUEST_KINDS, "Choose what you would like us to do."),
  items: z
    .array(z.object({ title: z.string().trim().min(1).max(200), kind: z.enum(["Order", "Trading"]), qty: z.coerce.number().int().min(1).max(MAX_QTY) }))
    .min(1, "Add at least one design to your list.")
    .max(MAX_LIST, `A request can list up to ${MAX_LIST} designs.`),
  note: z.string().trim().max(1000, "The note is too long (1000 characters at most).").optional(),
});
export type RequestValues = z.infer<typeof requestSchema>;

export const deleteRequestSchema = z.object({ id: z.uuid("This page is out of date. Refresh it and try again.") });

export const requestStatusSchema = z.object({
  id: z.uuid("This page is out of date. Refresh it and try again."),
  status: z.enum(REQUEST_STATUSES),
  staffNote: z.string().trim().max(500, "The reply is too long (500 characters at most).").optional(),
});

/** Keeps a saved list usable: known fields only, quantities 1 to 99, no repeats, at most 50 designs. */
export function cleanList(raw: unknown): ListItem[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: ListItem[] = [];
  for (const r of raw) {
    if (!r || typeof r !== "object") continue;
    const o = r as Record<string, unknown>;
    const title = typeof o.title === "string" ? o.title.trim() : "";
    const key = typeof o.key === "string" ? o.key : "";
    if (!title || !key || title.length > 200 || seen.has(key)) continue;
    const qty = Math.min(MAX_QTY, Math.max(1, Math.trunc(Number(o.qty)) || 1));
    seen.add(key);
    out.push({ key, title, kind: o.kind === "Trading" ? "Trading" : "Order", qty });
    if (out.length >= MAX_LIST) break;
  }
  return out;
}

/** The list as plain text, for an email or a WhatsApp message. */
export function requestMessage(kind: RequestKind, items: RequestLine[], note?: string, from?: string): string {
  const lines = [
    `${REQUEST_KIND_LABEL[kind]}:`,
    ...items.map((i) => `- ${i.title}${i.kind === "Trading" ? " (trading piece)" : ""}${i.qty > 1 ? ` × ${i.qty}` : ""}`),
  ];
  if (note?.trim()) lines.push("", note.trim());
  if (from?.trim()) lines.push("", `From: ${from.trim()}`);
  return lines.join("\n");
}

export function mailtoLink(to: string, kind: RequestKind, items: RequestLine[], note?: string, from?: string): string | null {
  if (!to) return null;
  const subject = `${REQUEST_KIND_SHORT[kind]}: ${items.length} ${items.length === 1 ? "design" : "designs"}`;
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(requestMessage(kind, items, note, from))}`;
}
