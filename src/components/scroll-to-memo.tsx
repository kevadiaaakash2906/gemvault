"use client";

import { useEffect } from "react";

/** After coming back from a memo, scrolls the list to that memo (the table row or the phone tile, whichever is showing). */
export function ScrollToMemo({ id }: { id?: string }) {
  useEffect(() => {
    if (!id) return;
    const el = [...document.querySelectorAll<HTMLElement>(`[data-anchor="${CSS.escape(id)}"]`)].find((e) => e.offsetParent !== null);
    el?.scrollIntoView({ block: "center" });
    const url = new URL(window.location.href);
    url.searchParams.delete("focus");
    window.history.replaceState(null, "", url);
  }, [id]);
  return null;
}
