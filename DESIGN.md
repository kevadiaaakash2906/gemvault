---
name: Vinere
description: The Vinere staff app, dressed in the public website's near-black and rose gold, with calm warm-white work areas.
colors:
  noir: "#140e12"
  noir-surface: "#1b1317"
  noir-card: "#21171d"
  rose-gold-deep: "#9a5a47"
  rose-gold-light: "#e2a690"
  rose-gold-wash: "#9a5a4717"
  rose-soft: "#f0cfc2"
  warm-ground: "#f6f1ec"
  warm-surface: "#fffdfb"
  card-white: "#ffffff"
  mauve-ink: "#75606a"
  mauve-disabled: "#b3a3aa"
  pearl-ink: "#f6efe9"
  pearl-ink-secondary: "#bfaab2"
  hairline: "#140e1217"
  border-emphasized: "#e3d3cb"
  border-control: "#d9c7bf"
  track: "#e8dbd3"
  skeleton: "#ece1da"
  chart-second: "#3a2a32"
  ochre: "#b7832c"
  ochre-wash: "#f5ead6"
  ochre-ink: "#7a5414"
  info-mauve: "#6b5560"
  info-wash: "#efe6ea"
  info-ink: "#5b4652"
typography:
  display:
    fontFamily: "var(--font-cormorant), Georgia, \"Times New Roman\", serif"
    fontSize: "2.1875rem"
    fontWeight: 400
    lineHeight: 1.2571
  headline:
    fontFamily: "var(--font-cormorant), Georgia, \"Times New Roman\", serif"
    fontSize: "1.25rem"
    fontWeight: 500
    lineHeight: 1.4
  figure-total:
    fontFamily: "var(--font-jost), -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, Helvetica, Arial, sans-serif"
    fontSize: "1.8125rem"
    fontWeight: 500
    fontFeature: "\"tnum\" 1"
  figure:
    fontFamily: "var(--font-jost), -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, Helvetica, Arial, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 500
    lineHeight: 1.4118
    fontFeature: "\"tnum\" 1"
  body:
    fontFamily: "var(--font-jost), -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, Helvetica, Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.4286
  label:
    fontFamily: "var(--font-jost), -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, Helvetica, Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.4286
  supporting:
    fontFamily: "var(--font-jost), -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, Helvetica, Arial, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
rounded:
  inner: "3px"
  element: "6px"
  container: "9px"
  page: "21px"
  full: "9999px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "5": "20px"
  "6": "24px"
  "8": "32px"
  "10": "40px"
components:
  sidenav:
    backgroundColor: "{colors.noir}"
    textColor: "{colors.pearl-ink}"
  sidenav-item-selected:
    textColor: "{colors.rose-gold-light}"
    rounded: "{rounded.element}"
  card:
    backgroundColor: "{colors.card-white}"
    rounded: "{rounded.container}"
    padding: "24px"
  card-side:
    backgroundColor: "{colors.card-white}"
    rounded: "{rounded.container}"
    padding: "20px"
  button-primary:
    backgroundColor: "{colors.rose-gold-deep}"
    textColor: "{colors.card-white}"
    rounded: "{rounded.element}"
  button-secondary:
    backgroundColor: "{colors.card-white}"
    textColor: "{colors.noir}"
    rounded: "{rounded.element}"
  progress-bar:
    backgroundColor: "{colors.track}"
    rounded: "{rounded.full}"
  link:
    textColor: "{colors.rose-gold-deep}"
    typography: "{typography.label}"
  banner-warning:
    backgroundColor: "{colors.ochre-wash}"
    textColor: "{colors.ochre-ink}"
    rounded: "{rounded.container}"
  banner-info:
    backgroundColor: "{colors.info-wash}"
    textColor: "{colors.info-ink}"
    rounded: "{rounded.container}"
---

# Design System: Vinere

<!-- Recorded from the built staff app, stage 1 (shell and Overview). The token source is the Astryx theme in
     src/themes/vinere/vinereTheme.ts (built to vinere.css / vinere.js); change that file and rebuild, never the CSS. -->

