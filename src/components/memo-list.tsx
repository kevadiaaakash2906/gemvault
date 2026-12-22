"use client";

import { Fragment, useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button as AxButton } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Heading, Text } from "@astryxdesign/core/Text";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Pagination } from "@astryxdesign/core/Pagination";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Switch } from "@astryxdesign/core/Switch";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { TextInput } from "@astryxdesign/core/TextInput";
import { recordPayment } from "@/app/actions/ledger";
import { Button, Field, Notice } from "@/components/ui";
import { KpiStrip, type Kpi } from "@/components/kpi";
import { useToast } from "@/components/toast";
import { PAGE_SIZE, buildQuery, fmtDate, num, usd } from "@/lib/ledger";
import { ageTone, daysWaiting, waitingLabel } from "@/lib/reports";
import { PieceStateTag } from "@/components/piece-state";

export type MemoRow = {
  id: string; memo_no: string; buyer: string; buyer_id: string; created_at: string; pieces: number;
  total_bill: number; total_paid: number; balance: number; payment_status: string; billed_on: string | null; out_count: number; search_text: string;
};
export type Tab = "all" | "unpaid" | "partial" | "paid" | "out";
export type Sort = "newest" | "oldest" | "balance";
export type Initial = { q: string; tab: Tab; sort: Sort; group: boolean; page: number };

export const TABS: Tab[] = ["all", "unpaid", "partial", "paid", "out"];
export const SORTS: Sort[] = ["newest", "oldest", "balance"];
const TAB_LABEL: Record<Tab, string> = { all: "All", unpaid: "Needs payment", partial: "Part paid", paid: "Paid", out: "Out" };
const SORT_LABEL: Record<Sort, string> = { newest: "Newest first", oldest: "Longest waiting", balance: "Biggest balance" };
const TAB_STATUS = { unpaid: "Unpaid", partial: "Partial", paid: "Paid" } as const;

const open = (r: MemoRow) => num(r.balance) > 0.004;
const inTab = (r: MemoRow, tab: Tab) => tab === "all" || (tab === "out" ? r.out_count > 0 : r.payment_status === TAB_STATUS[tab]);
const waitKey = (r: MemoRow) => (open(r) && r.billed_on ? r.billed_on : "9999-12-31");
const CMP: Record<Sort, (a: MemoRow, b: MemoRow) => number> = {
  newest: (a, b) => b.created_at.localeCompare(a.created_at),
  balance: (a, b) => num(b.balance) - num(a.balance) || b.created_at.localeCompare(a.created_at),
  oldest: (a, b) => waitKey(a).localeCompare(waitKey(b)) || a.created_at.localeCompare(b.created_at),
};

function statusText(r: MemoRow) {
  if (r.payment_status === "Not Sold") return r.out_count > 0 ? "Out" : "Empty";
  return r.out_count > 0 ? `${r.payment_status} · ${r.out_count} out` : r.payment_status;
}

/** The memo's payment state as a coloured dot and its word (dots, not badges: badges are kept for counts). */
function Status({ r }: { r: MemoRow }) {
  const text = statusText(r);
  const variant = text.startsWith("Paid") ? "success" : text.startsWith("Partial") ? "warning" : text.startsWith("Unpaid") ? "error" : "neutral";
  const d = open(r) ? daysWaiting(r.billed_on) : null;
  const tone = ageTone(d);
  return (
    <VStack gap={0.5}>
      <HStack gap={1.5} vAlign="center">
        {text === "Out" ? <PieceStateTag state="out" /> : <><StatusDot variant={variant} label={text} /><Text type="label">{text}</Text></>}
      </HStack>
      {d !== null && (
        <Text type="supporting" color={tone === "ok" ? "secondary" : "primary"} weight={tone === "ok" ? undefined : "semibold"}>
          {d === 0 ? "Billed today" : `Waiting ${waitingLabel(d)}`}
        </Text>
      )}
    </VStack>
  );
}

function piecesText(r: MemoRow) {
  if (r.pieces === 0 && r.out_count > 0) return `${r.out_count} ${r.out_count === 1 ? "piece" : "pieces"} out, not billed`;
  return `${r.pieces} ${r.pieces === 1 ? "piece" : "pieces"}${r.out_count > 0 ? ` · ${r.out_count} out` : ""}`;
}

