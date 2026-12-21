import type { Metadata } from "next";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Divider } from "@astryxdesign/core/Divider";
import { Link as TextLink } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Heading, Text } from "@astryxdesign/core/Text";
import { ArrowRight, Plus } from "lucide-react";
import { requireSession } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { SalesProfitChart, shortMonth } from "@/components/charts";
import { fmtDate, num, usd } from "@/lib/ledger";
import { ageTone, daysWaiting, mergeBuyers, mergeMonths, type CompanyPiece } from "@/lib/reports";
import { fetchAllRows } from "@/lib/fetch-all";

export const metadata: Metadata = { title: "Overview" };

/** Change from the previous month, in percent. Null when there is nothing to compare with. */
const change = (cur: number, prev: number | undefined) => (prev === undefined || prev === 0 ? null : ((cur - prev) / Math.abs(prev)) * 100);

/** "up 25% on Nov ’26", or nothing when there is no month before to compare with. */
function vsBefore(value: number | null, before: string | undefined) {
  if (value === null || !before) return null;
  return `${value >= 0 ? "up" : "down"} ${Math.abs(value).toFixed(0)}% on ${before}`;
}

/** A "See all" style link at the foot of a section. */
function MoreLink({ href, children }: { href: string; children: string }) {
  return (
    <TextLink href={href} type="label">
      <HStack gap={1} vAlign="center" as="span">{children}<ArrowRight className="size-4" aria-hidden /></HStack>
    </TextLink>
  );
}

