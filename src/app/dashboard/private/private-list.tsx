"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { List, ListItem } from "@astryxdesign/core/List";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Switch } from "@astryxdesign/core/Switch";
import { Table, pixel, proportional, type TableColumn } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { EyeOff } from "lucide-react";
import { setCatalogueHidden } from "@/app/actions/private-pieces";
import { Notice } from "@/components/ui";
import { useToast } from "@/components/toast";
import type { PrivateRow } from "@/lib/private-pieces";
import { PIECE_STATE_LABEL, PieceStateTag } from "@/components/piece-state";

const STATE = { in_stock: "in_stock", held: "out", sold: "sold" } as const;
const key = (r: PrivateRow) => `${r.kind}:${r.id}`;
/** The piece as a screen reader hears it: two pieces can share a style number, so company and Sr. No. are added. */
const named = (r: PrivateRow) => `${r.title}, ${r.company}${r.srNo != null ? ` ${r.srNo}` : ""}`;
type Row = PrivateRow & { key: string } & Record<string, unknown>;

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

  if (rows.length === 0) return <Card padding={6}><Text color="secondary" justify="center" display="block">No pieces match.</Text></Card>;

  const pick = (r: PrivateRow) => <CheckboxInput label={`Select ${named(r)}`} isLabelHidden value={picked.has(key(r))} onChange={() => toggle(r)} />;
  const shown = (r: PrivateRow) => (
    <Switch label={`${named(r)}: shown in catalogue`} isLabelHidden value={!r.hidden} isDisabled={pending} onChange={() => save([r], !r.hidden)} />
  );
  const columns: TableColumn<Row>[] = [
    { key: "select", header: <Text className="sr-only">Select</Text>, width: pixel(48), renderCell: (r) => pick(r) },
    { key: "company", header: "Company" },
    { key: "srNo", header: "Sr. No.", renderCell: (r) => <Text hasTabularNumbers>{r.srNo ?? "—"}</Text> },
    { key: "title", header: "Style no. / item", width: proportional(2), renderCell: (r) => <Text><Text type="label">{r.title}</Text>{r.type && <Text color="secondary"> · {r.type}</Text>}</Text> },
    { key: "status", header: "Status", renderCell: (r) => <PieceStateTag state={STATE[r.status]} /> },
    {
      key: "hidden", header: "In catalogue?", align: "end",
      renderCell: (r) => (
        <HStack gap={2} vAlign="center" justify="end" as="span">
          {r.hidden && <EyeOff className="size-4 text-ax-text-secondary" aria-hidden />}
          <Text type="supporting" color="secondary">{r.hidden ? "Private" : "Shown"}</Text>
          {shown(r)}
        </HStack>
      ),
    },
  ];

  return (
    <VStack gap={3}>
      <HStack gap={3} vAlign="center" wrap="wrap">
        <CheckboxInput label={`Select all shown (${rows.length})`} value={allPicked ? true : chosen.length > 0 ? "indeterminate" : false} onChange={() => setPicked(allPicked ? new Set() : new Set(rows.map(key)))} />
        {chosen.length > 0 && (
          <>
            <Button label={`Make ${chosen.length} private`} variant="primary" isLoading={pending} onClick={() => save(chosen, true)} />
            <Button label={`Show ${chosen.length} in catalogue`} variant="secondary" isLoading={pending} onClick={() => save(chosen, false)} />
          </>
        )}
      </HStack>
      {error && <Notice tone="error">{error}</Notice>}

      <Card padding={0}>
        <VStack className="hidden md:flex">
          <Table<Row> data={rows.map((r) => ({ ...r, key: key(r) })) as Row[]} columns={columns} idKey="key" density="compact" hasHover aria-label="Pieces" />
        </VStack>
        <VStack className="md:hidden">
          <List hasDividers edge="padded" aria-label="Pieces">
            {rows.map((r) => (
              <ListItem
                key={key(r)}
                align="start"
                startContent={pick(r)}
                label={r.title}
                description={`${r.company}${r.srNo != null ? ` #${r.srNo}` : ""}${r.type ? ` · ${r.type}` : ""} · ${PIECE_STATE_LABEL[STATE[r.status]]}${r.hidden ? " · Private" : ""}`}
                endContent={shown(r)}
              />
            ))}
          </List>
        </VStack>
      </Card>
    </VStack>
  );
}
