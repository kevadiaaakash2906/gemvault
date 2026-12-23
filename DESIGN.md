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
  brick: "#b3362f"
  brick-wash: "#f7e3df"
  brick-ink: "#9b2c2c"
  sage: "#5e7d55"
  sage-wash: "#e6eddf"
  sage-ink: "#45603e"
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
    backgroundColor: "{colors.noir}"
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
  banner-error:
    backgroundColor: "{colors.brick-wash}"
    textColor: "{colors.brick-ink}"
    rounded: "{rounded.container}"
  summary-strip:
    backgroundColor: "{colors.card-white}"
    rounded: "{rounded.container}"
  toast-success:
    backgroundColor: "{colors.noir}"
    textColor: "{colors.card-white}"
  toast-error:
    backgroundColor: "{colors.brick-wash}"
    textColor: "{colors.brick-ink}"
  danger-zone:
    backgroundColor: "{colors.warm-surface}"
    textColor: "{colors.brick-ink}"
    rounded: "{rounded.element}"
---

# Design System: Vinere

<!-- Recorded from the built staff app, stages 1 to 4: stage 1 (shell and Overview), stage 2 batch 1 (shared parts, Memos, Who owes me, Orders, P-Vinere header), stage 3 (memo detail, Buyers, Money, Inventory header and share panel) and stage 4 (Expenses, Returns, Trading, shared page header). The token source is the Astryx theme in
     src/themes/vinere/vinereTheme.ts (built to vinere.css / vinere.js); change that file and rebuild, never the CSS. -->

## Overview

**Creative North Star: "The House Ledger"**

The staff app is the back room of the same jewellery house the buyers see from the street. The public website's world (near-black, rose gold, Cormorant headings over Jost text) is carried into the tool, but the tool spends it carefully: the near-black holds the frame, the work happens on warm white paper, and rose gold appears only where a hand should be guided or a figure has been earned. The main action is near-black, as on the website's own buttons. Pages read like a statement from the firm's books: a few ruled totals, the people behind them in quiet registers alongside, one clear next action.

Colour is rationed. A screen should be mostly warm white and ink, with the sidebar's near-black at its edge and rose gold in at most a few places: links, the current menu item, focus and hover rings, a collected bar. Status colour (overdue, warning, error) appears as a small dot or banner, never as a tinted card or a coloured figure, and even status is warmed into the palette: warnings are ochre, information is mauve, errors are brick red, done and paid are a muted sage; there is no stray blue, yellow or bright green.

Scope of this record: **stages 1 to 4** of the staff redesign are built on this system. Stage 1: the app shell (`src/components/app-frame.tsx`, `src/app/dashboard/layout.tsx`), the Overview (`src/app/dashboard/page.tsx`) and the shared loading placeholder (`src/app/dashboard/loading.tsx`). Stage 2 batch 1: the shared parts (`src/components/ui.tsx`, `kpi.tsx`, `statement.tsx`, `download-button.tsx`, `column-picker.tsx`, `toast.tsx`), Memos (`memo-list.tsx`), Who owes me (`receivables-browser.tsx`), Orders (`orders-browser.tsx`) and the P-Vinere page header. Stage 3: the memo detail page (`src/app/dashboard/memos/[id]/page.tsx`), Buyers (`buyers-browser.tsx`) and the buyer statement (`src/app/dashboard/buyers/[id]/page.tsx`, `buyer-payment-panel.tsx`), Money (`src/app/dashboard/money/page.tsx`, `history-controls.tsx`, `money-actions.tsx`), the Inventory header and share panel (`share-panel.tsx`), and the shared `paid-bar.tsx`, `invoice-link.tsx` and `delete-permanently.tsx`. Stage 4: Expenses (`expenses-browser.tsx`), Returns (`returns-browser.tsx`), Trading (`trading-browser.tsx`) and the shared `page-header.tsx`.

