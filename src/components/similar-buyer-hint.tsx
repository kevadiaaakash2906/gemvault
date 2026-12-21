"use client";

import { Fragment } from "react";
import { Banner } from "@astryxdesign/core/Banner";
import { VStack } from "@astryxdesign/core/Stack";
import { similarTo } from "@/lib/similar-buyers";

/** Under a "Sold to" box: warns when the typed name is close to an existing buyer, so one business does not end up with two names. */
export function SimilarBuyerHint({ value, buyers, onPick }: { value: string; buyers: string[]; onPick: (name: string) => void }) {
  const close = similarTo(value, buyers);
  if (close.length === 0) return null;
  return (
    // The Banner sets no live role itself, so the wrapper announces the suggestion as it appears.
    <VStack role="status">
    <Banner status="warning" collapsible={false} title={<>
      This looks like a buyer you already have. Use{" "}
      {close.map((name, i) => (
        <Fragment key={name}>
          {i > 0 && " or "}
          <button type="button" onClick={() => onPick(name)} className="font-semibold underline underline-offset-4">{name}</button>
        </Fragment>
      ))}
      {" "}instead?
    </>} />
    </VStack>
  );
}
