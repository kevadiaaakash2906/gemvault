"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Link } from "@astryxdesign/core/Link";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Token } from "@astryxdesign/core/Token";
import { deleteBuyerRequest, setBuyerRequestStatus } from "@/app/actions/buyer-requests";
import { Notice } from "@/components/ui";
import { useToast } from "@/components/toast";
import { REQUEST_KIND_SHORT, type RequestRow, type RequestStatus } from "@/lib/buyer-requests";

const when = (ts: string) => new Date(ts).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
const STATUS_DOT = { new: "accent", done: "success", declined: "neutral" } as const;
const STATUS_TEXT: Record<RequestStatus, string> = { new: "New", done: "Done", declined: "Declined" };

/** One buyer request in the dashboard inbox: what they asked for, buttons to mark it done or declined with a reply, and (owners) delete. */
export function BuyerRequestRow({ row, canManage, canDelete = false }: { row: RequestRow; canManage: boolean; canDelete?: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [reply, setReply] = useState(row.staff_note ?? "");
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const pieces = row.items.reduce((n, i) => n + i.qty, 0);
  const who = row.buyer_name ?? row.full_name ?? row.email;

  const set = (status: RequestStatus) => start(async () => {
    setError(undefined);
    const r = await setBuyerRequestStatus({ id: row.id, status, staffNote: reply.trim() || undefined });
    if (r.error) setError(r.error); else { toast.success(r.success ?? "Saved."); router.refresh(); }
  });

  const remove = () => {
    if (!window.confirm(`Delete this request from ${who} for good? The buyer will no longer see it under My requests. This cannot be undone.`)) return;
    start(async () => {
      setError(undefined);
      const r = await deleteBuyerRequest({ id: row.id });
      if (r.error) setError(r.error); else { toast.success(r.success ?? "Deleted."); router.refresh(); }
    });
  };

  return (
    <li>
      <Card padding={5}>
        <VStack gap={4} as="section" aria-label={`Request from ${who}`}>
          <HStack gap={3} justify="between" vAlign="start" wrap="wrap">
            <VStack gap={0.5}>
              <Text type="label">{who}</Text>
              {(row.buyer_name || row.full_name) && <Link href={`mailto:${row.email}`} type="supporting">{row.email}</Link>}
              <Text type="supporting" color="secondary">{when(row.created_at)} · {row.items.length} {row.items.length === 1 ? "design" : "designs"}, {pieces} {pieces === 1 ? "piece" : "pieces"}</Text>
            </VStack>
            <HStack gap={2} vAlign="center" wrap="wrap">
              <Text type="supporting" weight="medium">{REQUEST_KIND_SHORT[row.kind]}</Text>
              <Text type="supporting" color="secondary" aria-hidden>·</Text>
              <HStack gap={1.5} vAlign="center" as="span">
                <StatusDot variant={STATUS_DOT[row.status]} label={STATUS_TEXT[row.status]} />
                <Text type="supporting" color={row.status === "new" ? "primary" : "secondary"}>{STATUS_TEXT[row.status]}{row.handled_by_name && row.status !== "new" ? ` by ${row.handled_by_name}` : ""}</Text>
              </HStack>
            </HStack>
          </HStack>

          <HStack gap={2} wrap="wrap" as="ul" aria-label="Designs asked for">
            {row.items.map((i) => (
              <li key={`${i.kind}:${i.title}`}>
                <Token label={`${i.title}${i.style_no ? ` (${i.style_no})` : ""}${i.kind === "Trading" ? " (trading)" : ""}${i.qty > 1 ? ` × ${i.qty}` : ""}`} />
              </li>
            ))}
          </HStack>
          {row.note && (
            <Card variant="muted" padding={3}>
              <Text type="supporting" className="whitespace-pre-line"><Text type="supporting" weight="medium">Buyer&apos;s note: </Text>{row.note}</Text>
            </Card>
          )}

          {canManage ? (
            <VStack gap={3}>
              <TextArea label={`Reply to ${who}`} description="Optional. They see it under My requests." rows={2} maxLength={500} value={reply} onChange={setReply} />
              <HStack gap={2} wrap="wrap">
                {row.status !== "done" && <Button label="Mark done" variant="primary" isLoading={pending} onClick={() => set("done")} />}
                {row.status !== "declined" && <Button label="Decline" variant="secondary" isLoading={pending} onClick={() => set("declined")} />}
                {row.status !== "new" && <Button label="Move back to new" variant="secondary" isLoading={pending} onClick={() => set("new")} />}
                {row.status !== "new" && reply.trim() !== (row.staff_note ?? "") && <Button label="Save reply" variant="secondary" isLoading={pending} onClick={() => set(row.status)} />}
                {canDelete && <Button label="Delete" variant="destructive" isLoading={pending} onClick={remove} className="sm:ml-auto" />}
              </HStack>
            </VStack>
          ) : (
            <>
              {row.staff_note && <Text type="supporting"><Text type="supporting" color="secondary">Reply: </Text>{row.staff_note}</Text>}
              {canDelete && <HStack><Button label="Delete" variant="destructive" isLoading={pending} onClick={remove} /></HStack>}
            </>
          )}
          {error && <Notice tone="error">{error}</Notice>}
        </VStack>
      </Card>
    </li>
  );
}
