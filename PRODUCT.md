# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Two audiences, equally important:

- **Trade buyers:** jewellery retailers, wholesalers and other trade buyers. They visit the public website, request access, and once approved browse the buyer catalogue to find pieces to stock and sell. They are judging whether Vinere is a supplier worth buying from.
- **The Vinere team:** owner, staff and sellers who use the dashboard every day to record orders, trading, memos, buyer payments, expenses, returns and money sent between team members, and to check who owes what and the profit.

## Product Purpose

Vinere Jewellery makes fine diamond jewellery and sells it to the trade. The public site wins trade buyers and gets them to request access; the buyer catalogue shows approved buyers live stock with specifications and prices; the dashboard is the business's ledger, replacing the VINERELEDGER Excel workbook. Success: approved buyers find and order the right pieces quickly, and the team keeps accurate records with less effort.

## Positioning

- **We make it ourselves:** pieces come from Vinere's own workshop and craftsmen, not a reseller.
- **Live stock online:** approved buyers see what is actually available today, with shape, carat, metal weights and price.
- **Made to order:** a design can be changed in size, metal or stone on request.
- **Trade terms:** memo, invoicing and clear records for approved buyers.

## Operating Context

- Buyers browse on phones and computers, then confirm availability and order by message (WhatsApp, phone or email); Vinere invoices and ships insured, or the buyer collects.
- The team works from the dashboard throughout the day; exports are laid out like the VINERELEDGER workbook.
- Sub-businesses in the dashboard: P-Vinere and ADORNET.

## Capabilities and Constraints

- Stack: Next.js, Supabase, Tailwind CSS, hosted on Vercel.
- Roles: Owner (everything), Staff (everything except Team), Seller (no Rates; records sales on existing orders, edits Trading).
- Catalogue access is approved by Vinere; new accounts get no access until an owner assigns it.
- Buyers can share catalogue links (`/catalogue/[token]`) and request pieces.
- Undecided: seller portal and commissions, further reports.

## Brand Commitments

- Name: Vinere Jewellery ("Vinere"). Office: 1185 6th Ave, Suite 208, New York, NY 10036.
- **Diamonds are lab-grown.** Never describe them as natural or mined.
- **No public prices.** Prices are shown only to approved, signed-in buyers.
- Copy is written for the trade, in plain language.

## Evidence on Hand

- Logo: `public/vinere-logo-white.png` (white).
- Product videos and stills: `public/media/` (rings, bracelets, necklaces). No earrings or pendant photography yet.
- No testimonials, client names, press, certificates or delivery statistics on hand: do not invent them. Phone and WhatsApp numbers are not set yet (`src/lib/site.ts`).

## Product Principles

1. Show real stock and real details; never imply availability or claims that are not true.
2. Trade first: everything public leads to requesting access, and prices stay behind sign-in.
3. Make the workshop visible: craft and made-to-order are the reason to choose Vinere.
4. For the team, accuracy and speed beat decoration; the dashboard mirrors how they already work.
