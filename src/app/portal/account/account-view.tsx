import clsx from "clsx";
import { fmtDate, usd } from "@/lib/ledger";
import { SITE } from "@/lib/site";

export type MemoItem = { label: string; type: string | null; price: number | null; sold: string | null };
type Memo = { memo_no: string; date: string; pieces: number; total: number; paid: number; balance: number; status: string; items: MemoItem[] };
export type Account =
  | { linked: false }
  | { linked: true; buyer: string; billed: number; paid: number; balance: number; memos: Memo[];
      payments: { memo_no: string; paid_on: string; amount: number }[]; out: { label: string; since: string; memo_no: string | null }[] };

const STATUS_TONE: Record<string, string> = { Paid: "bg-emerald-100 text-emerald-900", Partial: "bg-amber-100 text-amber-900", Unpaid: "bg-red-50 text-danger" };
const day = (d: string | null | undefined) => fmtDate(d ? d.slice(0, 10) : d);

function Stat({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={clsx("rounded-xl border p-5", strong ? "border-forest bg-forest text-ivory" : "border-gold-soft bg-white")}>
      <p className={clsx("text-xs font-medium uppercase tracking-[0.2em]", strong ? "text-rose-soft" : "text-ink-soft")}>{label}</p>
      <p className="mt-1 font-display text-3xl">{value}</p>
    </div>
  );
}

/** The statement itself, apart from the page so it can be checked with sample data. */
export function AccountView({ acc, failed }: { acc: Account | null; failed: boolean }) {
  const error = failed;
  return (
    <>
      {!acc || !acc.linked ? (
        <div className="rounded-md border border-gold-soft bg-white p-8 text-ink-soft">
          <p>{error ? "Your account details are not available yet." : "Your account is not connected to our books yet."} Once we link it, you will see your memos, invoices, payments and balance here.</p>
          {SITE.email && <p className="mt-2">To ask us to link it, write to <a href={`mailto:${SITE.email}?subject=${encodeURIComponent("Please link my buyer account")}`} className="font-medium text-forest underline underline-offset-4">{SITE.email}</a>.</p>}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Stat label="Total billed" value={usd.format(acc.billed)} />
            <Stat label="Paid" value={usd.format(acc.paid)} />
            <Stat label="Balance due" value={usd.format(acc.balance)} strong={acc.balance > 0} />
          </div>

          {acc.out.length > 0 && (
            <section aria-labelledby="out" className="space-y-3">
              <h2 id="out" className="font-display text-2xl text-forest">Out with you on memo ({acc.out.length})</h2>
              <ul className="divide-y divide-gold-soft rounded-md border border-gold-soft bg-white">
                {acc.out.map((o, n) => (
                  <li key={`${o.label}-${n}`} className="flex flex-wrap justify-between gap-2 px-4 py-3 text-sm">
                    <span className="font-medium">{o.label}</span>
                    <span className="text-ink-soft">{o.memo_no ? `Memo ${o.memo_no} · ` : ""}since {day(o.since)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-labelledby="memos" className="space-y-3">
            <h2 id="memos" className="font-display text-2xl text-forest">Memos and invoices</h2>
            {acc.memos.length === 0 ? <p className="rounded-md border border-gold-soft bg-white p-6 text-ink-soft">No invoices yet.</p> : (
              <ul className="space-y-3">
                {acc.memos.map((m) => (
                  <li key={m.memo_no} className="break-inside-avoid">
                    <details className="group rounded-xl border border-gold-soft bg-white open:shadow-sm">
                      <summary className="flex min-h-11 cursor-pointer list-none flex-wrap items-center justify-between gap-3 p-4">
                        <span>
                          <span className="font-display text-xl text-forest">Memo {m.memo_no}</span>
                          <span className="ml-2 text-sm text-ink-soft">{day(m.date)} · {m.pieces} {m.pieces === 1 ? "piece" : "pieces"}</span>
                        </span>
                        <span className="flex items-center gap-3 text-sm">
                          <span className="tabular-nums">{usd.format(m.total)}</span>
                          {m.balance > 0 && <span className="tabular-nums text-ink-soft">due {usd.format(m.balance)}</span>}
                          <span className={clsx("rounded-full px-2.5 py-0.5 text-xs font-semibold", STATUS_TONE[m.status] ?? "bg-parchment")}>{m.status}</span>
                        </span>
                      </summary>
                      <table className="w-full border-t border-gold-soft text-sm">
                        <thead className="text-left text-ink-soft"><tr><th className="px-4 py-2 font-medium">Piece</th><th className="px-4 py-2 font-medium">Sold</th><th className="px-4 py-2 text-right font-medium">Price</th></tr></thead>
                        <tbody className="divide-y divide-gold-soft">
                          {m.items.map((i, n) => (
                            <tr key={`${i.label}-${n}`}>
                              <td className="px-4 py-2">{i.label}{i.type && <span className="text-ink-soft"> · {i.type}</span>}</td>
                              <td className="px-4 py-2">{i.sold ? day(i.sold) : <span className="text-ink-soft">On memo</span>}</td>
                              <td className="px-4 py-2 text-right tabular-nums">{i.price != null ? usd.format(i.price) : "—"}</td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot className="border-t border-gold-soft">
                          <tr><td colSpan={2} className="px-4 py-2 text-right text-ink-soft">Paid</td><td className="px-4 py-2 text-right tabular-nums">{usd.format(m.paid)}</td></tr>
                          <tr><td colSpan={2} className="px-4 py-2 text-right font-medium">Balance</td><td className="px-4 py-2 text-right font-semibold tabular-nums">{usd.format(m.balance)}</td></tr>
                        </tfoot>
                      </table>
                    </details>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="payments" className="space-y-3">
            <h2 id="payments" className="font-display text-2xl text-forest">Payments received</h2>
            {acc.payments.length === 0 ? <p className="rounded-md border border-gold-soft bg-white p-6 text-ink-soft">No payments yet.</p> : (
              <table className="w-full overflow-hidden rounded-md border border-gold-soft bg-white text-sm">
                <thead className="bg-parchment text-left"><tr><th className="px-4 py-2 font-medium">Date</th><th className="px-4 py-2 font-medium">Memo</th><th className="px-4 py-2 text-right font-medium">Amount</th></tr></thead>
                <tbody className="divide-y divide-gold-soft">
                  {acc.payments.map((p, n) => (
                    <tr key={n} className={p.amount < 0 ? "text-ink-soft" : undefined}>
                      <td className="px-4 py-2">{day(p.paid_on)}</td><td className="px-4 py-2">{p.memo_no}</td>
                      <td className="px-4 py-2 text-right tabular-nums">{p.amount < 0 ? `Refund ${usd.format(-p.amount)}` : usd.format(p.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
          <p className="text-xs text-ink-soft">Figures are in US dollars and update as soon as we record a sale or payment. Questions about your statement? {SITE.email && <a href={`mailto:${SITE.email}`} className="underline underline-offset-4">{SITE.email}</a>}</p>
        </>
      )}
    </>
  );
}