function Paid({ r }: { r: MemoRow }) {
  if (num(r.total_bill) <= 0) return <Text color="secondary" aria-label="Nothing billed yet">—</Text>;
  return (
    <VStack gap={1}>
      <ProgressBar label={`Memo ${r.memo_no} paid`} isLabelHidden value={Math.min(100, (num(r.total_paid) / num(r.total_bill)) * 100)} />
      <Text type="supporting" color="secondary" hasTabularNumbers>{usd.format(num(r.total_paid))} of {usd.format(num(r.total_bill))}</Text>
    </VStack>
  );
}

/** Record a payment without leaving the list. */
function QuickPay({ memoId, memoNo, balance, onDone }: { memoId: string; memoNo: string; balance: number; onDone: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const [amount, setAmount] = useState(balance.toFixed(2));
  const [paidOn, setPaidOn] = useState(() => new Date().toISOString().slice(0, 10));
  const [key] = useState(() => crypto.randomUUID());
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setError(undefined);
        start(async () => {
          const r = await recordPayment({ memoId, amount, paidOn, key });
          if (r.error) { setError(r.error); return; }
          toast.success(r.success ?? "Payment recorded.");
          onDone();
          router.refresh();
        });
      }}
      className="fade-in space-y-3 bg-ax-muted p-4"
      autoComplete="off"
    >
      <Text>Payment on memo <strong>{memoNo}</strong>. Balance due <strong>{usd.format(balance)}</strong>.</Text>
      <section className="grid gap-3 sm:grid-cols-4 sm:items-end">
        <Field id={`qp-amount-${memoId}`} label="Amount (US$)" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} required />
        <Field id={`qp-date-${memoId}`} label="Date paid" type="date" value={paidOn} onChange={(e) => setPaidOn(e.target.value)} required />
        <Button type="button" variant="ghost" onClick={() => setAmount(balance.toFixed(2))}>Full balance</Button>
        <Button type="submit" loading={pending}>Save payment</Button>
      </section>
      {error && <Notice tone="error">{error}</Notice>}
    </form>
  );
}

