"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { Copy, ExternalLink } from "lucide-react";
import { createShareLink, deleteShareLink, revokeShareLink } from "@/app/actions/share";
import { Button, Field, Notice } from "@/components/ui";
import { useToast } from "@/components/toast";
import { fmtDate } from "@/lib/ledger";
import { catalogueUrl, linkStatus } from "@/lib/share";

export type ShareLink = { id: string; token: string; label: string; show_prices: boolean; expires_at: string | null; revoked_at: string | null; created_at: string };
const TONE = { active: "bg-emerald-100 text-emerald-900", expired: "bg-parchment text-ink-soft", revoked: "bg-red-50 text-danger" } as const;

/** Owner and staff: make private links for buyers, copy them, switch them off, and delete the ones that are off. */
export function SharePanel({ links, site }: { links: ShareLink[]; site: string }) {
  const router = useRouter();
  const toast = useToast();
  const [label, setLabel] = useState("");
  const [prices, setPrices] = useState(false);
  const [days, setDays] = useState("");
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  const create = (e: React.FormEvent) => {
    e.preventDefault();
    setError(undefined);
    start(async () => {
      const r = await createShareLink({ label, show_prices: prices, days });
      if (r.error) { setError(r.error); return; }
      toast.success(r.success ?? "Link created.");
      setLabel(""); setDays(""); setPrices(false);
      router.refresh();
    });
  };
  const copy = (token: string) =>
    navigator.clipboard.writeText(catalogueUrl(site || window.location.origin, token)).then(
      () => toast.success("Link copied."),
      () => toast.error("Could not copy. Open the link and copy it from the address bar."),
    );
  const revoke = (l: ShareLink) => {
    if (!window.confirm(`Switch off the link "${l.label}"? Anyone using it will see that it is no longer available.`)) return;
    start(async () => {
      const r = await revokeShareLink({ id: l.id });
      if (r.error) toast.error(r.error); else { toast.success(r.success ?? "Revoked."); router.refresh(); }
    });
  };
  const remove = (l: ShareLink) => {
    if (!window.confirm(`Delete the link "${l.label}" for good? It disappears from this list. A record is kept in the audit log.`)) return;
    start(async () => {
      const r = await deleteShareLink({ id: l.id });
      if (r.error) toast.error(r.error); else { toast.success(r.success ?? "Deleted."); router.refresh(); }
    });
  };

  return (
    <details className="rounded-md border border-gold-soft bg-white print:hidden">
      <summary className="flex min-h-11 cursor-pointer items-center px-4 font-semibold text-forest">Share with buyers (private link, no login needed)</summary>
      <div className="space-y-5 border-t border-gold-soft p-4">
        <p className="text-sm text-ink-soft">Buyers who open a link see photos, type, shape, carats and how many are in stock. They never see costs, buyers or pieces out with a customer. Make one link per buyer so you can switch it off later.</p>
        <form onSubmit={create} className="grid gap-4 sm:grid-cols-[2fr_1fr_auto] sm:items-end" autoComplete="off">
          <Field id="share-label" label="Name (only you see this)" value={label} maxLength={80} onChange={(e) => setLabel(e.target.value)} placeholder="For example: Cali Jewelers" required />
          <Field id="share-days" label="Expires after (days)" inputMode="numeric" value={days} onChange={(e) => setDays(e.target.value)} placeholder="Empty = never" />
          <Button type="submit" loading={pending}>Create link</Button>
          <label className="flex min-h-11 items-center gap-2 text-sm sm:col-span-3"><input type="checkbox" className="size-5" checked={prices} onChange={(e) => setPrices(e.target.checked)} /> Show list prices on this link</label>
        </form>
        {error && <Notice tone="error">{error}</Notice>}
        <ul className="divide-y divide-gold-soft rounded-md border border-gold-soft">
          {links.map((l) => {
            const st = linkStatus(l);
            return (
              <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 p-3 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium">{l.label} <span className={clsx("ml-2 rounded px-1.5 py-0.5 text-xs font-medium", TONE[st])}>{st === "active" ? "Active" : st === "expired" ? "Expired" : "Revoked"}</span></p>
                  <p className="text-ink-soft">Created {fmtDate(l.created_at.slice(0, 10))} · {l.show_prices ? "prices shown" : "no prices"}{l.expires_at ? ` · expires ${fmtDate(l.expires_at.slice(0, 10))}` : ""}</p>
                </div>
                {st === "active" && (
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" variant="ghost" className="md:min-h-9 md:px-3" onClick={() => copy(l.token)}><Copy className="size-4" aria-hidden /> Copy link</Button>
                    <a href={`/catalogue/${l.token}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-md border border-gold-soft bg-white px-4 text-sm font-semibold hover:bg-parchment md:min-h-9 md:px-3"><ExternalLink className="size-4" aria-hidden /> Open</a>
                    <Button type="button" variant="ghost" className="md:min-h-9 md:px-3" loading={pending} onClick={() => revoke(l)}>Switch off</Button>
                  </div>
                )}
                {st !== "active" && (
                  <Button type="button" variant="danger" className="md:min-h-9 md:px-3" loading={pending} onClick={() => remove(l)}>Delete</Button>
                )}
              </li>
            );
          })}
          {links.length === 0 && <li className="p-4 text-center text-ink-soft">No links yet.</li>}
        </ul>
      </div>
    </details>
  );
}
