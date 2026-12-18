"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { EyeOff } from "lucide-react";
import { setCatalogueHidden } from "@/app/actions/private-pieces";
import { Button, Notice } from "@/components/ui";
import { useToast } from "@/components/toast";
import type { PrivateRow } from "@/lib/private-pieces";

const STATUS = { in_stock: "In stock", held: "Out with customer", sold: "Sold" } as const;
const key = (r: PrivateRow) => `${r.kind}:${r.id}`;

/** The pieces with a Private switch each, plus "select several" to change many at once. */
export function PrivateList({ rows }: { rows: PrivateRow[] }) {
  const router = useRouter();
  const toast = useToast();
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const chosen = useMemo(() => rows.filter((r) => picked.has(key(r))), [rows, picked]);
  const allPicked = rows.length > 0 && chosen.length === rows.length;

  const save = (list: PrivateRow[], hidden: boolean) => start(async () => {
    setError(undefined);
    for (const kind of ["order", "trade"] as const) {
      const ids = list.filter((r) => r.kind === kind).map((r) => r.id);
      for (let i = 0; i < ids.length; i += 500) {
        const r = await setCatalogueHidden({ kind, ids: ids.slice(i, i + 500), hidden });
        if (r.error) { setError(r.error); router.refresh(); return; }
      }
    }
    toast.success(hidden ? `${list.length === 1 ? "Piece" : `${list.length} pieces`} kept private.` : `${list.length === 1 ? "Piece" : `${list.length} pieces`} back in the catalogue.`);
    setPicked(new Set());
    router.refresh();
  });
  const toggle = (r: PrivateRow) => setPicked((s) => { const n = new Set(s); if (n.has(key(r))) n.delete(key(r)); else n.add(key(r)); return n; });

  if (rows.length === 0) return <p className="rounded-md border border-gold-soft bg-white p-8 text-center text-ink-soft">No pieces match.</p>;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex min-h-11 items-center gap-2 text-sm font-medium">
          <input type="checkbox" className="size-5 accent-forest" checked={allPicked} onChange={() => setPicked(allPicked ? new Set() : new Set(rows.map(key)))} />
          Select all shown ({rows.length})
        </label>
        {chosen.length > 0 && (
          <>
            <Button type="button" loading={pending} onClick={() => save(chosen, true)}>Make {chosen.length} private</Button>
            <Button type="button" variant="ghost" loading={pending} onClick={() => save(chosen, false)}>Show {chosen.length} in catalogue</Button>
          </>
        )}
      </div>
      {error && <Notice tone="error">{error}</Notice>}

      <div className="overflow-x-auto rounded-md border border-gold-soft bg-white">
        <table className="w-full min-w-[40rem] text-sm">
          <thead className="bg-parchment text-left text-ink-soft">
            <tr>
              <th scope="col" className="w-12 p-3"><span className="sr-only">Select</span></th>
              <th scope="col" className="p-3 font-medium">Company</th>
              <th scope="col" className="p-3 font-medium">Sr. No.</th>
              <th scope="col" className="p-3 font-medium">Style no. / item</th>
              <th scope="col" className="p-3 font-medium">Status</th>
              <th scope="col" className="p-3 text-right font-medium">In catalogue?</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gold-soft">
            {rows.map((r) => (
              <tr key={key(r)} className={clsx(r.hidden && "bg-stone-50")}>
                <td className="p-3"><input type="checkbox" className="size-5 accent-forest" aria-label={`Select ${r.title}`} checked={picked.has(key(r))} onChange={() => toggle(r)} /></td>
                <td className="p-3">{r.company}</td>
                <td className="p-3 tabular-nums">{r.srNo ?? "—"}</td>
                <td className="p-3"><span className="font-medium">{r.title}</span>{r.type && <span className="text-ink-soft"> · {r.type}</span>}</td>
                <td className="p-3 text-ink-soft">{STATUS[r.status]}</td>
                <td className="p-3 text-right">
                  <button type="button" role="switch" aria-checked={!r.hidden} aria-label={`${r.title}: ${r.hidden ? "private" : "shown in catalogue"}`} disabled={pending} onClick={() => save([r], !r.hidden)}
                    className={clsx("inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition disabled:opacity-60",
                      r.hidden ? "bg-stone-200 text-stone-800 hover:bg-stone-300" : "bg-forest/10 text-forest hover:bg-forest/20")}>
                    {r.hidden ? <><EyeOff className="size-3.5" aria-hidden /> Private</> : "Shown"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