Still bridged through `.lux` (the older Tailwind colour names, remapped to this palette by `src/app/globals.css`, described under Colors) until later stages: Styles, Profit, Team, Rates, Requests, Out with customers, Private pieces, ADORNET, Buyer access, My expenses (P-Vinere), and the add and edit forms and detail pages other than the memo and buyer pages. The Inventory design grid (`src/components/inventory-browser.tsx`) deliberately keeps the website's `.lux` look, because the same grid is the buyer catalogue (`buyer-catalogue.tsx`) and the public share links (`src/app/catalogue/[token]/page.tsx`); only the Inventory page's header and share panel around it are Astryx. The public website and buyer pages (sign-in, sign-up, password reset, buyer catalogue, share links) are outside this system: they keep their own controls in `src/components/site/form-controls.tsx`, drawn through `.lux`.

**Key Characteristics:**
- Near-black side menu, always dark, around a light content area.
- Warm white ground (#f6f1ec) under white cards; hairline warm borders, no heavy shadows.
- Near-black primary buttons, as on the website; rose gold (#9a5a47 on light, #e2a690 on dark) for links, selection, focus and hover rings, bars and the leading chart series.
- Cormorant only for page and section headings; Jost for every label, figure and control.
- Money in tabular numbers, right-aligned against its label.
- Built entirely from Astryx components through one theme; no page-level colour or spacing overrides.

## Colors

A near-black and warm-white palette with a single rose gold accent, shared with the public website.

### Primary
- **Rose Gold Deep** (#9a5a47): the one accent on light surfaces. Links ("Who owes me", "Full report", memo numbers in a register), focus and hover rings, the accent ProgressBar fill, the first chart series. Reaches 5.3:1 on white, so it is safe for text. It is not the primary button fill.
- **Rose Gold Light** (#e2a690): the same accent on the near-black side menu: the selected item, its icons and focus, and the primary button fill in dark mode (with noir text). Never used on light surfaces.
- **Rose Gold Wash** (#9a5a47 at 9% alpha): accent-muted fills, such as a selected row background.

### Neutral
- **Noir** (#140e12): the website's near-black. Side menu, phone top bar and drawer; the primary button fill (white text) on light, matching the website's main buttons; the success toast; primary text and icons on light; inverted backgrounds.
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
- **Brick** (#b3362f; #e8806f on dark): error fills and dots ("Long overdue", a red summary note).
- **Brick Wash / Brick Ink** (#f7e3df / #9b2c2c; dark #3d1f1c / #f0a093): error banners, the error toast and field error text, with #6e1f1a (dark #f0a093) for text on the wash.

Hover and press tints are the near-black at low alpha (6% and 9%), never a cool grey. Hover and selected rings on rows and controls are rose gold deep at 30% and 50% alpha (`inset 0 0 0 2px #9a5a474D` / `#9a5a4780`), and the theme's accent status fill is rose gold too.

### Native control aliases
A few native controls stay native (form fields that submit plain form data or feed react-hook-form, and the Orders spreadsheet). They draw from the theme through `ax-*` Tailwind aliases declared in `@theme inline` in `src/app/globals.css`: `ax-surface`, `ax-muted`, `ax-text`, `ax-text-secondary`, `ax-border`, `ax-border-control`, `ax-neutral`, `ax-accent`, `ax-error`, `ax-error-muted`, `ax-success`, `ax-success-muted`, `ax-warning`, the `rounded-ax-element` radius and the `rounded-ax-container` radius (`--radius-ax-container`, the 9px container step, for native panels such as the share panel's `details`), each a `var()` of the Astryx token Astryx's own inputs use. They are the only sanctioned way for non-Astryx markup to take colour in rebuilt staff pages.

### The `.lux` bridge
Sections not yet rebuilt still draw with the original Tailwind names (`forest`, `gold`, `ivory`, `parchment`, `charcoal`, `ink-soft`). Inside `.lux` (applied to `#main` by the dashboard layout, and to the buyer-facing pages) those names resolve to this palette: forest to #140e12, gold to #c4846f, gold-deep to #9a5a47, gold-soft to #f0cfc2, ivory to #fffbf8, parchment to #f9ece7, charcoal to #140e12, ink-soft to #75606a. The bridge is transitional; new staff work uses the Astryx theme tokens, not these names.

### Named Rules
**The Rationed Rose Rule.** Rose gold marks where a hand is guided or what has been earned (links, the selected menu item, focus and hover rings, the collected bar). The primary button is near-black, not rose. If a screen shows rose gold on something that is none of these, remove it.

**The Warm Status Rule.** Warnings, information, errors and selection are drawn in the palette's own warm hues (warnings ochre, information mauve, errors brick red, done and paid sage, selection rose). A cool blue, a lemon yellow, a bright base-theme red or green on a staff screen is a leak from the base theme; fix it in the theme.

**The One Theme Rule.** Every colour reaches a page through the Vinere theme's tokens. Pages never set hex values, never override `:root`, and never restyle one instance of a component; a change to a kind of part is a theme change.

## Typography

**Heading Font:** Cormorant Garamond (`--font-cormorant`, fallback Georgia, serif), loaded by next/font in `src/lib/lux-theme.ts`. Its high-contrast serif gives page titles the website's jewellery voice.
**Body Font:** Jost (`--font-jost`, fallback the system sans stack). A clean geometric sans for everything worked with: labels, figures, controls, menu items.

The scale is Astryx's at a 14px base and 1.2 ratio; on coarse-pointer screens under 1024px it steps up to a 16px base automatically.

### Hierarchy
- **Display** (Cormorant 400, 2.1875rem / 35px, line-height 1.26): the page title only, as `Heading level={1} type="display-2"`. In the greeting the first name is set in italic rose gold deep (`<em>`, as on the public website): "Welcome back, *first name*".
- **Headline** (Cormorant 500, 1.25rem / 20px, line-height 1.4): card and section titles, `Heading level={2}` ("Money owed to you", "Waiting longest").
- **Figure Summary** (Jost 500, the theme's `xl` step, between Figure and Figure Total, tabular; `Text type="large" size="xl"`): each figure in a page's summary strip. Always ink, never tinted by its status.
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

Register pages (Memos, Who owes me, Orders, Trading, Buyers, Expenses, Returns, P-Vinere) follow one frame: a header row (Display title and a secondary-colour line left; actions right, wrapping), an optional summary strip, then one filter `Card` (padding 16px) holding search, sort and the status filter, then the register itself and `Pagination` under it. Registers switch form at `lg` (1024px): an Astryx `Table` (density `compact`, hover on) at `lg` and up, a divided, padded `List` below it. The status filter switches with it: a `SegmentedControl` at `lg` and up, a `Selector` below. The Orders and Trading column pickers show only at `lg` and up. Registers with a short category filter (Expenses) use a `Selector` at every width; the Money history filter follows the `SegmentedControl` / `Selector` switch.

Every staff page header is the shared `PageHeader` (`src/components/page-header.tsx`): an `HStack` (gap 12px, bottom-aligned, wrapping) with the Display title and an optional secondary-colour description on the left and the page's actions (gap 8px, wrapping) on the right. Expenses, Returns and Trading use it; earlier pages draw the same frame inline.

Detail and statement pages (memo detail, buyer statement, Money) are a single narrower column capped at 896px (`VStack gap={6} maxWidth={896}`). Their header row leads with a back link (supporting `Link`, Lucide `ArrowLeft` at 16px, "All memos", "All buyers") above the Display title, then a status line; actions sit to the right, wrapping beneath on phones, and are hidden in print.

Layout is drawn with Astryx `HStack`, `VStack` and `Grid`, not raw `div`s. A `Grid` with fit-to-width columns (`columns={{ minWidth: 200, repeat: "fit" }}`) stretches whatever it holds, so a button in one is wrapped in an `HStack` to keep its natural width.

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
*The house's dark frame.* `AppShell` (variant `elevated`, phone menu below `lg`) with `SideNav` drawn inside a dark-mode `Theme`, so the menu is always near-black (#140e12) while the page sits in a light-mode `Theme` inside it. The header is the gem mark with "Vinere / Jewellery" and the button that shrinks the menu to icons (it moves to the footer once shrunk). Rows follow the job: Overview first, then Selling, Stock, Accounts, and Settings last. Pages used now and then sit under a parent (Private pieces under Inventory; Trading and the company books under Orders; Buyer requests and Buyer access under Buyers; Rates and Team under Settings) and open from its arrow; the row opens by itself while one of its pages is on screen. Rows are 40px tall, 44px in the phone drawer, and no two share an icon; the current page is rose gold light on a rose tint with a 3px bar at its edge. The scrollbar is the menu's own mauve. What is open, and whether the menu is shrunk, is kept in a cookie. Counts show as a neutral `Badge` at the row's end (the buyer-request count only; it moves up to Buyers while that row is closed). The footer holds the person's Avatar, name (label) and role (supporting), and an icon-only ghost "Sign out" button. All links go through Next's `Link` via `LinkProvider`.

### Buttons
*One voice per screen, in the website's near-black.* The first action in a header row is `variant="primary"`: near-black fill (#140e12) with white text in light mode, rose gold light (#e2a690) with noir text in dark mode, 6px radius, a leading Plus icon. This is a theme component override (`button` `variant:primary` in `vinereTheme.ts`), never a page prop. Every other action beside it is `variant="secondary"` (white with a control border, noir text). Inside a banner the action is a small default button. Icon-only buttons are `ghost` with a tooltip. Hover and press are near-black tints from the theme.

The app's own `Button` in `src/components/ui.tsx` is a thin wrapper over Astryx `Button` that keeps the props older pages pass: `primary` stays primary, `ghost` maps to Astryx `secondary`, `danger` to `destructive`, `loading` to `isLoading`; a leading icon child is moved into Astryx's `icon` slot and the label is taken from the text. File downloads ("Download Excel") are a secondary button with a leading Download icon rendered as a plain anchor (`src/components/download-button.tsx`), so the file arrives by a normal browser request.

### Page Header
`PageHeader` (`src/components/page-header.tsx`) takes `title`, an optional `description` and `actions`; it is the only header new staff pages use. See Layout for its frame.

### Cards
*Plain white paper.* `Card` on the warm ground: 24px padding in the main column, 20px in the side column, 9px radius, hairline edge. Each card leads with a Headline title and a Supporting subtitle, with a "See all" style link at its top right or foot. Cards hold statements, charts and short lists; they never wrap a single number as a stat tile.

### Summary Strip
*A line of the ledger, not a row of tiles.* `KpiStrip` (`src/components/kpi.tsx`) is one `Card` with no padding holding a `dl`: figures sit side by side, separated by hairline rules (`border-ax-border`), two to a row on phones with a rule between and above rows, all in one row from `lg` with a rule before each figure; an odd last figure spans the phone row. Each figure is a Supporting label, a Figure Summary value in ink, and a Supporting note. A figure that needs attention gets a `StatusDot` beside its note (ochre `warning`, brick `error`, each with a spoken label); the number itself is never coloured.

### Statement
*The signature component.* Shared as `MoneyStatement` and `StatementLine` in `src/components/statement.tsx`, used on the Overview and on Who owes me. A ledger of label-and-amount lines (`HStack justify="between"`, 8px vertical padding) separated by hairline `Divider`s, with a `Divider variant="strong"` ruled above the total and a double strong rule (two strong dividers) under it, as an account book closes a sum. Line labels are body text in mauve, with an optional supporting note beneath; amounts are Figure, the total is Figure Total with its note ("3 buyers"). In the money card a labelled `ProgressBar` with a value label ("Collected so far") closes it. The same lines carry Sales and net profit for the latest month, each with its change on the month before as the note ("up 25% on Nov '26"), above the monthly chart.

The memo detail and buyer statement open with the same block, built from `StatementLine`s in a `Card` (padding 24px): "Billed" (buyer: "Total billed") and "Paid", a strong rule, then "Balance due" as the total (on a memo, "Fully paid" or "Nothing billed yet" once nothing is owed) with its waiting note ("Waiting 3 weeks · since 2 Nov"), the double strong rule, and a `PaidBar`. An overdue memo adds a `StatusDot` and "Overdue" or "Long overdue" above the bar. The P-Vinere staff view of a memo shows only a two-line statement ("Value of your pieces", "Your pieces sold") and a supporting note, with no money actions.

On the buyer statement, each memo still owing money (or with pieces out) is a full `Card` (padding 20px): the memo number as a Headline link with a `StatusDot` and word, its order, trading and payment lines as ruled statement rows (payments muted, with a leading minus), a strong rule, then Billed, Paid and Balance due as labelled tabular figures aligned right. Paid memos fold into one "Paid memos" register card on screen (compact divided `List`, each row linking to its memo, the bill amount and a sage `StatusDot`); the printed statement still shows every paid memo as a full card.

### Paid Bar
`PaidBar` (`src/components/paid-bar.tsx`) is an Astryx `ProgressBar` with its label hidden (still read aloud): `variant="accent"` (rose gold) while money is due, `variant="success"` (sage) once the bill is paid in full.

### Lists
*Registers of people.* `List` with `edge="flush"` and `density="compact"`, dividers on for registers (Waiting longest, Latest payments). Each `ListItem` has the buyer as label, a supporting description, and the amount as tabular Label in `endContent`. Dense data always goes in rows, never in a grid of cards.
- **Waiting longest** rows lead with the age itself: the days figure (tabular semibold Label) stacked over "days" (Supporting) in a fixed 44px column, then the buyer, with a `StatusDot` and "Since <date>" below.
- **Latest payments** rows read buyer, "Memo <no> · <date>", and the amount with a leading plus.
- **Profit** (`src/app/dashboard/profit/page.tsx`) says each figure once. One `Card` answers first: net profit as the lead figure with sales and margin under it, and beside it what made it up (each company, then expenses as a grey bar with a minus). The tabs By month, By buyer and By piece hold the detail; the first two share `breakdown.tsx`, a `Table` from `xl` and a `List` below, where the bar under each profit replaces a separate chart (red for a loss). No total rows, since the card already has the totals. Empty amounts are a dash.
- **Top buyers** rows put the amount on the name line (name left, amount right), so the share bar below runs the row's full width and every bar has the same length to compare; the profit sits under the bar as Supporting.

### Register Tables
*The books, row by row.* Memos (`src/components/memo-list.tsx`) and Who owes me (`src/components/receivables-browser.tsx`) render an Astryx `Table` (density `compact`, `hasHover`, money columns right-aligned and tabular) at `lg` and up, and a `List` with `hasDividers` and `edge="padded"` below. In both forms:
- The record's name or number is a plain rose gold label `Link` (semibold) to its page.
- Status is a `StatusDot` and a word, never a `Badge`. Memo states map to dot variants: "Paid" `success` (sage), "Partial" `warning` (ochre), "Unpaid" `error` (brick), "Out" `accent` (rose), anything else `neutral`; an open memo's age sits beneath as Supporting text.
- A row carries at most one secondary action (a small default button, such as "Record payment", which opens an inline row beneath it).
- `Pagination` (Astryx) sits under the register.

- **Buyers** (`src/components/buyers-browser.tsx`) is an Astryx `Table` at `lg` and a padded `List` below; a phone row ends with "owes $…" as tabular Label, or "Nothing due" in Supporting. Possible duplicates show above the register as a warning `Banner` holding a `List`.
- **Expenses** and **Returns** (`expenses-browser.tsx`, `returns-browser.tsx`) follow the same frame: a filter `Card` with a search `TextInput` (with clear) and, for Expenses, a category `Selector`; the register in a `Card` with no padding (`Table` at `lg`, padded `List` below); `Pagination` under it when there is more than one page.

### Record Registers on Detail Pages
*The lines behind a total.* Each is a `Card` (padding 20px) with a Headline and a compact or divided `List` (`edge="flush"`).
- **Pieces on this bill** (memo detail): each row links to its piece, "#<no> · <style>" as the label, kind and sale date below, the price as tabular Label at the end.
- **Out on this memo**: pieces with the customer but not sold appear as a warning `Banner` ("Out on this memo, not billed") holding a divided `List`, each row ending in "Since <date>".
- **Payments** (memo detail): each row leads with a 20px Lucide icon instead of a status word (a `Check` in success ink for received, an `X` in secondary ink for cancelled, each with an accessible label); the amount is the tabular label (struck through when cancelled); the description wraps and reads the date and either what was still due after it or the cancel reason. The only end action is "Cancel payment". The header line carries the count received and the tabular total.

### Transfers (Money)
*Who handed what to whom.* `src/app/dashboard/money/page.tsx`. Transfers are a padded, divided `List` in an unpadded `Card`. The label is the From name, a 16px Lucide `ArrowRight` in secondary ink (read as "to"), and the To name; the description holds the transfer number and dates, any note or reason, and the row's actions; the end shows the amount (tabular, `large` medium) over a `StatusDot` and word. Dots: waiting `warning` (ochre), logged `success` (sage), rejected and reversed `error` (brick), cancelled `neutral`. Accept and Reject stay as buttons; the rarer Cancel transfer, Reverse and Delete from ledger go in an Astryx `MoreMenu` (`src/components/money-actions.tsx`), unless one of them is the only action, when it is a small ghost button. What each state means is said once, in the section's Supporting subtitle under its Headline, not on every row. "Totals by person" is a `Table` at `lg` and a `List` below. The History filter is a `SegmentedControl` at `lg` and a `Selector` below, with Astryx `Pagination` (`history-controls.tsx`).

### Orders Spreadsheet
*The one native table.* Orders (`src/components/orders-browser.tsx`) keeps native `<table>` markup for its 28-column spreadsheet, because the column picker hides columns by `data-col` with a generated stylesheet. Its cells, header and borders are drawn only with the `ax-*` aliases (`ax-border`, `ax-muted`, `ax-text`, `ax-text-secondary`, `ax-accent`, `rounded-ax-element`). Everything around it (header, filters, phone `List`, `StatusDot`s, `Pagination`) is Astryx. The column picker (`src/components/column-picker.tsx`) is a secondary `Button` ("Columns", with a shown/total count in `endContent`) opening a `Popover` with a compact `CheckboxList`; locked columns are disabled and labelled "(always shown)". Trading (`src/components/trading-browser.tsx`) follows the same pattern (native spreadsheet at `lg`, Astryx filter card, phone `List`, `Pagination`) and reuses the exported `badge` helper from `orders-browser.tsx`, which draws payment state as a `StatusDot` and its word.

### Form Fields
*Native, but themed.* `Field`, `SelectField` and `TextAreaField` in `src/components/ui.tsx` stay native inputs (they submit plain form data and work with react-hook-form) and take Astryx's control look through the `ax-*` aliases: control border (#d9c7bf), surface fill, 6px element radius, a rose gold focus border and 2px outline, a brick border when invalid, a muted fill when read-only. The read-only look applies to text fields and text areas only: browsers treat every `<select>` as read-only, so native dropdowns never take it. Labels are 14px medium ink; hints are secondary; errors are brick ink with `role="alert"`. Height is 44px on phones and 40px from `md`.

### Progress Bars
Rose gold fill on the warm track (#e8dbd3), fully rounded. Labelled and with a value label when it is the point of the block; label hidden (but still present for screen readers) and `variant="accent"` when it is a relative share bar under a list item.

### Status Dots and Banners
`StatusDot` beside supporting text marks age and state: `warning` ("Overdue", ochre) and `error` ("Long overdue", brick), each with a text label. `Banner` (non-collapsible) carries page-level notices: `error` (brick wash, brick ink) for a refused or partly loaded page, `warning` (ochre wash, ochre ink) for money waiting to be accepted, with its action in `endContent`. The app's `Notice` (`src/components/ui.tsx`) is an Astryx `Banner` with status `error` or `success`.

### Share Panel
`src/components/share-panel.tsx`, on Inventory. A native `details` in a hairline-bordered surface panel (container radius). Its summary is a 44px row: a rose gold Lucide `Share2` icon and the label on the left, a `ChevronDown` in secondary ink on the right that turns when open, a muted hover. Inside: the new-link form (native fields, an Astryx `Switch` for "Show list prices on this link") and a divided `List` of links, each with a `StatusDot` (active `success`, expired or switched off `neutral`) and small "Copy link" and "Open" buttons and a ghost "Switch off".

### Danger Zone
*Deliberate, never loud.* `DeletePermanently` (`src/components/delete-permanently.tsx`) under a "Danger zone" Headline at the foot of a detail page: a native `details` with a brick border at 40%, the surface fill and the element radius; its 44px summary is semibold brick ink. Open, it lists the consequences, then either an error `Notice` explaining why deletion is blocked or a password field and a destructive "Delete permanently" button. Hidden in print.

### Toasts
`src/components/toast.tsx`. A success toast is near-black (#140e12) with white text and a rose-soft check; an error toast is the brick wash with a brick border at 40% and brick ink.

### Links
`Link` with `type="label"` in rose gold deep, followed by a 16px arrow icon, for "Who owes me", "Full report", "See everyone". Inline links inside running text are underlined (`hasUnderline`).

### Loading
`Skeleton` blocks in the skeleton tint (#ece1da) inside the same `Card` and column structure as the page they stand in for, marked `role="status"` with an `aria-live` region.

### Secondary link buttons
Invoice (`src/components/invoice-link.tsx`), Combined invoice and Print are Astryx secondary `Button`s with a leading 16px Lucide icon, hidden in print. On the memo detail page the one primary action is "Record payment" (shown only while money is due and the person may record it), with Invoice and Print as secondary.

## Do's and Don'ts

### Do:
- **Do** build staff pages from Astryx components and the Vinere theme; colour and spacing come from theme tokens.
- **Do** keep the side menu near-black (#140e12) in a dark-mode Theme and the content in a light-mode Theme.
- **Do** use exactly one primary (near-black #140e12, from the theme override) button per header row; the rest are secondary.
- **Do** set every money amount in tabular Jost, right-aligned opposite its label.
- **Do** use Cormorant only for `Heading` page and section titles.
- **Do** show dense data as `List`/`ListItem` or `Table` rows, with a `StatusDot` and text for age or state.
- **Do** keep work areas white on the warm ground (#f6f1ec, `bg-app-ground`), separated by hairlines.
- **Do** close a statement total with a strong rule above it and a double strong rule below; reuse `MoneyStatement` rather than rebuilding it.
- **Do** show a register as an Astryx `Table` at `lg` and up and a divided, padded `List` below, with `Pagination` under it.
- **Do** keep page summaries in one ruled `KpiStrip` card, figures in ink, with any urgency as a `StatusDot` beside the note.
- **Do** draw any native control the app keeps with the `ax-*` aliases, never with `.lux` names or hex.
- **Do** start every new staff page with `PageHeader`; cap detail and statement pages at 896px with a back link above the title.
- **Do** keep everyday row actions as buttons and move rarer ones into an Astryx `MoreMenu`.
- **Do** say what a state means once, in the section's subtitle, rather than on every row.
- **Do** wrap a button placed in a fit-to-width `Grid` in an `HStack` so it keeps its natural width.

### Don't:
- **Don't** set hex values, `style={{}}`, arbitrary Tailwind values or `:root` overrides in a page; change the theme instead.
- **Don't** use rose gold for decoration, large fills, backgrounds or the primary button; it marks links, selection, focus and hover rings, bars and earned figures only.
- **Don't** colour a figure by its status (no red, amber or green numbers); status goes in a dot and a word.
- **Don't** give a register row more than one secondary action.
- **Don't** use Rose Gold Light (#e2a690) on light surfaces or Rose Gold Deep (#9a5a47) on the near-black menu.
- **Don't** set figures, labels or buttons in Cormorant.
- **Don't** lead a page with a hero metric and a row of same-size stat cards; lead with the statement.
- **Don't** use `Badge` for anything but counts.
- **Don't** let blue or yellow from the base theme reach a staff screen; warnings are ochre (#b7832c), information is mauve (#6b5560), errors are brick (#b3362f).
- **Don't** add new uses of the `.lux` Tailwind names (`forest`, `gold`, `ivory`) in rebuilt staff pages; they exist only to carry older sections until they are rebuilt.
- **Don't** use the staff `ui.tsx` parts on public or buyer pages, or `site/form-controls.tsx` in the staff app; the two sides keep their own controls.
- **Don't** restyle the Inventory design grid into Astryx; it is the same grid the buyer catalogue and public share links show, and keeps the website's `.lux` look.
- **Don't** give native `<select>` dropdowns the read-only look.