## Overview

**Creative North Star: "The House Ledger"**

The staff app is the back room of the same jewellery house the buyers see from the street. The public website's world (near-black, rose gold, Cormorant headings over Jost text) is carried into the tool, but the tool spends it carefully: the near-black holds the frame, the work happens on warm white paper, and rose gold appears only where a hand should act or a figure has been earned. Pages read like a statement from the firm's books: a few ruled totals, the people behind them in quiet registers alongside, one clear next action.

Colour is rationed. A screen should be mostly warm white and ink, with the sidebar's near-black at its edge and rose gold in at most a few places: the primary action, links, the current menu item, a collected bar. Status colour (overdue, warning) appears as a small dot or banner, never as a tinted card, and even status is warmed into the palette: warnings are ochre, information is mauve; there is no stray blue or yellow.

Scope of this record: **stage 1** of the staff redesign, which covers the app shell (`src/components/app-frame.tsx`, `src/app/dashboard/layout.tsx`), the Overview (`src/app/dashboard/page.tsx`) and the shared loading placeholder (`src/app/dashboard/loading.tsx`). The other staff sections are not yet rebuilt; they still use the older Tailwind colour names, remapped to this palette by the `.lux` class in `src/app/globals.css` (the bridge described under Colors). They are expected to move onto the components below in later stages.

