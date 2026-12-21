"use client";

import { useState } from "react";
import { Grid } from "@astryxdesign/core/Grid";
import { SelectField } from "@/components/ui";
import { DIAMOND_SHAPES, OTHER_SHAPE, findShapeBase, shapeVariants } from "@/lib/diamond-shapes";

/** Diamond Shape as two small dropdowns: Shape, then Style. Calls onChange with the full text to save. */
export function DiamondShapePicker({ id, value, onChange, error }: { id: string; value: string; onChange: (value: string) => void; error?: string }) {
  const [picked, setPicked] = useState("");                      // a Shape chosen before its Style
  const fromValue = findShapeBase(value) ?? (value.trim() ? OTHER_SHAPE : null);
  const base = fromValue ?? picked;
  const variants = base ? shapeVariants(base, value) : [];

  return (
    <Grid columns={{ minWidth: 200, repeat: "fit" }} gap={4} className="sm:col-span-2">
      <SelectField id={`${id}-shape`} label="Diamond Shape" value={base} aria-invalid={error ? true : undefined}
        onChange={(e) => { setPicked(e.target.value); onChange(""); }}>
        <option value="">Select shape…</option>
        {Object.keys(DIAMOND_SHAPES).map((b) => <option key={b} value={b}>{b}</option>)}
        {fromValue === OTHER_SHAPE && <option value={OTHER_SHAPE}>Other</option>}
      </SelectField>
      <SelectField id={`${id}-style`} label="Style" value={value} disabled={!base} error={error}
        onChange={(e) => onChange(e.target.value)}>
        <option value="">{base ? "Select style…" : "Select shape first…"}</option>
        {variants.map((v) => <option key={v.value} value={v.value}>{v.label}</option>)}
      </SelectField>
    </Grid>
  );
}
