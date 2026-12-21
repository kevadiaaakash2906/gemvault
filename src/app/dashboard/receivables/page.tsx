import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fetchAllRows } from "@/lib/fetch-all";
import { fmtDate, num, parsePage, pickSort, usd } from "@/lib/ledger";
import { ageTone, daysWaiting } from "@/lib/reports";
import { List, ListItem } from "@astryxdesign/core/List";
import { Banner } from "@astryxdesign/core/Banner";
import { VStack } from "@astryxdesign/core/Stack";
import { Heading, Text } from "@astryxdesign/core/Text";
import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/Stack";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { MoneyStatement } from "@/components/statement";
import { ReceivablesBrowser, type ReceivableRow } from "@/components/receivables-browser";

export const metadata: Metadata = { title: "Who owes me" };
const SORTS = ["balance", "oldest", "buyer"] as const;

export default async function ReceivablesPage({ searchParams }: { searchParams: Promise<{ q?: string; show?: string; sort?: string; page?: string }> }) {
  await requirePermission("receivables.view");
  const sp = await searchParams;
  const supabase = await createClient();
  const [list, { data: totals }] = await Promise.all([
    fetchAllRows(supabase, "buyer_receivables", "buyer", true),
    Promise.resolve(supabase.from("receivables_summary").select("*").maybeSingle()),
  ]);
  // The five buyers whose oldest unpaid bill has waited longest, for the register beside the statement.
  const waitingLongest = (list.rows as unknown as ReceivableRow[])
    .filter((r) => num(r.balance_due) > 0 && r.oldest_unpaid_on)
    .sort((a, b) => String(a.oldest_unpaid_on).localeCompare(String(b.oldest_unpaid_on)))
    .slice(0, 5);

  return (
    <VStack gap={5}>
      <VStack gap={1}>
        <Heading level={1} type="display-2">Who owes me</Heading>
        <Text color="secondary">Each buyer&apos;s total billed, total paid and balance due, and how long their oldest unpaid bill has been waiting.</Text>
      </VStack>
      <section className="grid items-start gap-6 lg:grid-cols-3">
        <Card padding={6} className="lg:col-span-2">
          <MoneyStatement billed={num(totals?.total_billed)} paid={num(totals?.total_paid)} owed={num(totals?.balance_due)} buyersOwing={num(totals?.buyers_owing)} />
        </Card>
        <Card padding={5}>
          <VStack gap={3}>
            <VStack gap={1}>
              <Heading level={2}>Waiting longest</Heading>
              <Text type="supporting" color="secondary">Oldest unpaid bills first</Text>
            </VStack>
            {waitingLongest.length === 0 ? (
              <Text color="secondary">Nobody owes you anything right now.</Text>
            ) : (
              <List hasDividers edge="flush" density="compact">
                {waitingLongest.map((w) => {
                  const d = daysWaiting(w.oldest_unpaid_on);
                  const tone = ageTone(d);
                  return (
                    <ListItem
                      key={w.buyer_id}
                      href={`/dashboard/memos?q=${encodeURIComponent(w.buyer)}`}
                      startContent={
                        <VStack gap={0} hAlign="center" width={44} as="span">
                          <Text type="label" weight="semibold" hasTabularNumbers>{d ?? "–"}</Text>
                          <Text type="supporting" color="secondary">days</Text>
                        </VStack>
                      }
                      label={w.buyer}
                      description={
                        <HStack gap={1.5} vAlign="center" as="span">
                          {tone !== "ok" && <StatusDot variant={tone === "red" ? "error" : "warning"} label={tone === "red" ? "Long overdue" : "Overdue"} />}
                          <Text type="supporting" color="secondary" maxLines={1}>Since {fmtDate(w.oldest_unpaid_on)}</Text>
                        </HStack>
                      }
                      endContent={<Text type="label" hasTabularNumbers>{usd.format(num(w.balance_due))}</Text>}
                    />
                  );
                })}
              </List>
            )}
          </VStack>
        </Card>
      </section>
      {list.failed && <Banner status="error" collapsible={false} title="Could not load buyers. Please refresh the page." />}
      <ReceivablesBrowser rows={list.rows as unknown as ReceivableRow[]}
        initial={{ q: (sp.q ?? "").slice(0, 80), show: sp.show === "all" ? "all" : "owing", sort: pickSort(sp.sort, SORTS, "balance"), page: parsePage(sp.page) }} />
    </VStack>
  );
}