/** One line of the account statement: a label on the left, the amount on the right. */
function StatementLine({ label, value, note, isTotal }: { label: string; value: string; note?: string; isTotal?: boolean }) {
  return (
    <HStack gap={4} justify="between" vAlign="end" paddingBlock={2}>
      <VStack gap={0}>
        <Text type={isTotal ? "label" : "body"} color={isTotal ? "primary" : "secondary"}>{label}</Text>
        {note && <Text type="supporting" color="secondary">{note}</Text>}
      </VStack>
      {isTotal ? (
        <Text type="large" size="3xl" weight="medium" hasTabularNumbers>{value}</Text>
      ) : (
        <Text type="large" weight="medium" hasTabularNumbers>{value}</Text>
      )}
    </HStack>
  );
}

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const session = await requireSession();
  const { denied } = await searchParams;

  if (!session.isActive) {
    return (
      <VStack gap={3} maxWidth={560}>
        <Heading level={1}>Account switched off</Heading>
        <Text color="secondary">Your account has been switched off. Ask the owner of the business to turn it back on.</Text>
      </VStack>
    );
  }

  if (!session.role) {
    return (
      <VStack gap={3} maxWidth={560}>
        <Heading level={1}>Waiting for access</Heading>
        <Text color="secondary">You can sign in, but the owner has not given you a role yet. Ask them to open Team and choose one for you, then refresh this page.</Text>
      </VStack>
    );
  }

  const role = session.role;
  const showMoney = can(role, "receivables.view");
  const showProfit = can(role, "reports.profit");
  const supabase = await createClient();
  // Everything on this page is asked for at the same time: one round trip to the database, not several.
  const [summaryRes, waitingRes, paymentsRes, monthsRes, teamRes, ledgerRes, topRes, companyRes] = await Promise.all([
    showMoney ? supabase.from("receivables_summary").select("*").maybeSingle() : null,
    showMoney ? supabase.from("buyer_receivables").select("buyer,balance_due,oldest_unpaid_on").gt("balance_due", 0).order("oldest_unpaid_on", { ascending: true, nullsFirst: false }).limit(5) : null,
    showMoney ? supabase.from("recent_payments").select("buyer,memo_no,amount,paid_on").order("paid_on", { ascending: false }).order("created_at", { ascending: false }).limit(5) : null,
    showProfit ? supabase.from("monthly_profit").select("*").not("month", "is", null).order("month", { ascending: false }).limit(12) : null,
    can(role, "team.manage") ? supabase.from("user_roles").select("user_id", { count: "exact", head: true }) : null,
    can(role, "money.send") || can(role, "money.respond") ? supabase.from("money_summary").select("pending_total,pending_count").maybeSingle() : null,   // money waiting to be accepted
    showProfit ? supabase.from("buyer_profit").select("*") : null,
    showProfit ? fetchAllRows(supabase, "company_piece_profit", "sr_no") : null,   // P-Vinere and ADORNET sales, added in like on the Profit tab
  ]);
  const companyPieces = (companyRes?.rows ?? []) as unknown as CompanyPiece[];
  const waitingMoney = num(ledgerRes?.data?.pending_count);

  const billed = num(summaryRes?.data?.total_billed);
  const paid = num(summaryRes?.data?.total_paid);
  const owed = num(summaryRes?.data?.balance_due);
  const buyersOwing = num(summaryRes?.data?.buyers_owing);
  const percentCollected = billed > 0 ? Math.min(100, Math.round((paid / billed) * 100)) : 0;
  const waiting = waitingRes?.data ?? [];
  const payments = paymentsRes?.data ?? [];
  const points = mergeMonths(monthsRes?.data ?? [], companyPieces).filter((m) => m.month).slice(0, 12).reverse()   // oldest first, so the bars read left to right in time
    .map((m) => ({ label: shortMonth(m.month), sales: m.sales, profit: m.net_profit }));
  const latest = points.at(-1);
  const before = points.at(-2);
  const topBuyers = mergeBuyers(topRes?.data ?? [], companyPieces).filter((b) => b.sales > 0).sort((a, b) => b.sales - a.sales).slice(0, 5);
  const topSales = Math.max(1, ...topBuyers.map((b) => b.sales));
  const actions = [
    can(role, "orders.edit") && { href: "/dashboard/orders/new", label: "Add order" },
    can(role, "trades.edit") && { href: "/dashboard/trading/new", label: "Add trading item" },
    can(role, "payments.record") && { href: "/dashboard/memos", label: "Record a payment" },
    can(role, "expenses.manage") && { href: "/dashboard/expenses/new", label: "Add expense" },
  ].filter((a): a is { href: string; label: string } => !!a);
  const today = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const firstName = session.fullName?.trim().split(/\s+/)[0];

  return (
    <VStack gap={6} maxWidth={1200}>
      {denied && <Banner status="error" title="You do not have permission to open that page." collapsible={false} />}

      <HStack gap={4} justify="between" vAlign="end" wrap="wrap">
        <VStack gap={1}>
          <Text type="supporting" color="secondary">{today}</Text>
          <Heading level={1} type="display-2">Welcome back{firstName && <>, <em className="text-rose-deep">{firstName}</em></>}</Heading>
        </VStack>
        {actions.length > 0 && (
          <HStack gap={2} wrap="wrap">
            {actions.map((a, i) => (
              <Button key={a.href} href={a.href} label={a.label} variant={i === 0 ? "primary" : "secondary"} icon={<Plus className="size-4" aria-hidden />} />
            ))}
          </HStack>
        )}
      </HStack>

      {waitingMoney > 0 && (
        <Banner
          status="warning"
          collapsible={false}
          title={`${waitingMoney} money ${waitingMoney === 1 ? "transfer" : "transfers"} (${usd.format(num(ledgerRes?.data?.pending_total))}) ${can(role, "money.respond") ? "waiting for you to accept" : "you sent, not yet accepted"}`}
          endContent={<Button href="/dashboard/money" label="Open Money" size="sm" />}
        />
      )}

      {(showMoney || showProfit) && (
        // On phones the order is: what is owed, who is waiting and what came in, then the month and the chart.
        // From lg the side registers move into a right-hand column beside both main cards.
        <section className="grid items-start gap-6 lg:grid-cols-3">
          {showMoney && (
            <VStack gap={6} className="min-w-0 lg:col-span-2">
            {showMoney && (
              <Card padding={6}>
                <VStack gap={4}>
                  <HStack gap={3} justify="between" vAlign="start" wrap="wrap">
                    <VStack gap={1}>
                      <Heading level={2}>Money owed to you</Heading>
                      <Text type="supporting" color="secondary">Every memo to date</Text>
                    </VStack>
                    <MoreLink href="/dashboard/receivables">Who owes me</MoreLink>
                  </HStack>
                  <VStack gap={0}>
                    <StatementLine label="Billed to buyers" value={usd.format(billed)} />
                    <Divider />
                    <StatementLine label="Collected" value={usd.format(paid)} />
                    <Divider variant="strong" />
                    <StatementLine
                      label="Still owed"
                      note={buyersOwing > 0 ? `${buyersOwing} ${buyersOwing === 1 ? "buyer" : "buyers"}` : "Nobody owes you anything"}
                      value={usd.format(owed)}
                      isTotal
                    />
                    <VStack gap={0.5} as="span" aria-hidden>
                      <Divider variant="strong" />
                      <Divider variant="strong" />
                    </VStack>
                  </VStack>
                  <ProgressBar label="Collected so far" value={percentCollected} hasValueLabel />
                </VStack>
              </Card>
            )}
            </VStack>
          )}

          <VStack gap={6} className="min-w-0 lg:col-start-3 lg:row-span-2 lg:row-start-1">
            {showMoney && (
              <Card padding={5}>
                <VStack gap={3}>
                  <VStack gap={1}>
                    <Heading level={2}>Waiting longest</Heading>
                    <Text type="supporting" color="secondary">Oldest unpaid bills first</Text>
                  </VStack>
                  {waiting.length === 0 ? (
                    <Text color="secondary">Nobody owes you anything right now.</Text>
                  ) : (
                    <List hasDividers edge="flush" density="compact">
                      {waiting.map((w) => {
                        const d = daysWaiting(w.oldest_unpaid_on);
                        const tone = ageTone(d);
                        return (
                          <ListItem
                            key={w.buyer}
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
                  <MoreLink href="/dashboard/receivables?sort=oldest">See everyone</MoreLink>
                </VStack>
              </Card>
            )}

            {showMoney && (
              <Card padding={5}>
                <VStack gap={3}>
                  <VStack gap={1}>
                    <Heading level={2}>Latest payments</Heading>
                    <Text type="supporting" color="secondary">Most recent money received</Text>
                  </VStack>
                  {payments.length === 0 ? (
                    <Text color="secondary">No payments recorded yet.</Text>
                  ) : (
                    <List hasDividers edge="flush" density="compact">
                      {payments.map((p, i) => (
                        <ListItem
                          key={i}
                          label={p.buyer}
                          description={`Memo ${p.memo_no} · ${fmtDate(p.paid_on)}`}
                          endContent={<Text type="label" hasTabularNumbers>+{usd.format(num(p.amount))}</Text>}
                        />
                      ))}
                    </List>
                  )}
                  <MoreLink href="/dashboard/memos">Open memos</MoreLink>
                </VStack>
              </Card>
            )}
          </VStack>

          <VStack gap={6} className="min-w-0 lg:col-span-2">
            {showProfit && (
              <Card padding={6}>
                <VStack gap={4}>
                  <HStack gap={3} justify="between" vAlign="start" wrap="wrap">
                    <VStack gap={1}>
                      <Heading level={2}>Sales and net profit</Heading>
                      <Text type="supporting" color="secondary">By month, the last {points.length || 12} months</Text>
                    </VStack>
                    <MoreLink href="/dashboard/profit?view=month">Full report</MoreLink>
                  </HStack>
                  {latest && (
                    <VStack gap={0}>
                      <StatementLine label={`Sales in ${latest.label}`} note={vsBefore(change(latest.sales, before?.sales), before?.label) ?? undefined} value={usd.format(latest.sales)} />
                      <Divider />
                      <StatementLine label={`Net profit in ${latest.label}, after expenses`} note={vsBefore(change(latest.profit, before?.profit), before?.label) ?? undefined} value={usd.format(latest.profit)} />
                      <Divider />
                    </VStack>
                  )}
                  <SalesProfitChart data={points} label="Sales and net profit by month" />
                </VStack>
              </Card>
            )}

            {showProfit && (
              <Card padding={6}>
                <VStack gap={3}>
                  <VStack gap={1}>
                    <Heading level={2}>Top buyers</Heading>
                    <Text type="supporting" color="secondary">The five biggest by sales</Text>
                  </VStack>
                  {topBuyers.length === 0 ? (
                    <Text color="secondary">No sales yet.</Text>
                  ) : (
                    <List edge="flush" density="compact">
                      {topBuyers.map((b) => (
                        <ListItem
                          key={b.buyer_id}
                          label={
                            <HStack gap={3} justify="between" as="span">
                              <Text type="label" maxLines={1}>{b.buyer}</Text>
                              <Text type="label" hasTabularNumbers>{usd.format(b.sales)}</Text>
                            </HStack>
                          }
                          description={
                            <VStack gap={1} as="span">
                              <ProgressBar label={`${b.buyer}: share of the top buyer's sales`} isLabelHidden value={(b.sales / topSales) * 100} variant="accent" />
                              <Text type="supporting" color="secondary">Profit {usd.format(b.profit)}</Text>
                            </VStack>
                          }
                        />
                      ))}
                    </List>
                  )}
                  <MoreLink href="/dashboard/buyers">All buyers</MoreLink>
                </VStack>
              </Card>
            )}
          </VStack>
        </section>
      )}

      {!showMoney && !showProfit && (
        <Card padding={6} maxWidth={640}>
          <VStack gap={3}>
            <Heading level={2}>Your pages</Heading>
            <List hasDividers edge="flush">
              {[
                can(role, "orders.view") && role === "pv_staff" && { href: "/dashboard/pvinere", label: "P-Vinere", text: "Your pieces, what has sold and what is still in stock" },
                can(role, "orders.view") && role === "pv_staff" && { href: "/dashboard/out", label: "Out with customers", text: "Pieces a buyer has taken to show or try" },
                can(role, "pvexpenses.manage") && { href: "/dashboard/pv-expenses", label: "My expenses", text: "Record what you spend for P-Vinere" },
              ]
                .filter((l): l is { href: string; label: string; text: string } => !!l)
                .map((l) => (
                  <ListItem key={l.href} href={l.href} label={l.label} description={l.text} endContent={<ArrowRight className="size-4" aria-hidden />} />
                ))}
            </List>
          </VStack>
        </Card>
      )}

      {teamRes && (
        <Text type="supporting" color="secondary">
          {teamRes.count ?? 0} {teamRes.count === 1 ? "person has" : "people have"} a role in Vinere. <TextLink href="/dashboard/team" hasUnderline>Manage team</TextLink>
        </Text>
      )}
    </VStack>
  );
}
