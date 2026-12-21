import type { ReactNode } from "react";
import { Card } from "@astryxdesign/core/Card";
import { Text } from "@astryxdesign/core/Text";

/** A record's details to read: label above value, in a card. Three columns stay three; otherwise two on phones and `columns` on wide screens. */
export function Facts({ facts, label, columns = 4, isBare }: { facts: [string, ReactNode][]; label: string; columns?: 2 | 3 | 4; isBare?: boolean }) {
  const list = (
      <dl aria-label={label} className={`grid gap-x-4 gap-y-4 ${columns === 3 ? "grid-cols-3" : "grid-cols-2"} ${columns === 4 ? "sm:grid-cols-4" : ""}`}>
        {facts.map(([k, v]) => (
          <div key={k} className="min-w-0">
            <dt><Text type="supporting" color="secondary">{k}</Text></dt>
            <dd className="wrap-anywhere"><Text type="label">{v || "—"}</Text></dd>
          </div>
        ))}
      </dl>
  );
  // Bare when it already sits inside a card, so cards are never nested.
  return isBare ? list : <Card padding={5}>{list}</Card>;
}
