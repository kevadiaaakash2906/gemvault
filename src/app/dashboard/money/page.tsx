import type { Metadata } from "next";
import { Banner } from "@astryxdesign/core/Banner";
import { Card } from "@astryxdesign/core/Card";
import { List, ListItem } from "@astryxdesign/core/List";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Heading, Text } from "@astryxdesign/core/Text";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { PAGE_SIZE, fmtDate, num, parsePage, pickSort, usd } from "@/lib/ledger";
import { HISTORY_FILTERS, MONEY_STATUS_LABEL, isMoneyStatus } from "@/lib/money";
import { ArrowRight } from "lucide-react";
import { KpiStrip, type Kpi } from "@/components/kpi";
import { HistoryFilter, HistoryPages } from "./history-controls";
import { MoneyActions } from "@/components/money-actions";
import { MoneySendForm } from "@/components/money-send-form";

export const metadata: Metadata = { title: "Money" };
const FILTER_LABEL = { all: "All", accepted: "Logged", rejected: "Rejected", cancelled: "Cancelled", reversed: "Reversed" } as const;
type Row = Record<string, unknown>;

const DOT = { pending: "warning", accepted: "success", rejected: "error", cancelled: "neutral", reversed: "error" } as const;

/** Transfers as a register: who sent to whom, when, the amount and its state, with the actions the viewer may take. */
function TransferList({ items, userId, isOwner, label }: { items: Row[]; userId: string; isOwner: boolean; label: string }) {
  return (
    <Card padding={0}>
      <List hasDividers edge="padded" aria-label={label}>
        {items.map((r) => {
          const st = isMoneyStatus(r.status) ? r.status : "pending";
          const mine = r.to_user === userId ? "receiver" : r.from_user === userId ? "sender" : "other";
          return (
            <ListItem
              key={String(r.id)}
              align="start"
              label={
                <HStack gap={1.5} vAlign="center" as="span">
                  <Text type="label">{String(r.from_name)}</Text>
                  <ArrowRight className="size-4 text-ax-text-secondary" aria-label="to" />
                  <Text type="label">{String(r.to_name)}</Text>
                </HStack>
              }
              description={
                <VStack gap={1.5} as="span">
                  <Text type="supporting" color="secondary">Transfer #{String(r.seq)} · sent {fmtDate(String(r.sent_on))}{st === "accepted" && r.accepted_at ? ` · logged ${fmtDate(String(r.accepted_at).slice(0, 10))}` : ""}</Text>
                  {typeof r.note === "string" && r.note && <Text type="supporting">Note: {r.note}</Text>}
                  {typeof r.resolved_note === "string" && r.resolved_note && <Text type="supporting" color="secondary">Reason: {r.resolved_note}</Text>}
                  <MoneyActions id={String(r.id)} status={st} isReceiver={mine === "receiver"} isSender={mine === "sender"} isOwner={isOwner} />
                </VStack>
              }
              endContent={
                <VStack gap={1} hAlign="end" as="span">
                  <Text type="large" weight="medium" hasTabularNumbers>{usd.format(num(r.amount))}</Text>
                  <HStack gap={1.5} vAlign="center" as="span">
                    <StatusDot variant={DOT[st]} label={MONEY_STATUS_LABEL[st]} />
                    <Text type="supporting">{MONEY_STATUS_LABEL[st]}</Text>
                  </HStack>
                </VStack>
              }
            />
          );
        })}
      </List>
    </Card>
  );
}

