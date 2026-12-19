"use client";

import clsx from "clsx";
import { fmtDate, usd } from "@/lib/ledger";
import { SITE } from "@/lib/site";
import { RowChevron } from "../row-chevron";

export type MemoItem = { label: string; type: string | null; price: number | null; sold: string | null };
type Memo = { memo_no: string; date: string; pieces: number; total: number; paid: number; balance: number; status: string; items: MemoItem[] };
export type Account =
  | { linked: false }
  | { linked: true; buyer: string; billed: number; paid: number; balance: number; memos: Memo[];
      payments: { memo_no: string; paid_on: string; amount: number }[]; out: { label: string; since: string; memo_no: string | null }[] };

const DOT: Record<string, string> = { Paid: "bg-emerald-500", Partial: "bg-amber-400", Unpaid: "bg-rose" };
const day = (d: string | null | undefined) => fmtDate(d ? d.slice(0, 10) : d);
const card = "overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-gold-soft/70";

/** A quiet "print" button for the statement. */
export function PrintLink({ children }: { children: React.ReactNode }) {
  return (
    <button type="button" onClick={() => window.print()} className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm text-ink-soft ring-1 ring-gold-soft hover:bg-white hover:text-forest print:hidden">
      {children}
    </button>
  );
}

function Section({ title, count, children }: { title: string; count?: number; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="px-1 text-xs font-medium uppercase tracking-[0.2em] text-ink-soft">{title}{count ? ` · ${count}` : ""}</h2>
      {children}
    </section>
  );
}

/** The statement itself, apart from the page so it can be checked with sample data. */
export function AccountView({ acc, failed }: { acc: Account | null; failed: boolean }) {
  if (!acc || !acc.linked) {
    return (
      <div className="py-12 text-center text-ink-soft">
        <p>{failed ? "Your statement is not available right now." : "Your statement will appear here once we connect your account."}</p>
        {SITE.email && <a href={`mailto:${SITE.email}?subject=${encodeURIComponent("Please link my buyer account")}`} className="mt-3 inline-flex min-h-11 items-center rounded-full px-5 text-sm font-medium text-forest ring-1 ring-gold-soft hover:bg-white">Ask us to connect it</a>}
      </div>
    );
  }
  const owes = acc.balance > 0;
  return (
    <div className="space-y-7">
      <div className={clsx("rounded-3xl p-6 sm:p-7", owes ? "bg-forest text-ivory" : "bg-white ring-1 ring-gold-soft/70")}>
        <p className={clsx("text-sm", owes ? "text-rose-soft" : "text-ink-soft")}>{owes ? "Balance due" : "You are all paid up"}</p>
        <p className="mt-1 font-display text-5xl font-light tabular-nums">{usd.format(acc.balance)}</p>
        <p className={clsx("mt-3 text-sm", owes ? "text-ivory/70" : "text-ink-soft")}>Billed {usd.format(acc.billed)} · Paid {usd.format(acc.paid)}</p>
      </div>

      {acc.out.length > 0 && (
        <Section title="With you on memo" count={acc.out.length}>
          <ul className={clsx(card, "divide-y divide-gold-soft/70")}>
            {acc.out.map((o, n) => (
              <li key={`${o.label}-${n}`} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <span className="font-medium">{o.label}</span>
                <span className="text-ink-soft">{o.memo_no ? `${o.memo_no} · ` : ""}{day(o.since)}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="Invoices" count={acc.memos.length}>
        {acc.memos.length === 0 ? <p className="px-1 text-sm text-ink-soft">None yet.</p> : (
          <ul className={clsx(card, "divide-y divide-gold-soft/70")}>
            {acc.memos.map((m) => (
              <li key={m.memo_no} className="break-inside-avoid">
                <details className="group">
                  <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3 px-4 py-3 hover:bg-parchment/40 [&::-webkit-details-marker]:hidden">
                    <span className={clsx("size-2.5 shrink-0 rounded-full", DOT[m.status] ?? "bg-stone-300")} aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{m.memo_no}</span>
                      <span className="block text-sm text-ink-soft">{day(m.date)} · {m.pieces} {m.pieces === 1 ? "piece" : "pieces"} · {m.status}</span>
                    </span>
                    <span className="text-right text-sm tabular-nums">
                      <span className="block font-medium">{usd.format(m.total)}</span>
                      {m.balance > 0 && <span className="block text-xs text-ink-soft">{usd.format(m.balance)} due</span>}
                    </span>
                    <RowChevron />
                  </summary>
                  <ul className="space-y-1.5 px-4 pb-4 pl-[2.375rem] text-sm">
                    {m.items.map((i, n) => (
                      <li key={`${i.label}-${n}`} className="flex justify-between gap-3">
                        <span>{i.label}<span className="text-ink-soft">{i.type ? ` · ${i.type}` : ""}{i.sold ? "" : " · on memo"}</span></span>
                        <span className="tabular-nums">{i.price != null ? usd.format(i.price) : "—"}</span>
                      </li>
                    ))}
                    <li className="flex justify-between gap-3 border-t border-gold-soft/70 pt-1.5 text-ink-soft"><span>Paid</span><span className="tabular-nums">{usd.format(m.paid)}</span></li>
                  </ul>
                </details>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Payments" count={acc.payments.length}>
        {acc.payments.length === 0 ? <p className="px-1 text-sm text-ink-soft">None yet.</p> : (
          <ul className={clsx(card, "divide-y divide-gold-soft/70")}>
            {acc.payments.map((p, n) => (
              <li key={n} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <span><span className="font-medium">{day(p.paid_on)}</span><span className="text-ink-soft"> · {p.memo_no}</span></span>
                <span className={clsx("tabular-nums", p.amount < 0 ? "text-ink-soft" : "font-medium text-forest")}>{p.amount < 0 ? `Refund ${usd.format(-p.amount)}` : usd.format(p.amount)}</span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <p className="px-1 text-xs text-ink-soft">In US dollars, updated as soon as we record a sale or payment.{SITE.email && <> Questions? <a href={`mailto:${SITE.email}`} className="underline underline-offset-4">{SITE.email}</a></>}</p>
    </div>
  );
}
