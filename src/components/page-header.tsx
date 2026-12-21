import type { ReactNode } from "react";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Heading, Text } from "@astryxdesign/core/Text";

/** The top of a staff page: the title (Cormorant), an optional one-line description, and the page's actions on the right. */
export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <HStack gap={3} justify="between" vAlign="end" wrap="wrap">
      <VStack gap={1}>
        <Heading level={1} type="display-2">{title}</Heading>
        {description && <Text color="secondary">{description}</Text>}
      </VStack>
      {actions && <HStack gap={2} wrap="wrap">{actions}</HStack>}
    </HStack>
  );
}
