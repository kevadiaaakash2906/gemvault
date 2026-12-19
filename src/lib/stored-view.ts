"use client";

import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";

/*
 * Remembers a page's view (filters, search, sort and scroll position) for this browser tab, so leaving the
 * catalogue for Requests or Account and coming back puts the buyer where they were. Session storage is per tab
 * and is cleared when the tab is closed. Read through useSyncExternalStore, so the first render matches the server.
 */
const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb); }; };
const read = (key: string) => { try { return window.sessionStorage.getItem(key) ?? ""; } catch { return ""; } };

export function useStoredView<T extends Record<string, unknown>>(key: string, defaults: T): [T, (patch: Partial<T>) => void] {
  const raw = useSyncExternalStore(subscribe, () => read(key), () => "");
  const view = useMemo(() => {
    try { return { ...defaults, ...(raw ? (JSON.parse(raw) as Partial<T>) : {}) }; } catch { return defaults; }
  }, [raw, defaults]);
  const set = useCallback((patch: Partial<T>) => {
    let cur: Partial<T> = {};
    try { cur = JSON.parse(read(key) || "{}") as Partial<T>; } catch { /* start again */ }
    try { window.sessionStorage.setItem(key, JSON.stringify({ ...cur, ...patch })); } catch { /* storage blocked: just not remembered */ }
    listeners.forEach((l) => l());
  }, [key]);
  return [view, set];
}

/** Puts the page back at the scroll position it had in this tab, and keeps that position up to date. */
export function useStoredScroll(key: string, path: string) {
  useEffect(() => {
    let saved = 0;
    try { saved = Number(window.sessionStorage.getItem(key)) || 0; } catch { /* ignore */ }
    // Twice a frame later: the remembered filters need one render to lay the cards out again.
    let frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => { if (saved > 0) window.scrollTo(0, saved); }); });
    // Saved only while the address is still this page's: when the buyer moves on, the address changes first and the
    // jump to the top of the next page is then ignored instead of overwriting this page's position.
    let alive = true;
    const onScroll = () => {
      if (!alive || window.location.pathname !== path) return;
      try { window.sessionStorage.setItem(key, String(Math.round(window.scrollY))); } catch { /* ignore */ }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { alive = false; cancelAnimationFrame(frame); window.removeEventListener("scroll", onScroll); };
  }, [key, path]);
}
