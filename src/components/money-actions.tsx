"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { ActionResult } from "@/app/actions/auth";
import { acceptMoney, cancelMoney, deleteMoney, rejectMoney, reverseMoney } from "@/app/actions/money";
import { Button, Field, Notice } from "@/components/ui";
import { useToast } from "@/components/toast";
import type { MoneyStatus } from "@/lib/money";
import { Button as AxButton } from "@astryxdesign/core/Button";
import { MoreMenu } from "@astryxdesign/core/MoreMenu";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";

type Mode = "reject" | "cancel" | "reverse" | "delete";

/** The buttons on one transfer: accept or reject (the person it was sent to), cancel (the sender, or the owner), reverse and delete (the owner). */
export function MoneyActions({ id, status, isReceiver, isSender, isOwner }: { id: string; status: MoneyStatus; isReceiver: boolean; isSender: boolean; isOwner: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [mode, setMode] = useState<Mode | null>(null);
  const [reason, setReason] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  const canAccept = status === "pending" && isReceiver;
  const canCancel = status === "pending" && (isSender || isOwner);
  const canReverse = status === "accepted" && isOwner;
  const canDelete = isOwner;
  if (!canAccept && !canCancel && !canReverse && !canDelete) return null;
  const reasonNeeded = mode === "reject" || mode === "reverse" || (mode === "cancel" && !isSender);

  function run(fn: (v: unknown) => Promise<ActionResult>, payload: unknown) {
    setError(undefined);
    start(async () => {
      const r = await fn(payload);
      if (r.error) { setError(r.error); return; }
      toast.success(r.success ?? "Done.");
      setMode(null); setReason(""); setPassword("");
      router.refresh();
    });
  }
  const confirm = () => (mode === "delete" ? run(deleteMoney, { id, password }) : run(mode === "reject" ? rejectMoney : mode === "reverse" ? reverseMoney : cancelMoney, { id, reason }));
  const labels = { reject: "Reject", cancel: "Cancel transfer", reverse: "Reverse", delete: "Delete from ledger" } as const;

  // Accept and Reject are the receiver's everyday choice and stay as buttons. Cancel, Reverse and Delete are rarer:
  // they sit in a "More" menu, unless one of them is the only thing this person can do here.
  const extra = [
    canCancel && { label: "Cancel transfer", onClick: () => setMode("cancel") },
    canReverse && { label: "Reverse", onClick: () => setMode("reverse") },
    canDelete && { label: "Delete from ledger", onClick: () => setMode("delete") },
  ].filter((x): x is { label: string; onClick: () => void } => !!x);

  return (
    <VStack gap={2} as="span">
      {!mode && (
        <HStack gap={2} wrap="wrap" vAlign="center" as="span">
          {canAccept && <Button onClick={() => run(acceptMoney, { id })} loading={pending}>Accept</Button>}
          {canAccept && <Button variant="ghost" onClick={() => setMode("reject")}>Reject</Button>}
          {!canAccept && extra.length === 1 && <AxButton size="sm" variant="ghost" label={extra[0].label} onClick={extra[0].onClick} />}
          {(canAccept ? extra.length > 0 : extra.length > 1) && <MoreMenu items={extra} label="More actions for this transfer" size="sm" />}
        </HStack>
      )}
      {mode && (
        <VStack gap={2} padding={3} className="rounded-ax-element bg-ax-muted">
          {mode === "delete" ? (
            <>
              <Text type="supporting">Delete this transfer from the ledger? It disappears from the list and the totals, so mistakes and tests are not logged. A copy is kept in the audit log.</Text>
              <Field id={`pw-${id}`} label="Your password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </>
          ) : reasonNeeded
            ? <Field id={`reason-${id}`} label={mode === "reject" ? "Why? (for example: not received)" : "Reason"} value={reason} maxLength={300} onChange={(e) => setReason(e.target.value)} />
            : <Text type="supporting">Cancel this transfer? It will not be logged.</Text>}
          <HStack gap={2} wrap="wrap">
            <Button variant="danger" onClick={confirm} loading={pending}>{labels[mode]}</Button>
            <Button variant="ghost" onClick={() => { setMode(null); setReason(""); setPassword(""); setError(undefined); }}>Back</Button>
          </HStack>
        </VStack>
      )}
      {error && <Notice tone="error">{error}</Notice>}
    </VStack>
  );
}
