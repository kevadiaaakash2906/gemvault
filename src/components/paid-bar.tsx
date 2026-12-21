import { ProgressBar } from "@astryxdesign/core/ProgressBar";

/** A thin bar showing how much of a bill has been paid: rose gold while money is due, sage once it is paid in full. */
export function PaidBar({ paid, billed, label }: { paid: number; billed: number; label: string }) {
  const pct = billed > 0 ? Math.max(0, Math.min(100, (paid / billed) * 100)) : 0;
  return <ProgressBar label={label} isLabelHidden value={pct} variant={pct >= 100 ? "success" : "accent"} />;
}
