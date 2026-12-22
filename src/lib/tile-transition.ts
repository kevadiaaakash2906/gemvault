import { flushSync } from "react-dom";

/**
 * Opens a piece out of its tile, and shrinks it back into the tile when it closes, with the browser's own view
 * transitions (styled under "piece-" in globals.css). The tile is the element with data-tile=<key>; its photo is the
 * child marked data-tile-photo. For people who prefer less motion the piece fades in and out in place, without
 * travelling. Where the browser has no view transitions, the change simply happens.
 */
let named: HTMLElement[] = [];
let latest = 0;

function unname() {
  named.forEach((el) => el.style.removeProperty("view-transition-name"));
  named = [];
}
function nameTile(tile: HTMLElement | null) {
  unname();
  const photo = tile?.querySelector<HTMLElement>("[data-tile-photo]");
  if (!tile || !photo) return;
  tile.style.setProperty("view-transition-name", "piece-panel");
  photo.style.setProperty("view-transition-name", "piece-photo");
  named = [tile, photo];
}
const tileOf = (key: string) => document.querySelector<HTMLElement>(`[data-tile="${CSS.escape(key)}"]`);

export function tileTransition(direction: "open" | "close", key: string, update: () => void) {
  if (typeof document.startViewTransition !== "function") { update(); return; }
  const travel = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const run = ++latest;
  if (direction === "open" && travel) nameTile(tileOf(key));
  const t = document.startViewTransition(() => {
    unname();
    flushSync(update);
    if (direction === "open") return;
    // After stepping to another piece its tile may be out of sight: bring it back first, so the piece shrinks into it.
    const tile = tileOf(key);
    const box = tile?.getBoundingClientRect();
    if (tile && box && (box.bottom < 80 || box.top > window.innerHeight - 80)) tile.scrollIntoView({ block: "center", behavior: "instant" });
    if (travel) nameTile(tile);
  });
  t.ready.catch(() => { /* skipped, for example by a second tap: the change itself still happened */ });
  t.finished.finally(() => { if (run === latest) unname(); }).catch(() => {});
}
