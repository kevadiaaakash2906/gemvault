---
name: release-review
description: Review the Vinere Ledger before a release. Use when asked for a release review, "is this ready to ship", or before merging to main.
---

# Release review

Review what changed since the last release (`git diff origin/main...HEAD`, or the range you are given). Report problems; change nothing unless asked.

## 1. Run the checks

- `npm run check` (lint, typecheck, tests, build)
- `TEST_DATABASE_URL=postgres://... bash scripts/run-rls-tests.sh` on an EMPTY throwaway database, never the live one: it drops the schema
- `npm run e2e`
- `npm audit --omit=dev`

Say which ran and which could not. Never report a check as passed without running it.

## 2. Read the changes

- **Roles:** every new page calls `requirePermission`, every server action checks the role, and the database enforces the same rule. Owner: everything. Staff: everything except Team. Seller: no Rates. P-Vinere staff: only their own pieces. Buyers: no role, catalogue only.
- **Database:** every new table has row level security, every view uses `security_invoker = true`, every function sets `search_path`, and nothing new is granted to `anon` by accident.
- **Buyers and share links:** nothing shows costs, other buyers, private pieces or a supplier's style number.
- **Money:** amounts are in USD and order costs in INR. Labels, columns and sums never mix them.
- **Speed:** no page reads a whole table to show a total. Independent queries run together in `Promise.all`.
- **Secrets:** no keys in the code. Only the publishable Supabase key has a `NEXT_PUBLIC_` name.
- **Tests:** each new rule has a test in `tests/` or `supabase/tests/`, including one for who is refused.

## 3. Migrations

- The number is new and higher than the last one. Files already run on the live database are never edited or renamed.
- Say for each one whether it runs before or after the website goes online, and what breaks in the wrong order.
- Say whether it changes or deletes existing data, and how to undo it.

## 4. Report

Start with **Ready** or **Not ready**. Then list the problems, worst first, each with its file, what goes wrong and the fix. End with the release steps in order, and what to click through on the live site afterwards.
