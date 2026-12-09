"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { recordPayment } from "@/app/actions/ledger";
import { Button, Field, Notice } from "@/components/ui";
import { KpiStrip, type Kpi } from "@/components/kpi";
import { PaidBar } from "@/components/paid-bar";
import { useToast } from "@/components/toast";
import { PAGE_SIZE, buildQuery, fmtDate, num, usd } from "@/lib/ledger";
import { ageTone, daysWaiting, waitingLabel } from "@/lib/reports";
import { pageWindow } from "@/lib/pagination";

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
const TONE = { ok: "text-ink-soft", amber: "font-medium text-amber-700", red: "font-semibold text-danger" } as const;
const box = "inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border px-3 text-sm";
const input = "mt-1 min-h-11 w-full rounded-md border border-gold-soft bg-white px-3";
/** One set of columns for the header and every row, so everything lines up. */
const COLS = "md:grid-cols-[5rem_minmax(0,1.6fr)_minmax(7rem,1fr)_6.5rem_8.5rem_15rem]";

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
function Badge({ text }: { text: string }) {
  const c = text.startsWith("Paid") ? "bg-emerald-100 text-emerald-900" : text.startsWith("Partial") ? "bg-amber-100 text-amber-900"
    : text.startsWith("Unpaid") ? "bg-red-100 text-red-900" : text.startsWith("Out") ? "bg-sky-100 text-sky-900" : "bg-parchment text-ink-soft";
  return <span className={`inline-block whitespace-nowrap rounded px-1.5 py-0.5 text-xs font-medium ${c}`}>{text}</span>;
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
      className="space-y-3 border-t border-gold-soft bg-parchment/50 p-4 fade-in" autoComplete="off"
    >
      <p className="text-sm">Payment on memo <strong>{memoNo}</strong>. Balance due <strong>{usd.format(balance)}</strong>.</p>
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end">
        <Field id={`qp-amount-${memoId}`} label="Amount (US$)" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} required />
        <Field id={`qp-date-${memoId}`} label="Date paid" type="date" value={paidOn} onChange={(e) => setPaidOn(e.target.value)} required />
        <Button type="button" variant="ghost" onClick={() => setAmount(balance.toFixed(2))}>Full balance</Button>
        <Button type="submit" loading={pending}>Save payment</Button>
      </div>
      {error && <Notice tone="error">{error}</Notice>}
    </form>
  );
}

