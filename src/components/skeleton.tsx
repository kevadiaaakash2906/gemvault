import type { ReactNode } from "react";
import { AspectRatio } from "@astryxdesign/core/AspectRatio";
import { Card } from "@astryxdesign/core/Card";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { HStack, VStack } from "@astryxdesign/core/Stack";

/*
 * Placeholders shown while a staff page loads (each page's loading.tsx), shaped like the real page so nothing jumps
 * when the data arrives. `width` is the page's own max-w class. The buyers' pages have theirs in buyer-skeleton.tsx.
 */

const times = (n: number) => Array.from({ length: n }, (_, i) => i);

/** The top of the page: a way back, buttons, how many lines describe it, and the height of any row of tabs or links under that. */
type Top = { back?: boolean; actions?: number; note?: number; strip?: number; width?: string };

/** The frame of every placeholder: its top, then the page's own shape. */
function PageSkeleton({ back, actions = 0, note = 0, strip, width, children }: Top & { children: ReactNode }) {
  return (
    <VStack gap={5} className={width} role="status" aria-live="polite">
      <span className="sr-only">Loading…</span>
      {back && <Skeleton width={90} height={20} />}
      <HStack justify="between" vAlign="end" gap={3}>
        <VStack gap={1} className="flex-1"><Skeleton width={220} height={44} />{note > 0 && <Skeleton width="60%" height={note * 20} />}</VStack>
        {actions > 0 && <HStack gap={2}>{times(actions).map((i) => <Skeleton key={i} width={104} height={32} index={1} />)}</HStack>}
      </HStack>
      {strip && <Skeleton width={240} height={strip} />}
      {children}
    </VStack>
  );
}

/** A row of figures, such as totals at the top of a list. */
function FiguresSkeleton({ count }: { count: number }) {
  return (
    <Card padding={5}>
      <HStack gap={6} wrap="wrap">
        {times(count).map((i) => (
          <VStack key={i} gap={2} className="min-w-24 flex-1"><Skeleton width="60%" height={12} index={i} /><Skeleton width="85%" height={24} index={i} /></VStack>
        ))}
      </HStack>
    </Card>
  );
}

/** Label and value pairs, or label and box pairs in a form. */
function FieldsSkeleton({ count, height = 16 }: { count: number; height?: number }) {
  return (
    <section className="grid grid-cols-2 gap-4 sm:grid-cols-3">
      {times(count).map((i) => <VStack key={i} gap={2}><Skeleton width="50%" height={12} index={i} /><Skeleton height={height} index={i} /></VStack>)}
    </section>
  );
}

/** Lists: figures, filters, then rows. */
export function ListPageSkeleton({ cards = 0, rows = 8, actions = 1, note = 1, ...top }: Top & { cards?: number; rows?: number }) {
  return (
    <PageSkeleton actions={actions} note={note} {...top}>
      {cards > 0 && <FiguresSkeleton count={cards} />}
      <Card padding={4}>
        <HStack gap={3}><Skeleton height={36} index={2} /><Skeleton width={140} height={36} index={2} /></HStack>
      </Card>
      <Card padding={4}>
        <VStack gap={4}>
          {times(rows).map((i) => (
            <HStack key={i} gap={4} vAlign="center"><Skeleton width="12%" height={16} index={3 + i} /><Skeleton height={16} index={3 + i} /><Skeleton width="14%" height={16} index={3 + i} /></HStack>
          ))}
        </VStack>
      </Card>
    </PageSkeleton>
  );
}

/** Pages made of blocks under each other: a bill, a statement, an invoice, a list of people. */
export function BlocksPageSkeleton({ blocks, figures = 0, note = 1, ...top }: Top & { blocks: number[]; figures?: number }) {
  return (
    <PageSkeleton note={note} {...top}>
      {figures > 0 && <FiguresSkeleton count={figures} />}
      {blocks.map((lines, b) => (
        <Card key={b} padding={5}>
          <VStack gap={4}>
            <Skeleton width={160} height={20} index={b} />
            {times(lines).map((i) => <HStack key={i} justify="between" gap={6}><Skeleton width="45%" height={14} index={b + i} /><Skeleton width={90} height={14} index={b + i} /></HStack>)}
          </VStack>
        </Card>
      ))}
    </PageSkeleton>
  );
}

/** Forms: titled groups of boxes, then the save button. */
export function FormPageSkeleton({ groups, ...top }: Top & { groups: number[] }) {
  return (
    <PageSkeleton {...top}>
      {groups.map((fields, g) => (
        <Card key={g} padding={5}><VStack gap={4}><Skeleton width={120} height={20} index={g} /><FieldsSkeleton count={fields} height={36} /></VStack></Card>
      ))}
      <Skeleton width={120} height={36} index={3} />
    </PageSkeleton>
  );
}

/** One piece: its photo and name, the figures, then what is known about it. */
export function PiecePageSkeleton({ width }: { width?: string }) {
  return (
    <VStack gap={5} className={width} role="status" aria-live="polite">
      <span className="sr-only">Loading…</span>
      <Skeleton width={90} height={20} />
      <Card padding={5}>
        <HStack gap={5} vAlign="center">
          <Skeleton width={120} height={120} />
          <VStack gap={3}><Skeleton width={160} height={32} index={1} /><Skeleton width={90} height={16} index={1} /><Skeleton width={180} height={32} index={2} /></VStack>
        </HStack>
      </Card>
      <FiguresSkeleton count={4} />
      <section className="grid gap-5 md:grid-cols-2">
        {times(4).map((i) => <Card key={i} padding={5}><VStack gap={4}><Skeleton width={90} height={20} index={2 + i} /><FieldsSkeleton count={3} /></VStack></Card>)}
      </section>
    </VStack>
  );
}

/** Pages of pictures: a search box, then tiles. `columns` is the page's own grid. */
export function TilesPageSkeleton({ columns, tiles = 10, ...top }: Top & { columns: string; tiles?: number }) {
  return (
    <PageSkeleton note={1} {...top}>
      <Skeleton height={44} index={1} />
      <section className={`grid gap-4 ${columns}`}>
        {times(tiles).map((i) => (
          <VStack key={i} gap={2}><AspectRatio ratio={1}><Skeleton radius="none" index={i} /></AspectRatio><Skeleton width="60%" height={16} index={i} /><Skeleton width="80%" height={12} index={i} /></VStack>
        ))}
      </section>
    </PageSkeleton>
  );
}
