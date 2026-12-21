"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@astryxdesign/core/Card";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Table, type TableColumn } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { buildQuery, num, usd } from "@/lib/ledger";
import { matchText } from "@/lib/order-search";

export type BuyerRow = { id: string; name: string; memos: number; billed: number; paid: number; due: number };
type Row = BuyerRow & Record<string, unknown>;

const money = (v: number, strong?: boolean) => <Text type={strong ? "label" : "body"} hasTabularNumbers color={strong && v <= 0 ? "secondary" : "primary"}>{usd.format(v)}</Text>;
const COLUMNS: TableColumn<Row>[] = [
  { key: "name", header: "Buyer", renderCell: (b) => <Link href={`/dashboard/buyers/${b.id}`} type="label">{b.name}</Link> },
  { key: "memos", header: "Memos", align: "end", renderCell: (b) => <Text hasTabularNumbers>{num(b.memos)}</Text> },
  { key: "billed", header: "Total billed", align: "end", renderCell: (b) => money(num(b.billed)) },
  { key: "paid", header: "Total paid", align: "end", renderCell: (b) => money(num(b.paid)) },
  { key: "due", header: "Balance due", align: "end", renderCell: (b) => money(num(b.due), true) },
];

/** Every buyer, searchable by name: an Astryx table on wide screens, a divided list on phones. */
export function BuyersBrowser({ rows, initialQ }: { rows: BuyerRow[]; initialQ: string }) {
  const [q, setQ] = useState(initialQ);
  const shown = useMemo(() => rows.filter((b) => matchText([b.name], q)), [rows, q]);

  useEffect(() => {
    window.history.replaceState(null, "", `/dashboard/buyers${buildQuery({ q: q.trim() || undefined })}`);
  }, [q]);

  const empty = <Text color="secondary" justify="center" display="block">No buyers match. Try another name.</Text>;

  return (
    <>
      <Card padding={4}>
        <form role="search" onSubmit={(e) => e.preventDefault()}>
          <TextInput type="search" label="Search buyer" placeholder="Buyer name" value={q} hasClear onChange={setQ} />
        </form>
      </Card>
      <Text type="supporting" color="secondary" role="status" aria-live="polite">{shown.length === rows.length ? `${rows.length} buyers` : `Showing ${shown.length} of ${rows.length} buyers`}</Text>

      <Card padding={0}>
        <VStack className="hidden lg:flex">
          <Table<Row> data={shown as Row[]} columns={COLUMNS} idKey="id" density="compact" hasHover aria-label="Buyers" emptyState={empty} />
        </VStack>
        <VStack className="lg:hidden">
          {shown.length === 0 ? <VStack padding={6}>{empty}</VStack> : (
            <List hasDividers edge="padded" aria-label="Buyers">
              {shown.map((b) => (
                <ListItem
                  key={b.id}
                  href={`/dashboard/buyers/${b.id}`}
                  label={b.name}
                  description={`${num(b.memos)} ${num(b.memos) === 1 ? "memo" : "memos"} · billed ${usd.format(num(b.billed))}`}
                  endContent={
                    <HStack gap={1} vAlign="center" as="span">
                      {num(b.due) > 0 ? <Text type="label" hasTabularNumbers>owes {usd.format(num(b.due))}</Text> : <Text type="supporting" color="secondary">Nothing due</Text>}
                    </HStack>
                  }
                />
              ))}
            </List>
          )}
        </VStack>
      </Card>
    </>
  );
}
