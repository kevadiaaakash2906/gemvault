import type { ReactNode } from "react";
import Image from "next/image";
import clsx from "clsx";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { LUX } from "@/lib/lux-theme";

/* Placeholders for the buyers' pages (portal and share links), with the real header so only the content fades in. */

const times = (n: number) => Array.from({ length: n }, (_, i) => i);

function BuyerFrame({ account, children }: { account?: boolean; children: ReactNode }) {
  return (
    <div className={`${LUX} min-h-dvh bg-white text-noir`}>
      <header className={clsx("border-b border-noir/10 px-5 py-2 sm:px-6", account && "sticky top-0 bg-white")}>
        <div className="mx-auto grid max-w-screen-2xl grid-cols-[1fr_auto_1fr] items-center gap-4">
          <span aria-hidden />
          <Image src="/vinere-logo-white.png" alt="Vinere Jewellery" width={212} height={92} priority className="h-10 w-auto brightness-0" />
          {account && <div className="grid min-h-11 items-center justify-self-end"><Skeleton width={96} height={16} radius={0} /></div>}
        </div>
      </header>
      <main role="status" aria-live="polite" className="mx-auto max-w-screen-2xl space-y-5 px-5 py-5 sm:px-6">
        <span className="sr-only">Loading…</span>
        {children}
      </main>
    </div>
  );
}

export function BuyerCatalogueSkeleton({ account }: { account?: boolean }) {
  return (
    <BuyerFrame account={account}>
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between md:gap-10">
        <h1 className="font-display text-4xl font-light leading-tight sm:text-5xl">The catalogue</h1>
        <div className="flex h-11 gap-2 md:w-full md:max-w-xl"><Skeleton radius={0} /><Skeleton width={110} radius={0} index={1} /></div>
      </div>
      <div className="flex h-11 items-center gap-6 border-b border-noir/10">{times(5).map((i) => <Skeleton key={i} width={56} height={12} radius={0} index={i} />)}</div>
      <Skeleton width={130} height={36} radius={0} index={2} />
      <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
        {times(12).map((i) => (
          <li key={i} className="space-y-2">
            <div className="aspect-square"><Skeleton radius="none" index={i} /></div>
            <Skeleton width="45%" height={12} radius={0} index={i} />
            <Skeleton width="65%" height={20} radius={0} index={i} />
            <Skeleton width="55%" height={14} radius={0} index={i} />
            {account && <Skeleton height={44} radius={0} index={i} />}
          </li>
        ))}
      </ul>
    </BuyerFrame>
  );
}

/** Requests and Account: the way back, the title, then rows. Account has the balance above them. */
export function BuyerListSkeleton({ title, balance }: { title: string; balance?: boolean }) {
  return (
    <BuyerFrame account>
      <div className="space-y-3">
        <div className="flex h-9 items-center"><Skeleton width={90} height={16} radius={0} /></div>
        <h1 className="font-display text-4xl font-light leading-tight sm:text-5xl">{title}</h1>
      </div>
      {balance && <Skeleton height={148} radius="none" index={1} />}
      <ul className="divide-y divide-gold-soft border border-gold-soft">
        {times(4).map((i) => (
          <li key={i} className="flex min-h-16 items-center justify-between gap-6 px-4 py-3">
            <div className="w-1/2 space-y-2"><Skeleton width="50%" height={14} radius={0} index={i} /><Skeleton width="80%" height={12} radius={0} index={i} /></div>
            <Skeleton width={72} height={14} radius={0} index={i} />
          </li>
        ))}
      </ul>
    </BuyerFrame>
  );
}
