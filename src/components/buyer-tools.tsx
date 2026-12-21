"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { mergeBuyers, renameBuyer } from "@/app/actions/buyers";
import { Button, Field, Notice } from "@/components/ui";
import { useToast } from "@/components/toast";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack, VStack } from "@astryxdesign/core/Stack";

/** Owner only: rename a buyer. */
export function RenameBuyer({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const toast = useToast();
  const [value, setValue] = useState(name);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setError(undefined);
        start(async () => {
          const r = await renameBuyer({ id, name: value });
          if (r.error) setError(r.error); else { toast.success("Buyer renamed."); router.refresh(); }
        });
      }}
      className="space-y-3"
    >
      <Grid columns={{ minWidth: 220, repeat: "fit" }} gap={3} align="end">
        <Field id="buyer-name" label="Buyer name" value={value} onChange={(e) => setValue(e.target.value)} maxLength={120} required />
        <HStack><Button type="submit" variant="ghost" loading={pending} disabled={value.trim() === name}>Rename</Button></HStack>
      </Grid>
      {error && <Notice tone="error">{error}</Notice>}
    </form>
  );
}

/** Owner only: fold a duplicate buyer into the one to keep. All of its memos move across. */
export function MergeBuyers({ from, into }: { from: { id: string; name: string }; into: { id: string; name: string } }) {
  const router = useRouter();
  const toast = useToast();
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  return (
    <VStack gap={2} as="span">
      <Button
        type="button"
        variant="ghost"
        loading={pending}
        onClick={() =>
          window.confirm(`Merge "${from.name}" into "${into.name}"?\n\nAll memos of "${from.name}" move to "${into.name}" and the name "${from.name}" is removed. This cannot be undone (a record is kept in the audit log).`) &&
          start(async () => {
            setError(undefined);
            const r = await mergeBuyers({ from: from.id, into: into.id });
            if (r.error) setError(r.error); else { toast.success("Buyers merged."); router.refresh(); }
          })
        }
      >
        Keep “{into.name}”
      </Button>
      {error && <Notice tone="error">{error}</Notice>}
    </VStack>
  );
}
