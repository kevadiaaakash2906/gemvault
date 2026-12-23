"use client";

import { useState } from "react";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { MoreMenu } from "@astryxdesign/core/MoreMenu";
import { VStack } from "@astryxdesign/core/Stack";
import { DeleteForm } from "@/components/delete-permanently";

/** The memo's rare action, kept out of the way: delete it. */
export function MemoMenu({ id, memoNo, blocked }: { id: string; memoNo: string; blocked?: string }) {
  const [isOpen, setOpen] = useState(false);
  return (
    <>
      <MoreMenu label="More for this memo" variant="secondary" alignment="end" items={[{ label: "Delete memo", variant: "destructive", onClick: () => setOpen(true) }]} />
      <Dialog isOpen={isOpen} onOpenChange={setOpen} width={440}>
        <DialogHeader title={`Delete memo ${memoNo}`} onOpenChange={setOpen} />
        <VStack paddingInline={4} className="pb-4">
          <DeleteForm kind="memo" id={id} redirectTo="/dashboard/memos" blocked={blocked}
            lines={["The memo, its payments and its return records are removed for good.", "Only an empty memo can be deleted, so no sale is lost.", "A full copy is kept in the audit log."]} />
        </VStack>
      </Dialog>
    </>
  );
}
