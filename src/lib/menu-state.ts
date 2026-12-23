/** How a person left the side menu, kept in a cookie so the page arrives already drawn that way. */
export type MenuState = { /** Shrunk to icons. */ rail: boolean; /** Rows left open. */ open: string[] };

export const MENU_COOKIE = "menu";

/** Anything unexpected in the cookie gives the menu as it starts: full width, every row closed. */
export function readMenuState(value: string | undefined): MenuState {
  try {
    const v = JSON.parse(value ?? "") as Partial<MenuState> | null;
    return { rail: v?.rail === true, open: Array.isArray(v?.open) ? v.open.filter((k) => typeof k === "string") : [] };
  } catch {
    return { rail: false, open: [] };
  }
}

export function saveMenuState(state: MenuState) {
  document.cookie = `${MENU_COOKIE}=${encodeURIComponent(JSON.stringify(state))}; path=/dashboard; max-age=31536000; samesite=lax`;
}
