import type { ReactNode } from "react";
import { Card } from "@astryxdesign/core/Card";
import { VStack } from "@astryxdesign/core/Stack";
import { Heading } from "@astryxdesign/core/Text";

/** One group of a form: a card holding a fieldset, its heading as the legend, then the fields. */
export function FormSection({ title, id, children }: { title: string; id?: string; children: ReactNode }) {
  return (
    <Card padding={6}>
      <fieldset id={id} className="min-w-0 scroll-mt-20">
        <legend className="mb-4"><Heading level={2}>{title}</Heading></legend>
        <VStack gap={4}>
          {children}
        </VStack>
      </fieldset>
    </Card>
  );
}
