"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { approveBuyer, linkBuyerAccount, revokeBuyer } from "@/app/actions/buyer-access";
import { Button, Notice } from "@/components/ui";
import { useToast } from "@/components/toast";

/** One person in the Buyer access lists: approve (with or without list prices), change prices, or remove access. */
export function BuyerAccessRow({ userId, name, email, approved, showPrices, buyers, buyerId = null }: {
  userId: string; name: string | null; email: string; approved: boolean; showPrices: boolean;
  /** Buyers in the books, to link this login to. Left out before the database update, or for people not yet approved. */
  buyers?: { id: string; name: string }[]; buyerId?: string | null;
}) {
  const router = useRouter();
  const toast = useToast();
  const [prices, setPrices] = useState(showPrices);
  const [link, setLink] = useState(buyerId ?? "");
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  const save = () => start(async () => {
    setError(undefined);
    const r = await approveBuyer({ userId, show_prices: prices });
    if (r.error) setError(r.error); else { toast.success(r.success ?? "Saved."); router.refresh(); }
  });
  const saveLink = () => start(async () => {
    setError(undefined);
    const r = await linkBuyerAccount({ userId, buyerId: link || null });
    if (r.error) setError(r.error); else { toast.success(r.success ?? "Saved."); router.refresh(); }
  });
  const revoke = () => {
    if (!window.confirm(`Remove catalogue access for ${name || email}?`)) return;
    start(async () => {
      setError(undefined);
      const r = await revokeBuyer({ userId });
      if (r.error) setError(r.error); else { toast.success(r.success ?? "Removed."); router.refresh(); }
    });
  };

  return (
    <li className="space-y-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-medium">{name || email}</p>
          {name && <p className="truncate text-sm text-ink-soft">{email}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" className="size-5" checked={prices} onChange={(e) => setPrices(e.target.checked)} /> Show list prices</label>
          {approved ? (
            <>
              {/* Only offered once the tick has changed, so there is never a greyed-out Save to puzzle over. */}
              {prices !== showPrices && <Button type="button" variant="ghost" loading={pending} onClick={save}>Save</Button>}
              <Button type="button" variant="danger" loading={pending} onClick={revoke}>Remove access</Button>
            </>
          ) : (
            <Button type="button" loading={pending} onClick={save}>Approve</Button>
          )}
        </div>
      </div>
      {approved && buyers && (
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-56 flex-1 sm:max-w-sm">
            <label htmlFor={`link-${userId}`} className="block text-sm font-medium">Buyer in the books</label>
            <select id={`link-${userId}`} value={link} onChange={(e) => setLink(e.target.value)} className="mt-1 block min-h-11 w-full rounded-md border border-gold-soft bg-white px-3">
              <option value="">Not linked (no account page)</option>
              {buyers.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
          {link !== (buyerId ?? "") && <Button type="button" variant="ghost" loading={pending} onClick={saveLink}>{link ? "Link" : "Unlink"}</Button>}
        </div>
      )}
      {error && <Notice tone="error">{error}</Notice>}
    </li>
  );
}
