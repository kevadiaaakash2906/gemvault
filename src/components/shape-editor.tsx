"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Gem } from "lucide-react";
import { AspectRatio } from "@astryxdesign/core/AspectRatio";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Pagination } from "@astryxdesign/core/Pagination";
import { SelectableCard } from "@astryxdesign/core/SelectableCard";
import { Selector } from "@astryxdesign/core/Selector";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { setStyleShapes } from "@/app/actions/styles";
import { LoadingPhoto } from "@/components/loading-photo";
import { useToast } from "@/components/toast";
import { Notice } from "@/components/ui";
import { shapeOptions, typesInOrder } from "@/lib/catalogue-filters";
import { PLAIN_SHAPES, shapeGroup } from "@/lib/diamond-shapes";
import { matchText } from "@/lib/order-search";

export type ShapeRow = { id: string; name: string; styleNo: string; type: string; shape: string; photo: string | null };
const PER_PAGE = 48;
const CLEAR = "clear";

/** Photos to tick, and one shape to give them all. Starts with the designs that have no shape yet. */
export function ShapeEditor({ rows, initial }: { rows: ShapeRow[]; initial: { q: string; show: string } }) {
  const router = useRouter();
  const toast = useToast();
  const [q, setQ] = useState(initial.q);
  const [show, setShow] = useState(initial.show);
  const [type, setType] = useState("all");
  const [page, setPage] = useState(1);
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const [shape, setShape] = useState("");
  const [saved, setSaved] = useState<Record<string, string>>({});   // shown at once, before the page has reloaded
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  const all = useMemo(() => rows.map((r) => ({ ...r, shape: saved[r.id] ?? r.shape })), [rows, saved]);
  const types = useMemo(() => typesInOrder(rows), [rows]);
  const shapes = useMemo(() => shapeOptions(all.map((r) => ({ shapes: [r.shape] }))), [all]);
  const blank = all.filter((r) => !r.shape).length;
  const list = all.filter((r) => (type === "all" || r.type === type) && matchText([r.name, r.styleNo, r.type, r.shape], q)
    && (show === "all" || (show === "none" ? !r.shape : shapeGroup(r.shape) === show)));
  const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
  const current = Math.min(page, pages);
  const visible = list.slice((current - 1) * PER_PAGE, current * PER_PAGE);

  // Only what is on screen is ever ticked, so nothing out of sight is changed by mistake.
  const look = (change: () => void) => { change(); setPicked(new Set()); };
  const filter = (change: () => void) => look(() => { change(); setPage(1); });
  const toggle = (id: string, on: boolean) => setPicked((cur) => { const next = new Set(cur); if (on) next.add(id); else next.delete(id); return next; });

  const save = () => start(async () => {
    setError(undefined);
    const value = shape === CLEAR ? "" : shape;
    const r = await setStyleShapes([...picked], value).catch(() => ({ error: "That did not save. Check your internet connection and try again.", success: undefined, done: undefined }));
    const done = r.done ?? [];
    setSaved((cur) => ({ ...cur, ...Object.fromEntries(done.map((id) => [id, value])) }));
    setPicked((cur) => new Set([...cur].filter((id) => !done.includes(id))));
    if (r.error) setError(r.error); else toast.success(r.success ?? "Saved.");
    router.refresh();
  });

  return (
    <VStack gap={4}>
      <Card padding={4}>
        <form role="search" onSubmit={(e) => e.preventDefault()} className="grid gap-3 sm:grid-cols-4 sm:items-end">
          <VStack className="sm:col-span-2"><TextInput type="search" label="Search" placeholder="Number, type or shape" value={q} hasClear autoComplete="off" onChange={(v) => filter(() => setQ(v))} /></VStack>
          <Selector label="Jewellery type" value={type} options={[{ value: "all", label: "All" }, ...types.map((t) => ({ value: t, label: t }))]} onChange={(v) => filter(() => setType(v ?? "all"))} />
          <Selector label="Show" value={show} options={[{ value: "none", label: "No shape yet" }, { value: "all", label: "All designs" }, ...shapes.map((s) => ({ value: s, label: s }))]} onChange={(v) => filter(() => setShow(v ?? "none"))} />
        </form>
      </Card>

      <HStack gap={3} justify="between" vAlign="center" wrap="wrap">
        <Text type="supporting" color="secondary" role="status" aria-live="polite">{`${list.length} ${list.length === 1 ? "design" : "designs"} shown. ${blank} of ${rows.length} still have no shape.`}</Text>
        <Button label={picked.size ? "Untick all" : "Tick all on this page"} variant="ghost" isDisabled={!visible.length || pending}
          onClick={() => setPicked(picked.size ? new Set() : new Set(visible.map((r) => r.id)))} />
      </HStack>

      {visible.length === 0 ? (
        <Card padding={6}><Text color="secondary" justify="center" display="block">{!rows.length ? "No made-to-order designs yet." : !blank && show === "none" ? "Every design has a shape." : "No designs match."}</Text></Card>
      ) : (
        <ul aria-label="Designs" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {visible.map((r) => (
            <li key={r.id} className="relative">
              <SelectableCard label={`${r.name}, ${r.shape || "no shape"}`} padding={0} isSelected={picked.has(r.id)} isDisabled={pending} onChange={(on) => toggle(r.id, on)}>
                <AspectRatio ratio={1} fit="cover">
                  {r.photo
                    ? <LoadingPhoto src={r.photo} alt="" loading="lazy" />
                    : <VStack hAlign="center" vAlign="center" className="bg-ax-muted"><Gem className="size-6 text-ax-text-secondary" aria-hidden /></VStack>}
                </AspectRatio>
                {picked.has(r.id) && <VStack className="pointer-events-none absolute right-2 top-2 rounded-full bg-ax-accent p-1 text-white ring-2 ring-white" aria-hidden><Check className="size-4" /></VStack>}
                <VStack gap={0.5} padding={3}>
                  <Text type="label" className="truncate">{r.name}</Text>
                  {r.styleNo && <Text type="supporting" color="secondary" className="truncate">{r.styleNo}</Text>}
                  <Text type="supporting" color="secondary" className="truncate">{r.shape || "No shape"}</Text>
                </VStack>
              </SelectableCard>
            </li>
          ))}
        </ul>
      )}
      {pages > 1 && <Pagination page={current} totalPages={pages} onChange={(p) => look(() => setPage(p))} label="Design pages" />}
      {error && <Notice tone="error">{error}</Notice>}

      <Card padding={3} className="sticky bottom-3 z-10">
        <HStack gap={3} justify="between" vAlign="end" wrap="wrap">
          <Selector label={picked.size ? `Shape for ${picked.size} ticked` : "Shape (tick designs first)"} value={shape || undefined} placeholder="Choose a shape"
            options={[...PLAIN_SHAPES.map((s) => ({ value: s, label: s })), { value: CLEAR, label: "No shape (clear it)" }]} onChange={(v) => setShape(v ?? "")} />
          <Button label={picked.size ? `Save ${picked.size} ${picked.size === 1 ? "design" : "designs"}` : "Save"} variant="primary" isLoading={pending} isDisabled={!picked.size || !shape} onClick={save} />
        </HStack>
      </Card>
    </VStack>
  );
}
