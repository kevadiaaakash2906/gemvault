"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addPvExpense, deletePvExpense } from "@/app/actions/pv-expenses";
import { Button, Field, Notice } from "@/components/ui";
import { useToast } from "@/components/toast";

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
    <form onSubmit={submit} className="space-y-4 rounded-md border border-gold-soft bg-white p-4 sm:p-5" autoComplete="off">
      <div>
        <h2 className="font-display text-xl text-forest">Log an expense</h2>
        <p className="text-sm text-ink-soft">Amounts are in rupees. This is only a record: it is not added into any total, profit or report.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="pvx-date" label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
        <Field id="pvx-amount" label="Amount (₹)" inputMode="decimal" placeholder="150.00" value={amount} onChange={(e) => setAmount(e.target.value)} required />
        <Field id="pvx-desc" label="Description" maxLength={200} value={description} onChange={(e) => setDescription(e.target.value)} required />
        <Field id="pvx-notes" label="Notes (optional)" maxLength={300} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>
      {error && <Notice tone="error">{error}</Notice>}
      <Button type="submit" loading={pending}>Save expense</Button>
    </form>
  );
}

export function PvExpenseDelete({ id }: { id: string }) {
  const router = useRouter();
  const toast = useToast();
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  return (
    <div>
      <Button variant="ghost" loading={pending} className="md:min-h-9 md:px-3"
        onClick={() => window.confirm("Delete this expense? A copy is kept in the audit log.") && start(async () => {
          const r = await deletePvExpense({ id });
          if (r.error) setError(r.error); else { toast.success(r.success ?? "Deleted."); router.refresh(); }
        })}>Delete</Button>
      {error && <Notice tone="error">{error}</Notice>}
    </div>
  );
}
