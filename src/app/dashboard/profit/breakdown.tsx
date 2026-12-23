import { Card } from "@astryxdesign/core/Card";
import { Link as TextLink } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { VStack } from "@astryxdesign/core/Stack";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { usd } from "@/lib/ledger";

export type BreakdownRow = { key: string; name: string; href?: string; sold: number; noCost: number; sales: number; cells: string[]; profit: number };

const end = "text-end";
const soldNote = (r: BreakdownRow) => `${r.sold} sold${r.noCost > 0 ? ` · ${r.noCost} without cost` : ""}`;

/** Profit split by month or by buyer: one row each, with a bar for its profit beside the best row's. `heads` name the `cells`, "" is an empty one. */
export function Breakdown({ label, nameHead, heads, profitHead, rows }: { label: string; nameHead: string; heads: string[]; profitHead: string; rows: BreakdownRow[] }) {
  if (rows.length === 0) return <Card padding={6}><Text color="secondary">Nothing sold yet.</Text></Card>;
  const max = Math.max(1, ...rows.map((r) => Math.abs(r.profit)));
  const amount = (r: BreakdownRow) => <Text type="label" hasTabularNumbers className={r.profit < 0 ? "text-ax-error" : undefined}>{usd.format(r.profit)}</Text>;
  const bar = (r: BreakdownRow) => <ProgressBar label={`${r.name}: size beside the biggest`} isLabelHidden value={(Math.abs(r.profit) / max) * 100} variant={r.profit < 0 ? "error" : "accent"} />;
  return (
    <Card padding={0}>
      <VStack className="hidden xl:flex">
        <Table aria-label={label} density="compact" hasHover>
          <TableHeader>
            <TableRow isHeaderRow>
              <TableHeaderCell scope="col">{nameHead}</TableHeaderCell>
              {["Sales", ...heads, profitHead].map((h) => <TableHeaderCell key={h} scope="col" className={end}>{h}</TableHeaderCell>)}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.key}>
                <TableHeaderCell scope="row">
                  <VStack gap={0}>
                    {r.href ? <TextLink href={r.href} type="label">{r.name}</TextLink> : <Text type="label">{r.name}</Text>}
                    <Text type="supporting" color="secondary">{soldNote(r)}</Text>
                  </VStack>
                </TableHeaderCell>
                <TableCell className={end}><Text hasTabularNumbers>{usd.format(r.sales)}</Text></TableCell>
                {r.cells.map((c, i) => <TableCell key={heads[i]} className={end}><Text hasTabularNumbers color={c ? "primary" : "secondary"}>{c || "–"}</Text></TableCell>)}
                <TableCell className={end}><VStack gap={1}>{amount(r)}{bar(r)}</VStack></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </VStack>
      <VStack className="xl:hidden">
        <List hasDividers edge="padded" aria-label={label}>
          {rows.map((r) => (
            <ListItem
              key={r.key}
              href={r.href}
              align="start"
              label={r.name}
              description={
                <VStack gap={1} as="span">
                  <Text type="supporting" color="secondary">{soldNote(r)} · sales {usd.format(r.sales)}</Text>
                  <Text type="supporting" color="secondary">{r.cells.flatMap((c, i) => (c ? [`${heads[i]} ${c}`] : [])).join(" · ")}</Text>
                  {bar(r)}
                </VStack>
              }
              endContent={amount(r)}
            />
          ))}
        </List>
      </VStack>
    </Card>
  );
}
