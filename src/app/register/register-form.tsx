"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { registerBuyer } from "@/app/actions/auth";
import { registerBuyerSchema, type RegisterBuyerValues } from "@/lib/buyer-access";
import { Button, Field, Notice } from "@/components/ui";

/** `interest` is the piece the person tapped on the website, sent along with the request. */
export function RegisterForm({ interest = null }: { interest?: string | null }) {
  const [result, setResult] = useState<{ error?: string; success?: string }>();
  const [pending, start] = useTransition();
  const { register, handleSubmit, formState: { errors } } = useForm<RegisterBuyerValues>({ resolver: zodResolver(registerBuyerSchema) });

  const onSubmit = (values: RegisterBuyerValues) => start(async () => setResult(await registerBuyer({ ...values, interest: interest ?? undefined })));

  if (result?.success) return <Notice tone="success">{result.success}</Notice>;

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5" autoComplete="off">
      {result?.error && <Notice tone="error">{result.error}</Notice>}
      <Field id="company" label="Company name" error={errors.company?.message} {...register("company")} />
      <Field id="email" label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
      <Field id="password" label="Password" type="password" autoComplete="new-password" hint="At least 10 characters, with letters and numbers." error={errors.password?.message} {...register("password")} />
      <Field id="confirm" label="Repeat password" type="password" autoComplete="new-password" error={errors.confirm?.message} {...register("confirm")} />
      <Button type="submit" loading={pending} className="w-full min-h-11">Request access</Button>
    </form>
  );
}
