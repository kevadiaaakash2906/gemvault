"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { saveExpense } from "@/app/actions/ledger";
import { expenseSchema, type ExpenseValues } from "@/lib/validation";
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Button, Field, Notice } from "@/components/ui";

export function ExpenseForm({ initial, categories }: { initial: ExpenseValues; categories: string[] }) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string>();
  const [pending, start] = useTransition();
  const { register, handleSubmit, formState: { errors } } = useForm<ExpenseValues>({ resolver: zodResolver(expenseSchema), defaultValues: initial });
  const onSubmit = (values: ExpenseValues) =>
    start(async () => {
      setServerError(undefined);
      const r = await saveExpense(values);
      if (r.error) return setServerError(r.error);
      router.push("/dashboard/expenses");
      router.refresh();
    });
  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="max-w-2xl space-y-5">
      {serverError && <Notice tone="error">{serverError}</Notice>}
      <input type="hidden" {...register("id")} />
      <Card padding={6}>
      <VStack gap={4}>
      <Grid columns={{ minWidth: 240, repeat: "fit" }} gap={4}>
        <Field id="expense_date" label="Date" type="date" error={errors.expense_date?.message} {...register("expense_date")} />
        <Field id="category" label="Category" list="cats" error={errors.category?.message} {...register("category")} />
        <Field id="amount" label="Amount (US$)" inputMode="decimal" error={errors.amount?.message} {...register("amount")} />
        <Field id="seller" label="Seller" error={errors.seller?.message} {...register("seller")} />
      </Grid>
      <datalist id="cats">{categories.map((c) => <option key={c} value={c} />)}</datalist>
      <Field id="description" label="Description" error={errors.description?.message} {...register("description")} />
      <Field id="notes" label="Notes" error={errors.notes?.message} {...register("notes")} />
      </VStack>
      </Card>
      <HStack gap={3}><Button type="submit" loading={pending}>Save expense</Button><Button type="button" variant="ghost" onClick={() => router.back()}>Cancel</Button></HStack>
    </form>
  );
}