**Key Characteristics:**
- Near-black side menu, always dark, around a light content area.
- Warm white ground (#f6f1ec) under white cards; hairline warm borders, no heavy shadows.
- Rose gold (#9a5a47 on light, #e2a690 on dark) for actions, links, selection, focus and the leading chart series.
- Cormorant only for page and section headings; Jost for every label, figure and control.
- Money in tabular numbers, right-aligned against its label.
- Built entirely from Astryx components through one theme; no page-level colour or spacing overrides.

## Colors

A near-black and warm-white palette with a single rose gold accent, shared with the public website.

### Primary
- **Rose Gold Deep** (#9a5a47): the one accent on light surfaces. Primary button fill, links ("Who owes me", "Full report"), focus, accent ProgressBar fill, the first chart series. Reaches 5.3:1 on white, so it is safe for text.
- **Rose Gold Light** (#e2a690): the same accent on the near-black side menu: the selected item, its icons and focus. Never used on light surfaces.
- **Rose Gold Wash** (#9a5a47 at 9% alpha): accent-muted fills, such as a selected row background.

### Neutral
- **Noir** (#140e12): the website's near-black. Side menu, phone top bar and drawer; primary text and icons on light; inverted backgrounds.
- **Noir Surface / Noir Card** (#1b1317 / #21171d): surfaces and popovers inside the dark side menu.
- **Warm Ground** (#f6f1ec): the page body behind the content; also the muted background.
- **Warm Surface** (#fffdfb) and **Card White** (#ffffff): the work areas. Cards and popovers are pure white on the warm ground.
- **Mauve Ink** (#75606a): secondary text and icons on light (dates, notes, "Every memo to date"); 5.9:1 on white.
- **Mauve Disabled** (#b3a3aa): disabled text and icons; the neutral data colour.
- **Pearl Ink** (#f6efe9) and **Pearl Secondary** (#bfaab2): primary and secondary text on the side menu.
- **Hairline** (#140e12 at 9% alpha): the default border and divider. **Border Emphasized** (#e3d3cb) for the strong divider above a total; **Border Control** (#d9c7bf) for input and secondary-button edges.
- **Track** (#e8dbd3) under progress bars; **Skeleton** (#ece1da) for loading placeholders.
- **Chart Second** (#3a2a32): the second categorical series, beside rose gold.

### Status
- **Ochre** (#b7832c; #d9a650 on dark): warning fills and dots ("Overdue"). Text on an ochre fill is noir.
- **Ochre Wash / Ochre Ink** (#f5ead6 / #7a5414; dark #3a2c18 / #e2bf7c): warning banners and muted warning surfaces, with #5a3d0e for text on the wash.
- **Info Mauve** (#6b5560; #c9b3bd on dark): information fills and icons.
- **Info Wash / Info Ink** (#efe6ea / #5b4652; dark #3a2d33 / #d4c0ca): information banners, with #3e2e37 for text on the wash.
- Errors ("Long overdue", a refused page) keep the base theme's red (#c9303a; #ff705d on dark).

Hover and press tints are the near-black at low alpha (6% and 9%), never a cool grey. Hover and selected rings on rows and controls are rose gold deep at 30% and 50% alpha (`inset 0 0 0 2px #9a5a474D` / `#9a5a4780`), and the theme's accent status fill is rose gold too.

### The `.lux` bridge
Sections not yet rebuilt still draw with the original Tailwind names (`forest`, `gold`, `ivory`, `parchment`, `charcoal`, `ink-soft`). Inside `.lux` (applied to `#main` by the dashboard layout, and to the buyer-facing pages) those names resolve to this palette: forest to #140e12, gold to #c4846f, gold-deep to #9a5a47, gold-soft to #f0cfc2, ivory to #fffbf8, parchment to #f9ece7, charcoal to #140e12, ink-soft to #75606a. The bridge is transitional; new staff work uses the Astryx theme tokens, not these names.

### Named Rules
**The Rationed Rose Rule.** Rose gold marks what can be acted on or what has been earned (the primary button, links, the selected menu item, the collected bar). If a screen shows rose gold on something that is neither, remove it.

**The Warm Status Rule.** Warnings, information and selection are drawn in the palette's own warm hues (ochre, mauve, rose). A cool blue or a lemon yellow on a staff screen is a leak from the base theme; fix it in the theme.

**The One Theme Rule.** Every colour reaches a page through the Vinere theme's tokens. Pages never set hex values, never override `:root`, and never restyle one instance of a component; a change to a kind of part is a theme change.

## Typography

**Heading Font:** Cormorant Garamond (`--font-cormorant`, fallback Georgia, serif), loaded by next/font in `src/lib/lux-theme.ts`. Its high-contrast serif gives page titles the website's jewellery voice.
**Body Font:** Jost (`--font-jost`, fallback the system sans stack). A clean geometric sans for everything worked with: labels, figures, controls, menu items.

The scale is Astryx's at a 14px base and 1.2 ratio; on coarse-pointer screens under 1024px it steps up to a 16px base automatically.

### Hierarchy
- **Display** (Cormorant 400, 2.1875rem / 35px, line-height 1.26): the page title only, as `Heading level={1} type="display-2"`. In the greeting the first name is set in italic rose gold deep (`<em>`, as on the public website): "Welcome back, *first name*".
- **Headline** (Cormorant 500, 1.25rem / 20px, line-height 1.4): card and section titles, `Heading level={2}` ("Money owed to you", "Waiting longest").
- **Figure Total** (Jost 500, 1.8125rem / 29px, tabular): the ruled total of a statement ("Still owed"), `Text type="large" size="3xl"`.
- **Figure** (Jost 500, 1.0625rem / 17px, tabular): every non-total statement line, including the month's sales and net profit.
- **Label** (Jost 500, 0.875rem / 14px): list amounts, total labels, the "See all" links, the user's name; at semibold it carries the days figure that leads a Waiting longest row.
- **Body** (Jost 400, 0.875rem / 14px, line-height 1.43): running text and statement line labels in secondary colour.
- **Supporting** (Jost 400, 0.75rem / 12px, secondary colour): dates, card subtitles, notes, comparisons ("up 25% on Nov '26").

### Named Rules
**The Serif Stays Up Top Rule.** Cormorant is for page and section headings only. Figures, labels, buttons and menu items are always Jost.

**The Tabular Money Rule.** Every money amount uses tabular numbers (`hasTabularNumbers`) and sits right-aligned opposite its label, so columns of figures line up like a ledger.

## Layout

Content sits in a single column capped at 1200px (`VStack maxWidth={1200}`, gap 24px) inside the AppShell, on the warm ground (#f6f1ec). The layout's `#main` section draws that ground with the `bg-app-ground` utility (an `@theme inline` alias of the theme's `--color-background-body`, so it follows the theme) and pads 32px top and bottom and 20px sides (40px from `lg`).

The Overview's first viewport: a header row (date and greeting left, actions right, wrapping on small screens), then a three-column grid from `lg` (24px gap) with a two-thirds main column (the statement card, then Sales and net profit, then Top buyers) and a one-third side column spanning both rows (Waiting longest, Latest payments). Below `lg` everything stacks into one column in order of urgency: the statement, Waiting longest, Latest payments, Sales and net profit, Top buyers. The loading placeholder draws the same two-column skeleton so nothing jumps when data arrives.

Spacing follows Astryx's 4px steps. In use: 4px and 6px inside a row (icon to text, dot to note), 8px between buttons and stacked label pairs, 12px between a card's heading and its list, 16px between a card's blocks, 24px between cards and page regions. Main-column cards pad 24px; side-column cards pad 20px.

Density changes belong in the theme, not in per-page gap or padding props.

## Elevation & Depth

Mostly flat with tonal layering: white cards on a warm ground, separated by hairline borders. The AppShell uses its `elevated` variant, which sets the light content panel apart from the dark menu.

**Shadow Vocabulary** (from the theme, tinted shadow colour #140e12 at 10%):
- **low** (`0 2px 4px oklch(0 0 0 / 5%), 0 4px 8px oklch(0 0 0 / 10%)`): the lowest lift, for raised surfaces.
- **med** (`0 2px 4px oklch(0 0 0 / 5%), 0 4px 12px oklch(0 0 0 / 10%)`): menus and popovers.
- **high** (`0 4px 6px oklch(0 0 0 / 10%), 0 12px 24px oklch(0 0 0 / 15%)`): dialogs and the phone menu drawer.

**The Paper On Wood Rule.** Depth comes from white paper on a warm ground and a hairline edge, not from shadows. No card gets a stronger shadow than the theme's low step.

## Shapes

Gently softened corners derived from a 4px base at a 0.75 multiplier: 3px for inner parts (chips inside controls), 6px for elements (buttons, inputs, menu items), 9px for containers (cards, banners), 21px for the page panel, and full rounding for avatars, status dots and progress bars. Borders are 1px hairlines; the only heavier line is the strong divider ruled above a statement total.

## Components

### App Shell and Side Navigation
*The house's dark frame.* `AppShell` (variant `elevated`, phone menu below `lg`) with `SideNav` drawn inside a dark-mode `Theme`, so the menu is always near-black (#140e12) while the page sits in a light-mode `Theme` inside it. The header is the gem mark with "Vinere / Jewellery"; sections are Sales, Ledger, Reports, Admin and More, with an unlabelled Home section for Overview. Items are size `sm`, each a Lucide icon and label; the selected item carries rose gold light. Counts show as a neutral `Badge` at the item's end (the buyer-request count only). The footer holds the person's Avatar, name (label) and role (supporting), and an icon-only ghost "Sign out" button. The menu collapses to icons; collapsed, the footer stacks avatar and sign-out. All links go through Next's `Link` via `LinkProvider`.

### Buttons
*One voice per screen.* The first action in a header row is `variant="primary"` (rose gold deep fill, white text, 6px radius, a leading Plus icon); every other action beside it is `variant="secondary"` (white with a control border, noir text). Inside a banner the action is a small default button. Icon-only buttons are `ghost` with a tooltip. Hover and press are near-black tints from the theme.

### Cards
*Plain white paper.* `Card` on the warm ground: 24px padding in the main column, 20px in the side column, 9px radius, hairline edge. Each card leads with a Headline title and a Supporting subtitle, with a "See all" style link at its top right or foot. Cards hold statements, charts and short lists; they never wrap a single number as a stat tile.

### Statement
*The signature component.* A ledger of label-and-amount lines (`HStack justify="between"`, 8px vertical padding) separated by hairline `Divider`s, with a `Divider variant="strong"` ruled above the total and a double strong rule (two strong dividers) under it, as an account book closes a sum. Line labels are body text in mauve, with an optional supporting note beneath; amounts are Figure, the total is Figure Total with its note ("3 buyers"). In the money card a labelled `ProgressBar` with a value label ("Collected so far") closes it. The same lines carry Sales and net profit for the latest month, each with its change on the month before as the note ("up 25% on Nov '26"), above the monthly chart.

### Lists
*Registers of people.* `List` with `edge="flush"` and `density="compact"`, dividers on for registers (Waiting longest, Latest payments). Each `ListItem` has the buyer as label, a supporting description, and the amount as tabular Label in `endContent`. Dense data always goes in rows, never in a grid of cards.
- **Waiting longest** rows lead with the age itself: the days figure (tabular semibold Label) stacked over "days" (Supporting) in a fixed 44px column, then the buyer, with a `StatusDot` and "Since <date>" below.
- **Latest payments** rows read buyer, "Memo <no> · <date>", and the amount with a leading plus.
- **Top buyers** rows put the amount on the name line (name left, amount right), so the share bar below runs the row's full width and every bar has the same length to compare; the profit sits under the bar as Supporting.

### Progress Bars
Rose gold fill on the warm track (#e8dbd3), fully rounded. Labelled and with a value label when it is the point of the block; label hidden (but still present for screen readers) and `variant="accent"` when it is a relative share bar under a list item.

### Status Dots and Banners
`StatusDot` beside supporting text marks age: `warning` ("Overdue") and `error` ("Long overdue"), each with a text label. `Banner` (non-collapsible) carries page-level notices: `error` for a refused page, `warning` (ochre wash, ochre ink) for money waiting to be accepted, with its action in `endContent`.

### Links
`Link` with `type="label"` in rose gold deep, followed by a 16px arrow icon, for "Who owes me", "Full report", "See everyone". Inline links inside running text are underlined (`hasUnderline`).

### Loading
`Skeleton` blocks in the skeleton tint (#ece1da) inside the same `Card` and column structure as the page they stand in for, marked `role="status"` with an `aria-live` region.

## Do's and Don'ts

### Do:
- **Do** build staff pages from Astryx components and the Vinere theme; colour and spacing come from theme tokens.
- **Do** keep the side menu near-black (#140e12) in a dark-mode Theme and the content in a light-mode Theme.
- **Do** use exactly one primary (rose gold #9a5a47) button per header row; the rest are secondary.
- **Do** set every money amount in tabular Jost, right-aligned opposite its label.
- **Do** use Cormorant only for `Heading` page and section titles.
- **Do** show dense data as `List`/`ListItem` or `Table` rows, with a `StatusDot` and text for age or state.
- **Do** keep work areas white on the warm ground (#f6f1ec, `bg-app-ground`), separated by hairlines.
- **Do** close a statement total with a strong rule above it and a double strong rule below.

### Don't:
- **Don't** set hex values, `style={{}}`, arbitrary Tailwind values or `:root` overrides in a page; change the theme instead.
- **Don't** use rose gold for decoration, large fills or backgrounds; it marks actions, links, selection and earned figures only.
- **Don't** use Rose Gold Light (#e2a690) on light surfaces or Rose Gold Deep (#9a5a47) on the near-black menu.
- **Don't** set figures, labels or buttons in Cormorant.
- **Don't** lead a page with a hero metric and a row of same-size stat cards; lead with the statement.
- **Don't** use `Badge` for anything but counts.
- **Don't** let blue or yellow from the base theme reach a staff screen; warnings are ochre (#b7832c), information is mauve (#6b5560).
- **Don't** add new uses of the `.lux` Tailwind names (`forest`, `gold`, `ivory`) in rebuilt staff pages; they exist only to carry older sections until they are rebuilt.
