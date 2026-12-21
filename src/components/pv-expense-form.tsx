"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addPvExpense, deletePvExpense } from "@/app/actions/pv-expenses";
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { List, ListItem } from "@astryxdesign/core/List";
import { Table, type TableColumn } from "@astryxdesign/core/Table";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Heading, Text } from "@astryxdesign/core/Text";
import { Button, Field, Notice } from "@/components/ui";
import { useToast } from "@/components/toast";
import { fmtDate, num } from "@/lib/ledger";

export function PvExpenseForm() {
  const router = useRouter();
  const toast = useToast();
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState("Delivery charges");
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(undefined);
    start(async () => {
      const r = await addPvExpense({ expense_date: date, description, amount, notes });
      if (r.error) { setError(r.error); return; }
      toast.success(r.success ?? "Logged.");
      setAmount(""); setNotes("");
      router.refresh();
    });
  }

  return (
    <Card padding={6}>
    <form onSubmit={submit} autoComplete="off">
      <VStack gap={4}>
      <VStack gap={1}>
        <Heading level={2}>Log an expense</Heading>
        <Text type="supporting" color="secondary">Amounts are in rupees. This is only a record: it is not added into any total, profit or report.</Text>
      </VStack>
      <Grid columns={{ minWidth: 220, repeat: "fit" }} gap={4}>
        <Field id="pvx-date" label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
        <Field id="pvx-amount" label="Amount (₹)" inputMode="decimal" placeholder="150.00" value={amount} onChange={(e) => setAmount(e.target.value)} required />
        <Field id="pvx-desc" label="Description" maxLength={200} value={description} onChange={(e) => setDescription(e.target.value)} required />
        <Field id="pvx-notes" label="Notes (optional)" maxLength={300} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </Grid>
      {error && <Notice tone="error">{error}</Notice>}
      <HStack><Button type="submit" loading={pending}>Save expense</Button></HStack>
      </VStack>
    </form>
    </Card>
  );
}

export function PvExpenseDelete({ id, what }: { id: string; what: string }) {
  const router = useRouter();
  const toast = useToast();
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  return (
    <VStack gap={2} hAlign="end" as="span">
      <Button variant="ghost" loading={pending} aria-label={`Delete ${what}`}
        onClick={() => window.confirm("Delete this expense? A copy is kept in the audit log.") && start(async () => {
          const r = await deletePvExpense({ id });
          if (r.error) setError(r.error); else { toast.success(r.success ?? "Deleted."); router.refresh(); }
        })}>Delete</Button>
      {error && <Notice tone="error">{error}</Notice>}
    </VStack>
  );
}

export type PvExpenseRow = { id: string; sr_no: number; expense_date: string; description: string; amount_inr: number; notes: string | null };
type Row = PvExpenseRow & Record<string, unknown>;
const rupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 });

/** The log: an Astryx table on wide screens, a divided list on phones; each entry can be deleted. */
export function PvExpensesTable({ rows }: { rows: PvExpenseRow[] }) {
  const empty = <VStack padding={6}><Text color="secondary" justify="center" display="block">Nothing logged yet.</Text></VStack>;
  const what = (r: PvExpenseRow) => `${r.description}, ${fmtDate(r.expense_date)}`;
  const columns: TableColumn<Row>[] = [
    { key: "expense_date", header: "Date", renderCell: (r) => <Text type="supporting" color="secondary">{fmtDate(r.expense_date)}</Text> },
    { key: "description", header: "Description" },
    { key: "amount_inr", header: "Amount", align: "end", renderCell: (r) => <Text type="label" hasTabularNumbers>{rupees.format(num(r.amount_inr))}</Text> },
    { key: "notes", header: "Notes", renderCell: (r) => <Text type="supporting" color="secondary">{r.notes ?? ""}</Text> },
    { key: "id", header: <Text className="sr-only">Actions</Text>, align: "end", renderCell: (r) => <PvExpenseDelete id={r.id} what={what(r)} /> },
  ];
  return (
    <Card padding={0}>
      <VStack className="hidden md:flex">
        <Table<Row> data={rows as Row[]} columns={columns} idKey="id" density="compact" hasHover aria-label="My expenses" emptyState={empty} />
      </VStack>
      <VStack className="md:hidden">
        {rows.length === 0 ? empty : (
          <List hasDividers edge="padded" aria-label="My expenses">
            {rows.map((r) => (
              <ListItem
                key={r.id}
                align="start"
                label={r.description}
                description={<VStack gap={2} as="span"><Text type="supporting" color="secondary">{fmtDate(r.expense_date)}{r.notes ? ` · ${r.notes}` : ""}</Text><PvExpenseDelete id={r.id} what={what(r)} /></VStack>}
                endContent={<Text type="label" hasTabularNumbers>{rupees.format(num(r.amount_inr))}</Text>}
              />
            ))}
          </List>
        )}
      </VStack>
    </Card>
  );
}