function HeaderRow() {
  const h = "text-xs font-semibold uppercase tracking-wide text-ink-soft";
  return (
    <div className={clsx("hidden gap-x-4 border-b border-gold-soft bg-parchment px-4 py-2 md:grid", COLS)} aria-hidden>
      <span className={h}>Memo</span><span className={h}>Buyer</span><span className={h}>Paid</span>
      <span className={clsx(h, "text-right")}>Balance</span><span className={h}>Status</span><span className="w-[11rem]" />
    </div>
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

  // Summary of the whole ledger (not changed by search or tabs).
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
  const step = (symbol: string, label: string, n: number, enabled: boolean) => (
    <button type="button" disabled={!enabled} onClick={() => setPage(n)} className={clsx(box, "border-gold-soft bg-white hover:bg-parchment disabled:opacity-40 disabled:hover:bg-white")}>
      <span aria-hidden>{symbol}</span><span className="sr-only">{label}</span>
    </button>
  );

  const renderRow = (r: MemoRow, inGroup: boolean) => {
    const balance = num(r.balance);
    const d = open(r) ? daysWaiting(r.billed_on) : null;
    const onlyOut = r.pieces === 0 && r.out_count > 0;
    const pieces = onlyOut ? `${r.out_count} ${r.out_count === 1 ? "piece" : "pieces"} out, not billed`
      : `${r.pieces} ${r.pieces === 1 ? "piece" : "pieces"}${r.out_count > 0 ? ` · ${r.out_count} out` : ""}`;
    return (
      <li key={r.id}>
        <div className={clsx("grid gap-x-4 gap-y-1.5 px-4 py-3 md:items-center md:py-2.5", COLS)}>
          <div>
            <Link href={`/dashboard/memos/${r.id}`} className="font-display text-xl leading-tight text-forest underline underline-offset-4">{r.memo_no}</Link>
            <p className="text-xs text-ink-soft">{fmtDate(String(r.created_at).slice(0, 10))}</p>
          </div>
          <div className="min-w-0">
            {!inGroup && <p className="truncate font-medium">{r.buyer}</p>}
            <p className="text-sm text-ink-soft">{pieces}</p>
          </div>
          <div>
            {num(r.total_bill) > 0 ? (
              <>
                <PaidBar paid={num(r.total_paid)} billed={num(r.total_bill)} label={`Memo ${r.memo_no} paid`} />
                <p className="mt-1 text-xs text-ink-soft">{usd.format(num(r.total_paid))} of {usd.format(num(r.total_bill))}</p>
              </>
            ) : <span className="text-ink-soft" aria-label="Nothing billed yet">—</span>}
          </div>
          <p className={clsx("font-display text-lg md:text-right", balance > 0.004 ? "text-forest" : "text-ink-soft")}>{usd.format(balance)}</p>
          <div>
            <Badge text={statusText(r)} />
            {d !== null && <p className={clsx("mt-0.5 text-xs", TONE[ageTone(d)])}>{d === 0 ? "Billed today" : `Waiting ${waitingLabel(d)}`}</p>}
          </div>
                    <div className="flex flex-wrap items-center gap-2 md:flex-nowrap md:justify-end">
            {canPay && open(r) && <Button variant="ghost" className="md:min-h-9 md:px-3" onClick={() => setPayingId(payingId === r.id ? null : r.id)} aria-expanded={payingId === r.id}>{payingId === r.id ? "Close" : "Record payment"}</Button>}
            <Link href={`/dashboard/memos/${r.id}`} className="inline-flex min-h-11 items-center rounded-md bg-forest px-4 text-sm font-semibold text-ivory hover:bg-forest-deep md:min-h-9 md:px-3">Open</Link>
          </div>
        </div>
        {payingId === r.id && <QuickPay memoId={r.id} memoNo={r.memo_no} balance={balance} onDone={() => setPayingId(null)} />}
      </li>
    );
  };

  const shell = "overflow-hidden rounded-md border border-gold-soft bg-white";
  const rowsList = "divide-y divide-gold-soft";

  return (
    <>
      <KpiStrip cards={cards} label="Memo summary" />

      <form role="search" onSubmit={(e) => e.preventDefault()} className="grid gap-3 rounded-md border border-gold-soft bg-white p-4 sm:grid-cols-[2fr_1fr_auto]">
        <div><label htmlFor="q" className="block text-sm font-medium">Search</label>
          <input id="q" value={q} autoComplete="off" placeholder="Memo number, buyer, style or item" onChange={(e) => change(() => setQ(e.target.value))} className={input} /></div>
        <div><label htmlFor="sort" className="block text-sm font-medium">Sort by</label>
          <select id="sort" value={sort} onChange={(e) => change(() => setSort(e.target.value as Sort))} className={input}>
            {SORTS.map((s) => <option key={s} value={s}>{SORT_LABEL[s]}</option>)}</select></div>
        <label className="flex min-h-11 items-center gap-2 self-end text-sm font-medium"><input type="checkbox" className="size-5" checked={group} onChange={(e) => change(() => setGroup(e.target.checked))} /> Group by buyer</label>
      </form>

      <nav aria-label="Memo status" className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button key={t} type="button" aria-pressed={t === tab} onClick={() => change(() => setTab(t))}
            className={clsx("inline-flex min-h-11 items-center gap-2 rounded-md px-4 text-sm font-semibold", t === tab ? "bg-forest text-ivory" : "border border-gold-soft bg-white hover:bg-parchment")}>
            {TAB_LABEL[t]}<span className={clsx("rounded px-1.5 text-xs", t === tab ? "bg-white/20" : "bg-parchment")}>{counts[t]}</span>
          </button>
        ))}
        {anyFilter && <button type="button" onClick={() => change(() => { setQ(""); setTab("all"); })} className="min-h-11 px-3 text-sm font-medium text-forest underline underline-offset-4">Clear</button>}
      </nav>

      <p role="status" aria-live="polite" className="text-sm text-ink-soft">
        {list.length === rows.length ? `${rows.length} ${rows.length === 1 ? "memo" : "memos"}` : `Showing ${list.length} of ${rows.length} memos`}
      </p>

      {visible.length === 0 && (
        <p className="rounded-md border border-gold-soft bg-white p-8 text-center text-ink-soft">
          {rows.length === 0 ? "No memos yet. A memo appears when you record a sale or put a piece out with a customer." : "No memos match."}
        </p>
      )}

      {visible.length > 0 && !group && (
        <div className={shell}>
          <HeaderRow />
          <ul className={rowsList} aria-label="Memos">{visible.map((u) => renderRow(u.items[0], false))}</ul>
        </div>
      )}

      {visible.length > 0 && group && (
        <div className="space-y-4" role="list" aria-label="Memos by buyer">
          {visible.map((u) => (
            <section key={u.key} role="listitem" className={shell}>
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-gold-soft bg-parchment px-4 py-2.5">
                <h2 className="font-display text-xl text-forest"><Link href={`/dashboard/buyers/${u.buyerId}`} className="underline underline-offset-4">{u.buyer}</Link></h2>
                <p className="text-sm text-ink-soft">{u.items.length} {u.items.length === 1 ? "memo" : "memos"} · owes <strong className="text-charcoal">{usd.format(u.items.reduce((n, r) => n + num(r.balance), 0))}</strong></p>
              </div>
              <ul className={rowsList}>{u.items.map((r) => renderRow(r, true))}</ul>
            </section>
          ))}
        </div>
      )}

      {pages > 1 && (
        <nav aria-label="Pages" className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <span className="text-ink-soft">Page {current} of {pages}{group ? " (buyers)" : ""}</span>
          <div className="flex flex-wrap items-center gap-1.5">
            {step("«", "First page", 1, current > 1)}
            {step("‹", "Previous page", current - 1, current > 1)}
            <div className="hidden items-center gap-1.5 sm:flex">
              {pageWindow(current, pages).map((n, i) => n === "…" ? <span key={`gap-${i}`} aria-hidden className="px-1 text-ink-soft">…</span> : (
                <button key={n} type="button" onClick={() => setPage(n)} aria-current={n === current ? "page" : undefined} aria-label={`Page ${n}`}
                  className={clsx(box, n === current ? "border-forest bg-forest font-semibold text-ivory" : "border-gold-soft bg-white hover:bg-parchment")}>{n}</button>
              ))}
            </div>
            {step("›", "Next page", current + 1, current < pages)}
            {step("»", "Last page", pages, current < pages)}
          </div>
        </nav>
      )}
    </>
  );
}
