"use client";

import { Tab, TabList } from "@astryxdesign/core/TabList";

export type LinkTab = { value: string; label: string; href: string };

/**
* A row of tabs where each tab is a link (Astryx renders it as a labelled <nav> with aria-current on the chosen one): the page reads the choice from the address, so the server filters the
 * list and a refresh or a shared link shows the same view. Astryx's TabList, with links through the app's LinkProvider.
 */
export function LinkTabs({ tabs, value, label }: { tabs: LinkTab[]; value: string; label: string }) {
  return (
    <TabList aria-label={label} value={value} onChange={() => {}} hasDivider overflow="auto">
      {tabs.map((t) => <Tab key={t.value} value={t.value} label={t.label} href={t.href} />)}
    </TabList>
  );
}
