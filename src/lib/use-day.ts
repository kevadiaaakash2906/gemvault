import { useSyncExternalStore } from "react";
import { dayNumber } from "./daily";

/** Looks at the date again each minute and when the visitor comes back to the tab, so a page left open changes too. */
function watchDay(changed: () => void) {
  const t = setInterval(changed, 60_000);
  document.addEventListener("visibilitychange", changed);
  return () => { clearInterval(t); document.removeEventListener("visibilitychange", changed); };
}

/** Today's day number where the visitor is. `onServer` is what the page was built with, before the browser can say. */
export const useDay = (onServer: number) => useSyncExternalStore(watchDay, () => dayNumber(new Date()), () => onServer);
