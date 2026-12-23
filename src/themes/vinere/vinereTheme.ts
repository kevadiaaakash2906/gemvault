import { defineTheme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral/built";

/**
 * Vinere's theme for the staff app, matching the public website: near-black (#140e12) and rose gold, warm
 * whites, Jost for everything people read and work with, Cormorant for headings.
 * The fonts are loaded by next/font in src/lib/lux-theme.ts and reach this theme through CSS variables
 * set on <html> in the root layout.
 *
 * After changing this file run: npx astryx theme build src/themes/vinere/vinereTheme.ts
 */

/** The colour modes this theme draws. The app is light; dark values serve the dark side menu. */
export const colorModes = ["light", "dark"] as const;

const NOIR = "#140e12";
const ROSE_DEEP = "#9a5a47"; // rose gold dark enough for text and fills on white (5.3:1)
const ROSE_LIGHT = "#e2a690"; // rose gold for text and fills on near-black
const MAUVE = "#75606a"; // secondary text on white (5.9:1)
const a = (hex: string, alpha: string) => `${hex}${alpha}`;

export const vinereTheme = defineTheme({
  name: "vinere",
  extends: neutralTheme,

  // The neutral theme's own accent token, still read by a few status fills.
  localTokens: { "--astryx-theme-neutral-color-status-fill-accent": [ROSE_DEEP, ROSE_LIGHT] },

  typography: {
    scale: { base: 14, ratio: 1.2 },
    body: { family: "var(--font-jost)", fallbacks: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif' },
    heading: { family: "var(--font-cormorant)", fallbacks: 'Georgia, "Times New Roman", serif', weights: { 1: "medium", 2: "medium", 3: "semibold", 4: "semibold" } },
  },

  radius: { base: 4, multiplier: 0.75 },

  // The side menu is always the website's near-black, in the content's light mode too; AppFrame draws its
  // contents with this theme's dark mode so text and icons read on it.
  components: {
    "app-shell-sidenav": { base: { backgroundColor: NOIR } },
    // The scrollbar takes the menu's own mauve; left alone, a computer's accent colour shows as a bright line.
    "side-nav": { base: { backgroundColor: NOIR, scrollbarColor: "#4a3a42 transparent" } },
    // Rows are easy to hit: 40px, and 44px in the phone drawer (size lg). The current page is rose gold with a bar at its edge.
    "side-nav-item": {
      base: { minHeight: "2.5rem" },
      "size:lg": { minHeight: "2.75rem" },
      selected: { color: ROSE_LIGHT, backgroundColor: a(ROSE_LIGHT, "1f"), boxShadow: `inset 3px 0 0 ${ROSE_LIGHT}` },
    },
    // Main buttons are near-black like the website's ("Request trade access"); rose gold stays for links,
    // selection and highlights. In the dark menu the theme's dark values apply instead.
    button: { "variant:primary": { backgroundColor: `light-dark(${NOIR}, ${ROSE_LIGHT})`, color: `light-dark(#ffffff, ${NOIR})` } },
  },

  tokens: {
    // Surfaces: warm whites by day; the website's near-black at night (used by the side menu).
    "--color-background-body": ["#f6f1ec", NOIR],
    "--color-background-surface": ["#fffdfb", "#1b1317"],
    "--color-background-card": ["#ffffff", "#21171d"],
    "--color-background-popover": ["#ffffff", "#21171d"],
    "--color-background-muted": ["#f6f1ec", "#1b1317"],
    "--color-background-inverted": [NOIR, "#f6efe9"],

    // Rose gold carries actions, links, selection and focus.
    "--color-accent": [ROSE_DEEP, ROSE_LIGHT],
    "--color-accent-muted": [a(ROSE_DEEP, "17"), a(ROSE_LIGHT, "26")],
    "--color-text-accent": [ROSE_DEEP, ROSE_LIGHT],
    "--color-icon-accent": [ROSE_DEEP, ROSE_LIGHT],
    "--color-on-accent": ["#ffffff", NOIR],

    // Text and icons
    "--color-text-primary": [NOIR, "#f6efe9"],
    "--color-text-secondary": [MAUVE, "#bfaab2"],
    "--color-text-disabled": ["#b3a3aa", "#6e5d65"],
    "--color-icon-primary": [NOIR, "#f6efe9"],
    "--color-icon-secondary": [MAUVE, "#bfaab2"],
    "--color-icon-disabled": ["#b3a3aa", "#6e5d65"],
    "--color-on-light": NOIR,

    // Lines
    "--color-border": [a(NOIR, "17"), a("#f6efe9", "1f")],
    "--color-border-emphasized": ["#e3d3cb", "#4a3a42"],
    "--color-border-control": ["#d9c7bf", "#5a4850"],

    // Hover and press tints follow the near-black, not a cool grey.
    "--color-neutral": [a(NOIR, "0f"), a("#f6efe9", "1a")],
    "--color-overlay": [a(NOIR, "80"), a("#000000", "cc")],
    "--color-overlay-hover": [a(NOIR, "0b"), a("#f6efe9", "0f")],
    "--color-overlay-pressed": [a(NOIR, "17"), a("#f6efe9", "1f")],
    "--color-tint-hover": [NOIR, "#f6efe9"],
    "--color-skeleton": ["#d9c6bc", "#3a2d33"],
    "--color-track": ["#e8dbd3", "#3a2d33"],
    "--color-shadow": [a(NOIR, "1a"), a("#000000", "4d")],

    // Hover and selected rings follow the rose gold, not the base theme's blue.
    "--shadow-inset-hover": `inset 0px 0px 0px 2px ${ROSE_DEEP}4D`,
    "--shadow-inset-selected": `inset 0px 0px 0px 2px ${ROSE_DEEP}80`,

    // Status colours tuned to the palette: a warm ochre for warnings, a muted mauve for information, a brick red for errors, a muted sage for done and paid.
    "--color-warning": ["#b7832c", "#d9a650"],
    "--color-warning-muted": ["#f5ead6", "#3a2c18"],
    "--color-text-warning": ["#7a5414", "#e2bf7c"],
    "--color-on-warning": NOIR,
    "--color-on-warning-muted": ["#5a3d0e", "#e2bf7c"],
    "--color-success": ["#5e7d55", "#8fb07f"],
    "--color-success-muted": ["#e6eddf", "#24301f"],
    "--color-text-success": ["#45603e", "#a9c59b"],
    "--color-on-success-muted": ["#30452a", "#a9c59b"],
    "--color-error": ["#b3362f", "#e8806f"],
    "--color-error-muted": ["#f7e3df", "#3d1f1c"],
    "--color-text-error": ["#9b2c2c", "#f0a093"],
    "--color-on-error-muted": ["#6e1f1a", "#f0a093"],
    "--color-info": ["#6b5560", "#c9b3bd"],
    "--color-info-muted": ["#efe6ea", "#3a2d33"],
    "--color-text-info": ["#5b4652", "#d4c0ca"],
    "--color-on-info-muted": ["#3e2e37", "#e5d6dd"],

    // Piece states, the same everywhere a piece is listed: sage green = sold, warm amber = out with a customer,
    // slate blue = in stock. Astryx's Token reads these for its green, orange and blue colours.
    "--color-background-green": ["#e3ecdc", "#24301f"],
    "--color-text-green": ["#3f5a37", "#a9c59b"],
    "--color-border-green": ["#a9bf9c", "#4a6440"],
    "--color-icon-green": ["#5e7d55", "#8fb07f"],
    "--color-background-orange": ["#f6e4c8", "#3a2c18"],
    "--color-text-orange": ["#7a4f12", "#e2bf7c"],
    "--color-border-orange": ["#dcb36f", "#6b5124"],
    "--color-icon-orange": ["#c08a2c", "#d9a650"],
    "--color-background-blue": ["#e1e7ef", "#1f2733"],
    "--color-text-blue": ["#33465f", "#b6c5da"],
    "--color-border-blue": ["#a8b6ca", "#3f4d61"],
    "--color-icon-blue": ["#4f6683", "#93a8c4"],

    // Payment states, kept apart from the piece states above: brick red = unpaid, plum = part paid, teal = paid.
    "--color-background-red": ["#f7dfda", "#3d1f1c"],
    "--color-text-red": ["#8f2822", "#f0a093"],
    "--color-border-red": ["#dea49b", "#6e3a34"],
    "--color-icon-red": ["#b3362f", "#e8806f"],
    "--color-background-purple": ["#ecdfee", "#33233a"],
    "--color-text-purple": ["#65396f", "#d6b6de"],
    "--color-border-purple": ["#c6a6cd", "#5d4267"],
    "--color-icon-purple": ["#844f90", "#bd93c8"],
    "--color-background-teal": ["#d5ebe9", "#17302f"],
    "--color-text-teal": ["#1d5753", "#9ad0cb"],
    "--color-border-teal": ["#8fc2bd", "#32605c"],
    "--color-icon-teal": ["#2f7f79", "#6db5af"],

    // Charts: rose gold leads, near-black second, then warm supporting hues.
    "--color-data-categorical-blue": [ROSE_DEEP, ROSE_LIGHT],
    "--color-data-categorical-orange": ["#3a2a32", "#d9c7bf"],
    "--color-data-neutral": ["#b3a3aa", "#6e5d65"],
  },
});
