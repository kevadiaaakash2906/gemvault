"use client";

import { useRef, useState, useTransition } from "react";
import { Columns3 } from "lucide-react";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxList, CheckboxListItem } from "@astryxdesign/core/CheckboxList";
import { Popover } from "@astryxdesign/core/Popover";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { saveColumns } from "@/app/actions/columns";
import { useToast } from "@/components/toast";
import { hiddenCss, type ColumnDef, type TableKey } from "@/lib/columns";

/** "Columns" menu: tick the columns you want to see. Each change is saved to your account straight away. */
export function ColumnPicker({ table, columns, initialHidden }: { table: TableKey; columns: ColumnDef[]; initialHidden: string[] }) {
  const [hidden, setHidden] = useState<string[]>(initialHidden);
  const [status, setStatus] = useState<{ tone: "ok" | "error"; text: string }>();
  const [pending, start] = useTransition();
  const latest = useRef(0);
  const toast = useToast();

  const update = (next: string[]) => {
    setHidden(next);
    setStatus(undefined);
    const mine = ++latest.current;
    start(async () => {
      const r = await saveColumns({ table, hidden: next });
      if (mine !== latest.current) return;   // a newer change has already been sent
      if (r.error) setStatus({ tone: "error", text: r.error });
      else toast.success("Column layout saved");
    });
  };
  const shown = columns.filter((c) => !hidden.includes(c.key)).length;
  const checked = columns.filter((c) => c.locked || !hidden.includes(c.key)).map((c) => c.key);

  const content = (
    <VStack gap={3} width={288}>
      <Text type="supporting" color="secondary">Tick the columns to show. Your choice is saved to your account and follows you to any computer.</Text>
      <VStack isScrollable className="max-h-72">
        <CheckboxList
          label="Columns to show"
          isLabelHidden
          density="compact"
          value={checked}
          onChange={(values) => update(columns.filter((c) => !c.locked && !values.includes(c.key)).map((c) => c.key))}
        >
          {columns.map((c) => <CheckboxListItem key={c.key} value={c.key} label={c.locked ? `${c.label} (always shown)` : c.label} isDisabled={c.locked} />)}
        </CheckboxList>
      </VStack>
      <HStack gap={2} justify="between" vAlign="center">
        <Button size="sm" label="Show all" isDisabled={hidden.length === 0 || pending} onClick={() => update([])} />
        <Text type="supporting" color={status?.tone === "error" ? "primary" : "secondary"} role="status" aria-live="polite">{pending ? "Saving…" : status?.text ?? ""}</Text>
      </HStack>
    </VStack>
  );

  return (
    <>
      <style>{hiddenCss(table, hidden)}</style>
      <Popover content={content} label="Choose columns" placement="below" alignment="end" padding={4}>
        <Button
          label="Columns"
          icon={<Columns3 className="size-4" aria-hidden />}
          endContent={hidden.length > 0 ? <Text type="supporting" hasTabularNumbers>{shown}/{columns.length}</Text> : undefined}
        />
      </Popover>
    </>
  );
}
