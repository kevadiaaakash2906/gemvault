"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { approveBuyer, linkBuyerAccount, revokeBuyer } from "@/app/actions/buyer-access";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { ListItem } from "@astryxdesign/core/List";
import { Selector } from "@astryxdesign/core/Selector";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { Notice } from "@/components/ui";
import { useToast } from "@/components/toast";

/** One person in the Buyer access lists: approve (with or without list prices), change prices, or remove access. */
export function BuyerAccessRow({ userId, name, email, approved, showPrices, buyers, buyerId = null, interest }: {
  userId: string; name: string | null; email: string; approved: boolean; showPrices: boolean;
  /** Buyers in the books, to link this login to. Left out before the database update, or for people not yet approved. */
  buyers?: { id: string; name: string }[]; buyerId?: string | null;
  /** What they had tapped on the website when they asked for access. */
  interest?: string;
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

  const who = name || email;
  return (
    <ListItem
      align="start"
      label={name || email}
      description={
        <VStack gap={3} as="span" role="group" aria-label={`Access for ${who}`}>
          {name && <Text type="supporting" color="secondary">{email}</Text>}
          {interest && <Text type="supporting">Asked about: {interest}</Text>}
          <HStack gap={4} vAlign="end" wrap="wrap" as="span">
            {approved && buyers && (
              <HStack gap={2} vAlign="end" as="span">
                <Selector
                  label="Buyer in the books"
                  value={link || "none"}
                  hasSearch={buyers.length > 8}
                  options={[{ value: "none", label: "Not linked (no account page)" }, ...buyers.map((b) => ({ value: b.id, label: b.name }))]}
                  onChange={(v) => setLink(!v || v === "none" ? "" : v)}
                />
                {link !== (buyerId ?? "") && <Button label={link ? "Link" : "Unlink"} aria-label={`${link ? "Link" : "Unlink"} ${who}`} variant="secondary" isLoading={pending} onClick={saveLink} />}
              </HStack>
            )}
            <CheckboxInput label="Show list prices" value={prices} onChange={setPrices} />
            {approved ? (
              <>
                {/* Only offered once the tick has changed, so there is never a greyed-out Save to puzzle over. */}
                {prices !== showPrices && <Button label="Save" aria-label={`Save prices for ${who}`} variant="secondary" isLoading={pending} onClick={save} />}
                <Button label="Remove access" aria-label={`Remove access for ${who}`} variant="destructive" isLoading={pending} onClick={revoke} />
              </>
            ) : (
              <Button label="Approve" aria-label={`Approve ${who}`} variant="primary" isLoading={pending} onClick={save} />
            )}
          </HStack>
          {error && <Notice tone="error">{error}</Notice>}
        </VStack>
      }
    />
  );
}
