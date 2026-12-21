---
version: 1
slug: "src-app-dashboard-page-tsx"
primary_target: "src/app/dashboard/page.tsx"
related_targets: ["src/components/app-frame.tsx"]
---

# Staff app: Overview and shell

Scope: the signed-in staff app (owner, staff, seller, P-Vinere staff). Stage 1 covers the shell (side menu, phone top bar and drawer) and the Overview page; the other sections follow in later stages and meanwhile take the new colours through the `.lux` remap.
Mode: Operate.
Audience and job: the Vinere team, many times a day: see what is owed and by whom, what came in, how the month is going, then jump to the task (add an order, record a payment).
Constraints: same data, queries and role permissions as before; built with Astryx components and the Vinere Astryx theme; no prices or claims invented; works on phones.

## Direction contract

THESIS: The Overview is a page of the firm's ledger, not a wall of KPI tiles: an account statement (billed, collected, a ruled "still owed" total) leads, with the people behind the numbers beside it. It refuses the category default of a hero metric plus same-size stat cards.

OWN-WORLD: The public website's world carried into the tool: near-black #140e12 shell, warm white #fffdfb work surfaces on a #f6f1ec ground, rose gold #9a5a47 for actions, links, selection and the collected bar; hairline warm borders; Cormorant only for page and section headings, Jost for every label, figure and control, with tabular numbers. Warnings in a warm ochre, information in muted mauve; no cool blue anywhere.

STORY: On arrival the owner reads how much is still owed and how much of it has come in, sees who has waited longest and what was just paid, checks this month against last, and starts the day's task from one primary action.

FIRST VIEWPORT: Date and "Welcome back, <first name>" on the left, "Add order" as the single primary button with the other shortcuts as secondary buttons on the right; below, a two-thirds column with the statement card then the sales and profit card, and a one-third column with Waiting longest and Latest payments.

FORM: Ledger statement with side registers. seed: none (pinned) Look: "Match the website (Recommended): Near-black and rose gold, the same fonts as the public site, so buyers, staff and the brand all feel like one Vinere. Calm white work areas, colour used sparingly." Approach: "Astryx components (Recommended): Rebuild screens with Astryx's app shell, tables, forms, drawers and charts, themed to Vinere." Delivery: "In stages (Recommended): First: the new look, menu and Overview page as one pull request for you to try." The Overview keeps the content and order of the existing page (statement of money owed, sales and profit, top buyers, waiting longest, latest payments); its form follows from that content in the pinned world.

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

Open decisions: the remaining sections' layouts (stage 2 onwards).
