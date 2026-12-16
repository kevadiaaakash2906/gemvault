"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { approveBuyer, revokeBuyer } from "@/app/actions/buyer-access";
import { Button, Notice } from "@/components/ui";
import { useToast } from "@/components/toast";

/** One person in the Buyer access lists: approve (with or without list prices), change prices, or remove access. */
export function BuyerAccessRow({ userId, name, email, approved, showPrices }: { userId: string; name: string | null; email: string; approved: boolean; showPrices: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [prices, setPrices] = useState(showPrices);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  const save = () => start(async () => {
    setError(undefined);
    const r = await approveBuyer({ userId, show_prices: prices });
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
              <Button type="button" variant="ghost" loading={pending} disabled={prices === showPrices} onClick={save}>Save</Button>
              <Button type="button" variant="danger" loading={pending} onClick={revoke}>Remove access</Button>
            </>
          ) : (
            <Button type="button" loading={pending} onClick={save}>Approve</Button>
          )}
        </div>
      </div>
      {error && <Notice tone="error">{error}</Notice>}
    </li>
  );
}
