"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AspectRatio } from "@astryxdesign/core/AspectRatio";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Divider } from "@astryxdesign/core/Divider";
import { List, ListItem } from "@astryxdesign/core/List";
import { Selector } from "@astryxdesign/core/Selector";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Gem } from "lucide-react";
import { setStylePrices } from "@/app/actions/share";
import { Notice } from "@/components/ui";
import { useToast } from "@/components/toast";
import { matchText } from "@/lib/order-search";

export type PriceRow = { id: string; style_no: string; type: string; shape: string; thumb: string | null; orders: number; price: string };
const LIMIT = 300;
const PRICE = /^\d{1,12}(\.\d{1,2})?$/;

/** One list of every style with its list price. Only the prices you changed are saved, all together. */
export function PriceEditor({ rows }: { rows: PriceRow[] }) {
  const router = useRouter();
  const toast = useToast();
  const initial = useMemo(() => Object.fromEntries(rows.map((r) => [r.id, r.price])) as Record<string, string>, [rows]);
  const [base, setBase] = useState(initial);
  const [vals, setVals] = useState(initial);
  const [q, setQ] = useState("");
  const [show, setShow] = useState<"all" | "none" | "changed">("all");
  const [fill, setFill] = useState("");
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  const val = (id: string) => (vals[id] ?? "").trim();
  const changed = rows.filter((r) => val(r.id) !== (base[r.id] ?? ""));
  const list = useMemo(
    () => rows.filter((r) => matchText([r.style_no, r.type, r.shape], q) && (show === "all" || (show === "none" ? !base[r.id] : (vals[r.id] ?? "").trim() !== (base[r.id] ?? "")))),
    [rows, q, show, vals, base],
  );
  const shown = list.slice(0, LIMIT);

  function applyFill() {
    setError(undefined);
    const v = fill.trim();
    if (!PRICE.test(v) || Number(v) <= 0) return setError("Price: a number above zero like 1200 or 1200.50.");
    if (!window.confirm(`Set the price of all ${list.length} shown styles to $${v}? You can still change them before saving.`)) return;
    setVals((cur) => ({ ...cur, ...Object.fromEntries(list.map((r) => [r.id, v])) }));
  }

  function save() {
    setError(undefined);
    const items = changed.map((r) => ({ style_id: r.id, price: val(r.id) }));
    start(async () => {
      const r = await setStylePrices({ items });
      if (r.error) { setError(r.error); return; }
      setBase((cur) => ({ ...cur, ...Object.fromEntries(items.map((x) => [x.style_id, x.price])) }));
      toast.success(r.success ?? "Saved.");
      router.refresh();
    });
  }

  return (
    <VStack gap={4}>
      <Card padding={4}>
        <VStack gap={4}>
          <form role="search" onSubmit={(e) => e.preventDefault()} className="grid gap-3 sm:grid-cols-3 sm:items-end">
            <VStack className="sm:col-span-2"><TextInput type="search" label="Search" placeholder="Style, type or shape" value={q} hasClear autoComplete="off" onChange={setQ} /></VStack>
            <Selector label="Show" value={show} options={[{ value: "all", label: "All styles" }, { value: "none", label: "Without a price" }, { value: "changed", label: "Changed, not saved" }]} onChange={(v) => setShow((v ?? "all") as "all" | "none" | "changed")} />
          </form>
          <Divider />
          <HStack gap={3} vAlign="end" wrap="wrap">
            <TextInput label={`Same price for all ${list.length} shown (US$)`} value={fill} inputMode="decimal" autoComplete="off" placeholder="1200.00" onChange={setFill} />
            <Button label="Apply to shown" variant="secondary" isDisabled={list.length === 0} onClick={applyFill} />
          </HStack>
        </VStack>
      </Card>

      {error && <Notice tone="error">{error}</Notice>}
      <Text type="supporting" color="secondary" role="status" aria-live="polite">{list.length} {list.length === 1 ? "style" : "styles"}{list.length > LIMIT ? ` (showing the first ${LIMIT}; use search to narrow down)` : ""}</Text>

      <Card padding={0}>
        {shown.length === 0 ? (
          <VStack padding={6}><Text color="secondary" justify="center" display="block">{rows.length === 0 ? "No styles yet." : "No styles match."}</Text></VStack>
        ) : (
          <List hasDividers edge="padded" aria-label="Style prices">
            {shown.map((r) => {
              const dirty = val(r.id) !== (base[r.id] ?? "");
              return (
                <ListItem
                  key={r.id}
                  startContent={
                    <AspectRatio ratio={1} fit="cover" className="w-12 shrink-0 overflow-hidden rounded-ax-element">
                      {r.thumb
                        // eslint-disable-next-line @next/next/no-img-element
                        ? <img src={r.thumb} alt="" loading="lazy" />
                        : <VStack hAlign="center" vAlign="center" className="bg-ax-muted" aria-hidden><Gem className="size-5 text-ax-text-secondary" /></VStack>}
                    </AspectRatio>
                  }
                  label={r.style_no}
                  description={`${[r.type, r.shape].filter(Boolean).join(" · ") || "—"} · ${r.orders} ${r.orders === 1 ? "order" : "orders"}${dirty ? " · Changed, not saved" : ""}`}
                  endContent={
                    <TextInput
                      label={`Price for ${r.style_no} (US$)`}
                      isLabelHidden
                      width={128}
                      value={vals[r.id] ?? ""}
                      inputMode="decimal"
                      autoComplete="off"
                      placeholder="—"
                      status={dirty ? { type: "warning" } : undefined}
                      onChange={(v) => setVals((cur) => ({ ...cur, [r.id]: v }))}
                    />
                  }
                />
              );
            })}
          </List>
        )}
      </Card>

      <Card padding={3} className="sticky bottom-3 z-10">
        <HStack gap={3} justify="between" vAlign="center">
          <Text type="supporting" color="secondary" role="status">{changed.length > 0 ? `${changed.length} ${changed.length === 1 ? "price" : "prices"} changed, not saved yet.` : "All changes saved."}</Text>
          <Button label={`Save ${changed.length > 0 ? changed.length : ""} ${changed.length === 1 ? "price" : "prices"}`.replace(/\s+/g, " ")} variant="primary" isLoading={pending} isDisabled={changed.length === 0} onClick={save} />
        </HStack>
      </Card>
    </VStack>
  );
}
