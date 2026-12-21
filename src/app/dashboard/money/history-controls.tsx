"use client";

import { useRouter } from "next/navigation";
import { Pagination } from "@astryxdesign/core/Pagination";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import { VStack } from "@astryxdesign/core/Stack";
import { buildQuery } from "@/lib/ledger";

const href = (status: string, page?: number) => `/dashboard/money${buildQuery({ status: status === "all" ? undefined : status, page: page && page > 1 ? String(page) : undefined })}`;

/** History filter: a segmented control on wide screens, a dropdown on phones. Each choice loads that part of the ledger. */
export function HistoryFilter({ status, options }: { status: string; options: { value: string; label: string }[] }) {
  const router = useRouter();
  const go = (v: string | null) => v && router.push(href(v));
  return (
    <>
      <VStack className="hidden lg:flex">
        <SegmentedControl label="Filter history" value={status} onChange={go} size="sm">
          {options.map((o) => <SegmentedControlItem key={o.value} value={o.value} label={o.label} />)}
        </SegmentedControl>
      </VStack>
      <VStack className="w-full lg:hidden">
        <Selector label="Show" value={status} options={options} onChange={go} />
      </VStack>
    </>
  );
}

/** Paging through the history, with Astryx Pagination like the other registers. */
export function HistoryPages({ status, page, pages }: { status: string; page: number; pages: number }) {
  const router = useRouter();
  return <Pagination page={page} totalPages={pages} onChange={(p) => router.push(href(status, p))} label="History pages" />;
}
