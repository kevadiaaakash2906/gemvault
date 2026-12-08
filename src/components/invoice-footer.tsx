const label = "text-[11px] font-semibold uppercase tracking-widest text-ink-soft";
const KEEP = "[-webkit-print-color-adjust:exact] [print-color-adjust:exact]";
const split = (s: string) => s.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

/** "Name to Write on check - KRION JEWELS INC" shows as a label and a bold value. Other lines are shown as they are. */
function Line({ text }: { text: string }) {
  const m = /^(.{1,40}?)\s+-\s+(.+)$/.exec(text);
  if (!m) return <p>{text}</p>;
  return (
    <p className="grid gap-x-3 sm:grid-cols-[11rem_1fr]">
      <span className="text-ink-soft">{m[1]}</span>
      <span className="font-medium text-black [overflow-wrap:anywhere]">{m[2]}</span>
    </p>
  );
}

/** The bottom of an invoice: notes, then terms, one under the other so each is easy to read. */
export function InvoiceFooter({ notes, terms }: { notes: string; terms: string }) {
  const n = split(notes);
  const t = split(terms);
  if (n.length === 0 && t.length === 0) return null;
  return (
    <section className="mt-12 space-y-6 border-t border-gray-200 pt-6 text-sm break-inside-avoid">
      {n.length > 0 && (
        <div>
          <p className={label}>Notes</p>
          <div className="mt-2 space-y-1.5">{n.map((l, i) => <Line key={i} text={l} />)}</div>
        </div>
      )}
      {t.length > 0 && (
        <div className={`rounded-lg bg-ivory p-4 print:border print:border-gray-200 print:bg-transparent ${KEEP}`}>
          <p className={label}>Terms</p>
          <div className="mt-2 space-y-1.5 text-ink-soft">{t.map((l, i) => <p key={i}>{l}</p>)}</div>
        </div>
      )}
    </section>
  );
}
