import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { num } from "@/lib/ledger";
import { duplicateGroups } from "@/lib/similar-buyers";
import { Banner } from "@astryxdesign/core/Banner";
import { List, ListItem } from "@astryxdesign/core/List";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Heading, Text } from "@astryxdesign/core/Text";
import { MergeBuyers } from "@/components/buyer-tools";
import { BuyersBrowser, type BuyerRow } from "@/components/buyers-browser";

export const metadata: Metadata = { title: "Buyers" };

export default async function BuyersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const session = await requirePermission("buyers.view");
  const sp = await searchParams;
  const supabase = await createClient();
  const [{ data: buyers, error }, { data: money }] = await Promise.all([
    supabase.from("buyers").select("id,name").order("name").limit(1000),
    supabase.from("buyer_receivables").select("buyer_id,memos,total_billed,total_paid,balance_due").limit(1000),
  ]);
  const all = (buyers ?? []) as { id: string; name: string }[];
  type Money = { buyer_id: string; memos: number; total_billed: number; total_paid: number; balance_due: number };
  const byId = new Map(((money ?? []) as Money[]).map((m) => [String(m.buyer_id), m] as const));
  const rows: BuyerRow[] = all.map((b) => {
    const m = byId.get(b.id);
    return { id: b.id, name: b.name, memos: num(m?.memos), billed: num(m?.total_billed), paid: num(m?.total_paid), due: num(m?.balance_due) };
  });
  const groups = duplicateGroups(all);
  const owner = can(session.role, "buyers.manage");

  return (
    <VStack gap={5}>
      <VStack gap={1}>
        <Heading level={1} type="display-2">Buyers</Heading>
        <Text color="secondary">{all.length} buyers. Open one to see everything they have bought, paid and still owe, and to print a statement.</Text>
      </VStack>

      {groups.length > 0 && (
        <Banner status="warning" collapsible={false} title="Possible duplicates" description="These names look alike. If they are the same business, merge them so their memos and balances are in one place.">
          <List hasDividers edge="flush" aria-label="Possible duplicates">
            {groups.map((g) => (
              <ListItem
                key={g[0].id}
                align="start"
                label={g.map((b) => b.name).join("  ·  ")}
                description={owner ? (
                  <VStack gap={2} as="span">
                    {g.slice(1).map((other) => (
                      <HStack key={other.id} gap={3} wrap="wrap" as="span">
                        <MergeBuyers from={other} into={g[0]} />
                        <MergeBuyers from={g[0]} into={other} />
                      </HStack>
                    ))}
                  </VStack>
                ) : "Only an owner can merge buyers."}
              />
            ))}
          </List>
        </Banner>
      )}

      {error && <Banner status="error" collapsible={false} title="Could not load buyers. Please refresh the page." />}
      <BuyersBrowser rows={rows} initialQ={(sp.q ?? "").slice(0, 80)} />
    </VStack>
  );
}
