"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Copy, ExternalLink, Share2 } from "lucide-react";
import { createShareLink, deleteShareLink, revokeShareLink } from "@/app/actions/share";
import { Button, Field, Notice } from "@/components/ui";
import { useToast } from "@/components/toast";
import { Button as AxButton } from "@astryxdesign/core/Button";
import { List, ListItem } from "@astryxdesign/core/List";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Switch } from "@astryxdesign/core/Switch";
import { Text } from "@astryxdesign/core/Text";
import { fmtDate } from "@/lib/ledger";
import { catalogueUrl, linkStatus } from "@/lib/share";

export type ShareLink = { id: string; token: string; label: string; show_prices: boolean; expires_at: string | null; revoked_at: string | null; created_at: string };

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
    <details className="group rounded-ax-container border border-ax-border bg-ax-surface print:hidden">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-5 text-sm font-semibold text-ax-text hover:bg-ax-muted [&::-webkit-details-marker]:hidden">
        <HStack gap={2} vAlign="center" as="span"><Share2 className="size-4 text-ax-accent" aria-hidden />Share with buyers (private link, no login needed)</HStack>
        <ChevronDown className="size-4 text-ax-text-secondary transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <VStack gap={4} paddingInline={5} paddingBlockEnd={5} className="border-t border-ax-border pt-4">
        <Text type="supporting" color="secondary">Buyers who open a link see photos, type, shape, carats and how many are in stock. They never see costs, buyers or pieces out with a customer. Make one link per buyer so you can switch it off later.</Text>
        <form onSubmit={create} className="grid gap-4 sm:grid-cols-4 sm:items-end" autoComplete="off">
          <VStack className="sm:col-span-2"><Field id="share-label" label="Name (only you see this)" value={label} maxLength={80} onChange={(e) => setLabel(e.target.value)} placeholder="For example: Cali Jewelers" required /></VStack>
          <Field id="share-days" label="Expires after (days)" inputMode="numeric" value={days} onChange={(e) => setDays(e.target.value)} placeholder="Empty = never" />
          <Button type="submit" loading={pending}>Create link</Button>
          <VStack className="sm:col-span-4"><Switch label="Show list prices on this link" value={prices} onChange={setPrices} /></VStack>
        </form>
        {error && <Notice tone="error">{error}</Notice>}
        {links.length === 0 ? <Text color="secondary">No links yet.</Text> : (
          <List hasDividers edge="flush" aria-label="Share links">
            {links.map((l) => {
              const st = linkStatus(l);
              const word = st === "active" ? "Active" : st === "expired" ? "Expired" : "Switched off";
              return (
                <ListItem
                  key={l.id}
                  align="start"
                  label={l.label}
                  description={
                    <VStack gap={1.5} as="span">
                      <HStack gap={1.5} vAlign="center" as="span">
                        <StatusDot variant={st === "active" ? "success" : "neutral"} label={word} />
                        <Text type="supporting">{word}</Text>
                        <Text type="supporting" color="secondary">· created {fmtDate(l.created_at.slice(0, 10))} · {l.show_prices ? "prices shown" : "no prices"}{l.expires_at ? ` · expires ${fmtDate(l.expires_at.slice(0, 10))}` : ""}</Text>
                      </HStack>
                      <HStack gap={2} wrap="wrap" as="span">
                        {st === "active" ? (
                          <>
                            <AxButton size="sm" label="Copy link" icon={<Copy className="size-4" aria-hidden />} onClick={() => copy(l.token)} />
                            <AxButton size="sm" label="Open" icon={<ExternalLink className="size-4" aria-hidden />} href={`/catalogue/${l.token}`} target="_blank" rel="noopener noreferrer" />
                            <AxButton size="sm" variant="ghost" label="Switch off" isLoading={pending} onClick={() => revoke(l)} />
                          </>
                        ) : (
                          <AxButton size="sm" variant="destructive" label="Delete" isLoading={pending} onClick={() => remove(l)} />
                        )}
                      </HStack>
                    </VStack>
                  }
                />
              );
            })}
          </List>
        )}
      </VStack>
    </details>
  );
}
