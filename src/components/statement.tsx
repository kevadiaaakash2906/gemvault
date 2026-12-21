import { Divider } from "@astryxdesign/core/Divider";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { usd } from "@/lib/ledger";

/** One line of an account statement: a label (with an optional note) on the left, the amount on the right. */
export function StatementLine({ label, value, note, isTotal }: { label: string; value: string; note?: string; isTotal?: boolean }) {
  return (
    <HStack gap={4} justify="between" vAlign="end" paddingBlock={2}>
      <VStack gap={0}>
        <Text type={isTotal ? "label" : "body"} color={isTotal ? "primary" : "secondary"}>{label}</Text>
        {note && <Text type="supporting" color="secondary">{note}</Text>}
      </VStack>
      {isTotal ? (
        <Text type="large" size="3xl" weight="medium" hasTabularNumbers>{value}</Text>
      ) : (
        <Text type="large" weight="medium" hasTabularNumbers>{value}</Text>
      )}
    </HStack>
  );
}

/**
 * The money statement (the house's signature block): billed, collected, a strong rule, the "Still owed" total,
 * a double rule under it, and how much has been collected. Used on the Overview and on Who owes me.
 */
export function MoneyStatement({ billed, paid, owed, buyersOwing }: { billed: number; paid: number; owed: number; buyersOwing: number }) {
  const percent = billed > 0 ? Math.min(100, Math.round((paid / billed) * 100)) : 0;
  return (
    <VStack gap={4}>
      <VStack gap={0}>
        <StatementLine label="Billed to buyers" value={usd.format(billed)} />
        <Divider />
        <StatementLine label="Collected" value={usd.format(paid)} />
        <Divider variant="strong" />
        <StatementLine
          label="Still owed"
          note={buyersOwing > 0 ? `${buyersOwing} ${buyersOwing === 1 ? "buyer" : "buyers"}` : "Nobody owes you anything"}
          value={usd.format(owed)}
          isTotal
        />
        <VStack gap={0.5} as="span" aria-hidden>
          <Divider variant="strong" />
          <Divider variant="strong" />
        </VStack>
      </VStack>
      <ProgressBar label="Collected so far" value={percent} hasValueLabel />
    </VStack>
  );
}