export default async function MoneyPage({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  const session = await requirePermission("money.view");
  const role = session.role;
  const sp = await searchParams;
  const status = pickSort(sp.status, HISTORY_FILTERS, "all");
  const page = parsePage(sp.page);
  const supabase = await createClient();
  const from = (page - 1) * PAGE_SIZE;
  const isSeller = can(role, "money.send");
  const isStaff = can(role, "money.respond");
  const isOwner = can(role, "money.reverse");

  let history = supabase.from("money_transfers").select("*", { count: "exact" }).neq("status", "pending");
  if (status !== "all") history = history.eq("status", status);
  const [summaryRes, pendingRes, historyRes, balanceRes, recipientRes] = await Promise.all([
    supabase.from("money_summary").select("*").maybeSingle(),
    supabase.from("money_transfers").select("*").eq("status", "pending").order("created_at", { ascending: false }).limit(100),
    history.order("created_at", { ascending: false }).range(from, from + PAGE_SIZE - 1),
    supabase.from("money_balances").select("*").order("logged_total", { ascending: false }),
    isSeller ? supabase.rpc("money_recipients") : null,
  ]);
  const s = summaryRes.data;
  const pending: Row[] = pendingRes.data ?? [];
  const rows: Row[] = historyRes.data ?? [];
  const balances: Row[] = balanceRes.data ?? [];
  const total = historyRes.count ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const failed = !!(summaryRes.error || pendingRes.error || historyRes.error);

  const cards: Kpi[] = isStaff
    ? [{ label: "Received and logged", value: usd.format(num(s?.logged_total)), sub: `${num(s?.logged_count)} accepted ${num(s?.logged_count) === 1 ? "transfer" : "transfers"}` },
       { label: "Waiting for you", value: usd.format(num(s?.pending_total)), sub: `${num(s?.pending_count)} to accept or reject`, tone: num(s?.pending_count) > 0 ? "warn" : undefined }]
    : [{ label: isOwner ? "Logged in total" : "Sent and logged", value: usd.format(num(s?.logged_total)), sub: `${num(s?.logged_count)} accepted ${num(s?.logged_count) === 1 ? "transfer" : "transfers"}` },
       { label: "Waiting to be accepted", value: usd.format(num(s?.pending_total)), sub: `${num(s?.pending_count)} not logged yet`, tone: num(s?.pending_count) > 0 ? "warn" : undefined }];
  const intro = isSeller ? "Record money you have sent to a staff member. It is logged only after they accept it."
    : isStaff ? "Money sent to you appears here. Accept it once you have received it, and only then is it logged."
    : "Every transfer between sellers and staff. Only accepted transfers count as logged.";

  return (
    <VStack gap={6} maxWidth={896}>
      <VStack gap={1}>
        <Heading level={1} type="display-2">Money</Heading>
        <Text color="secondary">{intro}</Text>
      </VStack>
      {failed && <Banner status="error" collapsible={false} title="Could not load the money ledger. Please refresh the page." />}
      <KpiStrip cards={cards} label="Money summary" />

      {isSeller && <MoneySendForm recipients={(recipientRes?.data ?? []) as { user_id: string; name: string }[]} />}

      <VStack gap={3}>
        <VStack gap={1}>
          <Heading level={2}>{isStaff ? "Waiting for you" : "Waiting to be accepted"}</Heading>
          <Text type="supporting" color="secondary">{isStaff ? "Check your account, then accept or reject each one. Only accepted money is logged." : "Each one is logged only once the person it was sent to accepts it."}</Text>
        </VStack>
        {pending.length > 0
          ? <TransferList items={pending} userId={session.userId} isOwner={isOwner} label="Waiting transfers" />
          : <Card padding={5}><Text color="secondary">{isStaff ? "Nothing is waiting for you." : "Nothing is waiting. Every transfer has been answered."}</Text></Card>}
      </VStack>

      {balances.length > 0 && (
        <VStack gap={3}>
          <Heading level={2}>Totals by person</Heading>
          <Card padding={0}>
            <VStack className="hidden lg:flex">
            <Table density="compact" aria-label="Money logged between people">
              <TableHeader>
                <TableRow isHeaderRow>
                  <TableHeaderCell scope="col">From</TableHeaderCell>
                  <TableHeaderCell scope="col">To</TableHeaderCell>
                  <TableHeaderCell scope="col"><HStack justify="end">Logged</HStack></TableHeaderCell>
                  <TableHeaderCell scope="col"><HStack justify="end">Waiting</HStack></TableHeaderCell>
                  <TableHeaderCell scope="col">Last logged</TableHeaderCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {balances.map((b) => (
                  <TableRow key={`${b.from_user}-${b.to_user}`}>
                    <TableCell><Text type="label">{String(b.from_name)}</Text></TableCell>
                    <TableCell><Text>{String(b.to_name)}</Text></TableCell>
                    <TableCell><HStack justify="end"><Text type="label" hasTabularNumbers>{usd.format(num(b.logged_total))}</Text></HStack></TableCell>
                    <TableCell><HStack justify="end"><Text hasTabularNumbers color={num(b.pending_total) > 0 ? "primary" : "secondary"}>{num(b.pending_total) > 0 ? usd.format(num(b.pending_total)) : "—"}</Text></HStack></TableCell>
                    <TableCell><Text type="supporting" color="secondary">{b.last_logged_at ? fmtDate(String(b.last_logged_at).slice(0, 10)) : "—"}</Text></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </VStack>
            <VStack className="lg:hidden">
              <List hasDividers edge="padded" aria-label="Money logged between people">
                {balances.map((b) => (
                  <ListItem
                    key={`${b.from_user}-${b.to_user}`}
                    label={`${String(b.from_name)} to ${String(b.to_name)}`}
                    description={`${num(b.pending_total) > 0 ? `${usd.format(num(b.pending_total))} waiting · ` : ""}${b.last_logged_at ? `last logged ${fmtDate(String(b.last_logged_at).slice(0, 10))}` : "nothing logged yet"}`}
                    endContent={<Text type="label" hasTabularNumbers>{usd.format(num(b.logged_total))}</Text>}
                  />
                ))}
              </List>
            </VStack>
          </Card>
        </VStack>
      )}

      <VStack gap={3}>
        <HStack gap={3} justify="between" vAlign="center" wrap="wrap">
          <VStack gap={1}>
            <Heading level={2}>History</Heading>
            <Text type="supporting" color="secondary">Answered transfers. Logged ones count in the totals; rejected, cancelled and reversed ones do not.</Text>
          </VStack>
          <HistoryFilter status={status} options={HISTORY_FILTERS.map((f) => ({ value: f, label: FILTER_LABEL[f] }))} />
        </HStack>
        {rows.length > 0
          ? <TransferList items={rows} userId={session.userId} isOwner={isOwner} label="Transfer history" />
          : <Card padding={5}><Text color="secondary">{status === "all" ? "Nothing here yet." : "Nothing with that status."}</Text></Card>}
        {pages > 1 && <HistoryPages status={status} page={page} pages={pages} />}
      </VStack>
    </VStack>
  );
}
