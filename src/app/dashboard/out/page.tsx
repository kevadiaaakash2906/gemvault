import type { Metadata } from "next";
import { Banner } from "@astryxdesign/core/Banner";
import { Card } from "@astryxdesign/core/Card";
import { Divider } from "@astryxdesign/core/Divider";
import { List, ListItem } from "@astryxdesign/core/List";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Heading, Text } from "@astryxdesign/core/Text";
import { PageHeader } from "@/components/page-header";
import { requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fmtDate, num, usd } from "@/lib/ledger";
import { daysWaiting } from "@/lib/reports";
import { PieceStateTag } from "@/components/piece-state";

export const metadata: Metadata = { title: "Out with customers" };

type Row = { kind: string; piece_id: string; sr_no: number; label: string; held_by: string; memo_no: string | null; held_since: string; note: string | null; cost: number | null };

export default async function OutWithCustomersPage() {
  await requirePermission("orders.view");
  const supabase = await createClient();
  const { data, error } = await supabase.from("held_pieces").select("kind,piece_id,sr_no,label,held_by,memo_no,held_since,note,cost").order("held_since").limit(2000);
  const rows = (data ?? []) as Row[];
  const groups = new Map<string, { name: string; list: Row[] }>();
  for (const r of rows) {
    const key = r.held_by.trim().toLowerCase();
    const g = groups.get(key) ?? { name: r.held_by, list: [] };
    g.list.push(r);
    groups.set(key, g);
  }

  const pieces = (n: number) => `${n} ${n === 1 ? "piece" : "pieces"}`;

  return (
    <VStack gap={5} className="max-w-5xl">
      <PageHeader
        title="Out with customers"
        description="Orders and trading items a customer has but has not bought. They are not sales, so they are not in revenue, profit or Who owes me, and they still count as stock. Each is billed only when it is sold."
      />
      {error && <Banner status="error" collapsible={false} title="Could not load this list. If you have not yet run the database update 20261205000016_holds_memo_trades.sql, run it first." />}
      {!error && rows.length === 0 && (
        <Card padding={6}><Text color="secondary">Nothing is out. To mark a piece, open an unsold order or trading item and use “Out with a customer”.</Text></Card>
      )}
      {[...groups.values()].map(({ name, list }, i) => {
        const cost = list.reduce((n, r) => n + num(r.cost), 0);
        const id = `out-${i}`;
        return (
          <Card key={name.toLowerCase()} padding={5}>
            <VStack gap={3} as="section" aria-labelledby={id}>
              <HStack gap={3} justify="between" vAlign="end" wrap="wrap">
                <HStack gap={2} vAlign="center" wrap="wrap"><Heading level={2} id={id}>{name}</Heading><PieceStateTag state="out" /></HStack>
                <Text type="supporting" color="secondary" hasTabularNumbers>{pieces(list.length)}{cost > 0 ? ` · cost ${usd.format(cost)}` : ""}</Text>
              </HStack>
              <Divider />
              <List hasDividers edge="outset" density="compact" aria-label={`Pieces with ${name}`}>
                {list.map((r) => {
                  const days = daysWaiting(r.held_since) ?? 0;
                  return (
                    <ListItem
                      key={`${r.kind}-${r.piece_id}`}
                      href={`/dashboard/${r.kind === "Order" ? "orders" : "trading"}/${r.piece_id}`}
                      label={`${r.kind} ${r.sr_no} · ${r.label}`}
                      description={[r.memo_no ? `Memo ${r.memo_no}` : null, r.note].filter(Boolean).join(" · ") || undefined}
                      endContent={
                        <VStack gap={0} hAlign="end">
                          <Text type="supporting" hasTabularNumbers>{days} {days === 1 ? "day" : "days"}</Text>
                          <Text type="supporting" color="secondary">since {fmtDate(r.held_since)}</Text>
                        </VStack>
                      }
                    />
                  );
                })}
              </List>
            </VStack>
          </Card>
        );
      })}
    </VStack>
  );
}
