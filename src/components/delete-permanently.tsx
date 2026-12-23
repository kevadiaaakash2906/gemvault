"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteMemo, deleteReturn } from "@/app/actions/ledger";
import { Button, Field, Notice } from "@/components/ui";
import { VStack } from "@astryxdesign/core/Stack";

type Props = { kind: "memo" | "return"; id: string; lines: string[]; redirectTo: string; blocked?: string };

/** What deleting a memo or a return does, then the person's own login password to confirm it (or why it can't be deleted yet). */
export function DeleteForm({ kind, id, lines, redirectTo, blocked }: Props) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(undefined);
    start(async () => {
      const r = await (kind === "memo" ? deleteMemo : deleteReturn)({ id, password });
      setPassword("");
      if (r.error) setError(r.error);
      else router.push(redirectTo);
    });
  }

  if (blocked) return <Notice tone="error">{blocked}</Notice>;
  return (
    <VStack gap={4}>
      <ul className="list-disc space-y-1 pl-5 text-sm text-ax-text">{lines.map((l) => <li key={l}>{l}</li>)}</ul>
      <form onSubmit={submit} className="space-y-4" autoComplete="off">
        <Field id={`delete-${kind}-password`} label="Your password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)}
          hint="Your own login password. It confirms this is not a mistake." required />
        {error && <Notice tone="error">{error}</Notice>}
        <Button type="submit" variant="danger" loading={pending}>Delete permanently</Button>
      </form>
    </VStack>
  );
}

/** The delete form behind a line that opens, at the foot of a page. */
export function DeletePermanently({ title, ...form }: Props & { title: string }) {
  return (
    <details className="rounded-ax-element border border-ax-error/40 bg-ax-surface">
      <summary className="flex min-h-11 cursor-pointer items-center px-4 text-sm font-semibold text-ax-error">{title}</summary>
      <VStack padding={4} className="fade-in border-t border-ax-error/30"><DeleteForm {...form} /></VStack>
    </details>
  );
}
