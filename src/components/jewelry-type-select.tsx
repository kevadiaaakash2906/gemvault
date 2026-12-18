import type { ComponentProps } from "react";
import { SelectField } from "@/components/ui";
import { JEWELRY_TYPES, normalizeJewelryType } from "@/lib/jewelry-types";

/**
 * The Jewelry Type dropdown. A saved value that is not on the list (an old free-typed one) is kept
 * as an extra choice, so opening and saving a record never loses it.
 */
export function JewelryTypeSelect({ current, error, ...props }: ComponentProps<"select"> & { current?: string | null; error?: string }) {
  const v = normalizeJewelryType(current);
  const extra = v && !(JEWELRY_TYPES as readonly string[]).includes(v) ? v : null;
  return (
    <SelectField id="jewelry_type" label="Jewelry Type" error={error} {...props}>
      <option value="">Choose…</option>
      {JEWELRY_TYPES.map((t) => <option key={t}>{t}</option>)}
      {extra && <option value={extra}>{extra} (as entered)</option>}
    </SelectField>
  );
}
