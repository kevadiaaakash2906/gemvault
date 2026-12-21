"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Selector } from "@astryxdesign/core/Selector";
import { VStack } from "@astryxdesign/core/Stack";
import { TextInput } from "@astryxdesign/core/TextInput";
import { COMPANIES, SHOWS, type CompanyFilter, type Show } from "@/lib/private-pieces";

/** Search and the two filters. The server reads them from the address, so each change loads the matching pieces. */
export function PrivateFilters({ q: initialQ, company, show }: { q: string; company: CompanyFilter | ""; show: Show }) {
  const router = useRouter();
  const [q, setQ] = useState(initialQ);
  const go = (patch: { q?: string; company?: string; show?: string }) => {
    const next = { q: q.trim(), company: company as string, show: show as string, ...patch };
    const p = new URLSearchParams();
    if (next.q) p.set("q", next.q);
    if (next.company) p.set("company", next.company);
    if (next.show && next.show !== "unsold") p.set("show", next.show);
    const s = p.toString();
    router.push(s ? `/dashboard/private?${s}` : "/dashboard/private");
  };
  const anyFilter = !!(initialQ || company || show !== "unsold");

  return (
    <Card padding={4}>
      <form role="search" onSubmit={(e) => { e.preventDefault(); go({ q: q.trim() }); }} className="grid gap-3 sm:grid-cols-6 sm:items-end">
        <VStack className="sm:col-span-2"><TextInput type="search" label="Search" description="Press Enter to search" placeholder="Style no., item or Sr. No." value={q} hasClear autoComplete="off" onChange={setQ} /></VStack>
        <Selector label="Company" value={company || "all"} options={[{ value: "all", label: "All" }, ...COMPANIES.map((c) => ({ value: c.value, label: c.label }))]} onChange={(v) => go({ q: initialQ, company: !v || v === "all" ? "" : v })} />
        <Selector label="Which pieces" value={show} options={SHOWS.map((x) => ({ value: x.value, label: x.label }))} onChange={(v) => go({ q: initialQ, show: v ?? "unsold" })} />
        <Button label="Search" type="submit" variant="primary" />
        <Button label="Clear filters" variant="ghost" isDisabled={!anyFilter} onClick={() => { setQ(""); router.push("/dashboard/private"); }} />
      </form>
    </Card>
  );
}