export function MemoList({ rows, canPay, initial }: { rows: MemoRow[]; canPay: boolean; initial: Initial }) {
  const [q, setQ] = useState(initial.q);
  const [tab, setTab] = useState<Tab>(initial.tab);
  const [sort, setSort] = useState<Sort>(initial.sort);
  const [group, setGroup] = useState(initial.group);
  const [page, setPage] = useState(initial.page);
  const [payingId, setPayingId] = useState<string | null>(null);

  const searched = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return rows.filter((r) => words.every((w) => r.search_text.includes(w)));
  }, [rows, q]);
  const counts = useMemo(() => Object.fromEntries(TABS.map((t) => [t, searched.filter((r) => inTab(r, t)).length])) as Record<Tab, number>, [searched]);
  const list = useMemo(() => searched.filter((r) => inTab(r, tab)).sort(CMP[sort]), [searched, tab, sort]);

  // Summary of the whole ledger (not changed by search or the status filter).
  const summary = useMemo(() => {
    const openRows = rows.filter(open);
    const longest = openRows.reduce<number | null>((m, r) => { const d = daysWaiting(r.billed_on); return d === null ? m : Math.max(m ?? 0, d); }, null);
    return {
      owed: openRows.reduce((n, r) => n + num(r.balance), 0), openCount: openRows.length, longest,
      outPieces: rows.reduce((n, r) => n + r.out_count, 0), outMemos: rows.filter((r) => r.out_count > 0).length,
    };
  }, [rows]);
  const cards: Kpi[] = [
    { label: "Still owed", value: usd.format(summary.owed), sub: "across all open memos" },
    { label: "Open memos", value: String(summary.openCount), sub: "with a balance due" },
    { label: "Longest wait", value: waitingLabel(summary.longest), sub: "oldest unpaid bill", tone: summary.longest === null ? undefined : ageTone(summary.longest) === "red" ? "bad" : ageTone(summary.longest) === "amber" ? "warn" : undefined },
    { label: "Pieces out", value: String(summary.outPieces), sub: `on ${summary.outMemos} ${summary.outMemos === 1 ? "memo" : "memos"}, not billed` },
  ];

  type Unit = { key: string; buyerId: string | null; buyer: string; items: MemoRow[] };
  const units: Unit[] = useMemo(() => {
    if (!group) return list.map((r) => ({ key: r.id, buyerId: null, buyer: r.buyer, items: [r] }));
    const map = new Map<string, Unit>();
    for (const r of list) {
      const g = map.get(r.buyer_id) ?? { key: r.buyer_id, buyerId: r.buyer_id, buyer: r.buyer, items: [] };
      g.items.push(r);
      map.set(r.buyer_id, g);
    }
    return [...map.values()];
  }, [list, group]);

  const pages = Math.max(1, Math.ceil(units.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = units.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const anyFilter = !!(q.trim() || tab !== "all");

  useEffect(() => {
    const qs = buildQuery({ q: q.trim() || undefined, tab: tab !== "all" ? tab : undefined, sort: sort !== "newest" ? sort : undefined, group: group ? "1" : undefined, page: current > 1 ? String(current) : undefined });
    window.history.replaceState(null, "", `/dashboard/memos${qs}`);
  }, [q, tab, sort, group, current]);

  const change = (fn: () => void) => { fn(); setPage(1); };
  const payButton = (r: MemoRow) => canPay && open(r) && (
    <AxButton size="sm" label={payingId === r.id ? "Close" : "Record payment"} onClick={() => setPayingId(payingId === r.id ? null : r.id)} aria-expanded={payingId === r.id} />
  );

  /** Desktop: one Astryx table per group (or one for the whole list). A payment form opens as a row under its memo. */
  const table = (items: MemoRow[], inGroup: boolean, label: string) => (
    <Table density="compact" hasHover aria-label={label}>
      <TableHeader>
        <TableRow isHeaderRow>
          <TableHeaderCell scope="col">Memo</TableHeaderCell>
          <TableHeaderCell scope="col">{inGroup ? "Pieces" : "Buyer"}</TableHeaderCell>
          <TableHeaderCell scope="col">Paid</TableHeaderCell>
          <TableHeaderCell scope="col"><HStack justify="end">Balance</HStack></TableHeaderCell>
          <TableHeaderCell scope="col">Status</TableHeaderCell>
          <TableHeaderCell scope="col"><span className="sr-only">Actions</span></TableHeaderCell>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((r) => (
          <Fragment key={r.id}>
            <TableRow>
              <TableCell>
                <VStack gap={0}>
                  <Link href={`/dashboard/memos/${r.id}`} type="label" weight="semibold">{r.memo_no}</Link>
                  <Text type="supporting" color="secondary">{fmtDate(String(r.created_at).slice(0, 10))}</Text>
                </VStack>
              </TableCell>
              <TableCell>
                <VStack gap={0}>
                  {!inGroup && <Text type="label" maxLines={1}>{r.buyer}</Text>}
                  <Text type="supporting" color="secondary">{piecesText(r)}</Text>
                </VStack>
              </TableCell>
              <TableCell><Paid r={r} /></TableCell>
              <TableCell>
                <HStack justify="end">
                  <Text type="label" hasTabularNumbers color={open(r) ? "primary" : "secondary"}>{usd.format(num(r.balance))}</Text>
                </HStack>
              </TableCell>
              <TableCell><Status r={r} /></TableCell>
              <TableCell>
                <HStack gap={2} justify="end">{payButton(r)}</HStack>
              </TableCell>
            </TableRow>
            {payingId === r.id && (
              <TableRow>
                <TableCell colSpan={6}><QuickPay memoId={r.id} memoNo={r.memo_no} balance={num(r.balance)} onDone={() => setPayingId(null)} /></TableCell>
              </TableRow>
            )}
          </Fragment>
        ))}
      </TableBody>
    </Table>
  );

  /** Phones: the same memos as a divided list; the payment form opens under its memo. */
  const phoneList = (items: MemoRow[], inGroup: boolean, label: string) => (
    <List hasDividers edge="padded" aria-label={label}>
      {items.map((r) => (
        <Fragment key={r.id}>
          <ListItem
            href={`/dashboard/memos/${r.id}`}
            align="start"
            label={inGroup ? r.memo_no : `${r.memo_no} · ${r.buyer}`}
            description={
              <VStack gap={1.5} as="span">
                <Text type="supporting" color="secondary">{piecesText(r)} · {fmtDate(String(r.created_at).slice(0, 10))}</Text>
                <Status r={r} />
              </VStack>
            }
            endContent={<Text type="label" hasTabularNumbers color={open(r) ? "primary" : "secondary"}>{usd.format(num(r.balance))}</Text>}
          />
          {canPay && open(r) && (
            <li className="list-none space-y-3 px-2 pb-3">
              {payButton(r)}
              {payingId === r.id && <QuickPay memoId={r.id} memoNo={r.memo_no} balance={num(r.balance)} onDone={() => setPayingId(null)} />}
            </li>
          )}
        </Fragment>
      ))}
    </List>
  );

  const both = (items: MemoRow[], inGroup: boolean, label: string) => (
    <>
      <section className="hidden lg:block">{table(items, inGroup, label)}</section>
      <section className="lg:hidden">{phoneList(items, inGroup, label)}</section>
    </>
  );

  return (
    <>
      <KpiStrip cards={cards} label="Memo summary" />

      <Card padding={4}>
        <form role="search" onSubmit={(e) => e.preventDefault()}>
          <VStack gap={4}>
            <section className="grid gap-3 sm:grid-cols-3 sm:items-end">
              <VStack className="sm:col-span-2">
                <TextInput type="search" label="Search" placeholder="Memo number, buyer, style or item" value={q} hasClear onChange={(v) => change(() => setQ(v))} />
              </VStack>
              <Selector label="Sort by" value={sort} options={SORTS.map((s) => ({ value: s, label: SORT_LABEL[s] }))} onChange={(v) => v && change(() => setSort(v as Sort))} />
            </section>
            <HStack gap={4} justify="between" vAlign="center" wrap="wrap">
              {/* Wide screens: every status in one row. Phones: the same choice as a dropdown, so the labels stay readable. */}
              <VStack className="hidden lg:flex">
                <SegmentedControl label="Memo status" value={tab} onChange={(v) => change(() => setTab(v as Tab))}>
                  {TABS.map((t) => <SegmentedControlItem key={t} value={t} label={`${TAB_LABEL[t]} ${counts[t]}`} />)}
                </SegmentedControl>
              </VStack>
              <VStack className="w-full lg:hidden">
                <Selector label="Status" value={tab} options={TABS.map((t) => ({ value: t, label: `${TAB_LABEL[t]} (${counts[t]})` }))} onChange={(v) => v && change(() => setTab(v as Tab))} />
              </VStack>
              <HStack gap={3} vAlign="center">
                <Switch label="Group by buyer" value={group} onChange={(v) => change(() => setGroup(v))} />
                {anyFilter && <AxButton variant="ghost" size="sm" label="Clear filters" onClick={() => change(() => { setQ(""); setTab("all"); })} />}
              </HStack>
            </HStack>
          </VStack>
        </form>
      </Card>

      <Text type="supporting" color="secondary" role="status" aria-live="polite">
        {list.length === rows.length ? `${rows.length} ${rows.length === 1 ? "memo" : "memos"}` : `Showing ${list.length} of ${rows.length} memos`}
      </Text>

      {visible.length === 0 && (
        <Card padding={8}>
          <Text color="secondary" justify="center" display="block">
            {rows.length === 0 ? "No memos yet. A memo appears when you record a sale or put a piece out with a customer." : "No memos match. Try another search or status."}
          </Text>
        </Card>
      )}

      {visible.length > 0 && !group && <Card padding={0}>{both(visible.map((u) => u.items[0]), false, "Memos")}</Card>}

      {visible.length > 0 && group && (
        <VStack gap={4} role="list" aria-label="Memos by buyer">
          {visible.map((u) => (
            <Card key={u.key} padding={0} role="listitem">
              <HStack gap={2} justify="between" vAlign="center" wrap="wrap" paddingInline={4} paddingBlock={3}>
                <Heading level={2}><Link href={`/dashboard/buyers/${u.buyerId}`} type="inherit" color="inherit">{u.buyer}</Link></Heading>
                <Text type="supporting" color="secondary">
                  {u.items.length} {u.items.length === 1 ? "memo" : "memos"} · owes <Text type="label" hasTabularNumbers>{usd.format(u.items.reduce((n, r) => n + num(r.balance), 0))}</Text>
                </Text>
              </HStack>
              {both(u.items, true, `Memos of ${u.buyer}`)}
            </Card>
          ))}
        </VStack>
      )}

      {pages > 1 && (
        <HStack gap={3} justify="between" vAlign="center" wrap="wrap">
          <Text type="supporting" color="secondary">Page {current} of {pages}{group ? " (buyers)" : ""}</Text>
          <Pagination page={current} totalPages={pages} onChange={setPage} label="Memo pages" />
        </HStack>
      )}
    </>
  );
}
