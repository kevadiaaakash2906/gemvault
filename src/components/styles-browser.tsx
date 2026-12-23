"use client";

import { useEffect, useMemo, useState } from "react";
import NextLink from "next/link";
import { Gem } from "lucide-react";
import { AspectRatio } from "@astryxdesign/core/AspectRatio";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Pagination } from "@astryxdesign/core/Pagination";
import { VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { LoadingPhoto } from "@/components/loading-photo";
import { buildQuery } from "@/lib/ledger";
import { matchText } from "@/lib/order-search";

export type StyleRow = { id: string; style_no: string; jewelry_type: string | null; diamond_shape: string | null; thumb_path: string | null; buyer_no?: string | null; orders_count: number };
const PER_PAGE = 24;

export function StylesBrowser({ rows, urls, initial }: { rows: StyleRow[]; urls: Record<string, string>; initial: { q: string; page: number } }) {
  const [q, setQ] = useState(initial.q);
  const [page, setPage] = useState(initial.page);
  const filtered = useMemo(() => rows.filter((r) => matchText([r.style_no, r.buyer_no, r.jewelry_type, r.diamond_shape], q))
    .sort((a, b) => a.style_no.toUpperCase().localeCompare(b.style_no.toUpperCase())), [rows, q]);
  const pages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * PER_PAGE, current * PER_PAGE);

  useEffect(() => {
    const qs = buildQuery({ q: q.trim() || undefined, page: current > 1 ? String(current) : undefined });
    window.history.replaceState(null, "", `/dashboard/styles${qs}`);
  }, [q, current]);

  return (
    <>
      <Card padding={4}>
        <form role="search" onSubmit={(e) => e.preventDefault()} className="grid gap-3 sm:grid-cols-4 sm:items-end">
          <VStack className="sm:col-span-3"><TextInput type="search" label="Search" placeholder="Style number, buyer number, type or shape" value={q} hasClear onChange={(v) => { setQ(v); setPage(1); }} /></VStack>
          <Button label="Clear filters" variant="ghost" isDisabled={!q.trim()} onClick={() => { setQ(""); setPage(1); }} />
        </form>
      </Card>
      <Text type="supporting" color="secondary" role="status" aria-live="polite">{filtered.length === rows.length ? `${rows.length} ${rows.length === 1 ? "style" : "styles"}` : `Showing ${filtered.length} of ${rows.length} styles`}</Text>

      {visible.length === 0 ? (
        <Card padding={6}><Text color="secondary" justify="center" display="block">{rows.length === 0 ? "No styles yet. They appear automatically when you add orders." : "No styles match. Try another search."}</Text></Card>
      ) : (
        <ul aria-label="Styles" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {visible.map((r) => {
            const url = r.thumb_path ? urls[r.thumb_path] : undefined;
            return (
              <li key={r.id}>
                {/* The whole card is the link; its border turns to the accent on hover and focus. */}
                <NextLink href={`/dashboard/styles?edit=${r.id}`}
                  className="group block rounded-ax-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ax-accent">
                  <Card padding={0} className="overflow-hidden transition-colors group-hover:border-ax-accent">
                    <AspectRatio ratio={1} fit="cover">
                      {url
                        ? <LoadingPhoto src={url} alt="" loading="lazy" />
                        : <VStack hAlign="center" vAlign="center" className="bg-ax-muted"><Gem className="size-6 text-ax-text-secondary" aria-hidden /><Text type="supporting" color="secondary">No photo</Text></VStack>}
                    </AspectRatio>
                    <VStack gap={0.5} padding={3}>
                      <Text type="label" className="truncate">{r.style_no}</Text>
                      {r.buyer_no && <Text type="supporting" color="secondary" className="truncate">Buyers see {r.buyer_no}</Text>}
                      <Text type="supporting" color="secondary" className="truncate">{[r.jewelry_type, r.diamond_shape].filter(Boolean).join(" · ") || "—"}</Text>
                      <Text type="supporting" color="secondary" hasTabularNumbers>{r.orders_count} {r.orders_count === 1 ? "order" : "orders"}</Text>
                    </VStack>
                  </Card>
                </NextLink>
              </li>
            );
          })}
        </ul>
      )}
      {pages > 1 && <Pagination page={current} totalPages={pages} onChange={setPage} label="Style pages" />}
    </>
  );
}
