import { HStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";

export type PieceState = "in_stock" | "out" | "sold";

/** One colour per state, the same on every page (set in the Vinere theme): blue in stock, amber out, green sold. */
const LOOK = {
  in_stock: { label: "In stock", color: "blue" },
  out: { label: "Out with customer", color: "orange" },
  sold: { label: "Sold", color: "green" },
} as const;

/** A piece's state from its payment status ("Not Sold" or a payment) and whether a customer has it. */
export const pieceState = (paymentStatus: string, isOut: boolean): PieceState =>
  paymentStatus !== "Not Sold" ? "sold" : isOut ? "out" : "in_stock";

export const PIECE_STATE_LABEL = { in_stock: LOOK.in_stock.label, out: LOOK.out.label, sold: LOOK.sold.label };

export function PieceStateTag({ state }: { state: PieceState }) {
  return <Token label={LOOK[state].label} color={LOOK[state].color} size="sm" />;
}

/** The status filter on the piece lists: values are the stored statuses, labels say the piece state first. */
export const STATUS_OPTIONS = [
  { value: "Not Sold", label: "In stock" },
  { value: "Out", label: "Out with customer" },
  { value: "Unpaid", label: "Sold · unpaid" },
  { value: "Partial", label: "Sold · part paid" },
  { value: "Paid", label: "Sold · paid" },
];

/** A strip in the state colour at the start of a spreadsheet row, so the state shows without scrolling to the status column. */
export const STATE_EDGE = { in_stock: "border-l-4 border-l-ax-stock", out: "border-l-4 border-l-ax-out", sold: "border-l-4 border-l-ax-sold" } as const;

/** The key for those strips, shown above a spreadsheet. */
export function PieceStateKey() {
  return (
    <HStack gap={2} vAlign="center" wrap="wrap" as="span" className="hidden lg:flex">
      <Text type="supporting" color="secondary">Row colour:</Text>
      <PieceStateTag state="in_stock" /><PieceStateTag state="out" /><PieceStateTag state="sold" />
    </HStack>
  );
}

/**
 * How far a sale or a memo is paid, as a coloured tag: red unpaid, plum part paid, teal paid (set in the Vinere theme,
 * apart from the piece-state colours). Takes the status words the pages show, such as "Partial" or "Paid · 2 out".
 */
export function PaymentTag({ status }: { status: string }) {
  if (status === "Out") return <PieceStateTag state="out" />;
  const color = status.startsWith("Paid") ? "teal" : status.startsWith("Partial") ? "purple" : status.startsWith("Unpaid") ? "red" : "gray";
  return <Token label={status} color={color} size="sm" />;
}
