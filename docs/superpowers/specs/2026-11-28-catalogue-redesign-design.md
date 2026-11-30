# Smartify catalogues 2026–27: design

Date: 2026-11-28 · Status: draft for owner approval · Owner: Abhi

## Why

The catalogue at catalog.smartify.in is a 60-page PDF made by hand ("Copy of B2B brochure for Smartify") in an old visual style: bold Inter headlines, dark bars, numbered labels, tag pills, check-mark lists and a stats band. Every product page uses the same spec-sheet template, so after page 6 the book stops being visual. Prices are typed in by hand and have drifted from the product data (TOQ 4T shows ₹32,000 in the PDF against ₹13,116 in `products.json`).

We want two catalogues, both premium and minimal (reference: Apple, Dyson, Mi; Basalte for the customer book, LifeSmart for the dealer book), in Smartify's real design system, generated from product data so prices and specs can never drift again.

## Goals

- **Customer catalogue**: makes a homeowner want the product. Big product images, finishes, very little text. Shared on WhatsApp via catalog.smartify.in.
- **Dealer catalogue**: a detailed technical reference for installers and dealers: how the system fits together, full specs, wiring and load notes, what each product needs, SKUs. No prices: dealers get prices on business.smartify.in.
- Both generated from data in one build, re-run when a price or product changes.
- The customer book's prices appear only in a price list at the very end. The dealer book has no prices at all.
- A/B test whether the customer price list helps or hurts enquiries.

## Non-goals

- Changing the catalog.smartify.in viewer (full-screen, one page at a time, phone-first) beyond what the A/B split needs.
- Real photography. This build uses what exists plus generated room backgrounds; real install photos replace them later without layout changes.
- Third-party brands (ABB KNX, Dorset, Edge, Aqara, other `NC-`/`KNX-` items). Smartify-brand only.
- A print-shop version (bleed, CMYK). Screen PDF only.

## Anti-goals (a failure even if it works)

- Anything that reads as "AI slop": centred pills, stats bands, uniform card grids, gradients, invented quotes, giant tight sans headlines. Abhi has rejected these before.
- Dealer prices reaching a customer or the public (see Constraints).
- Generated imagery passed off as a real install or a real customer home, or any generated pixel on the product itself.
- The supplier's name, logo or image host appearing anywhere (file names, PDF metadata, image pixels).
- Prices that differ from `products.json` / Smartify Business.

## Constraints

1. **Design system** is Smartify Pro: `smartify-pro/smartify-pro-frontend/DESIGN_SYSTEM.md`, section "Public marketing pages", tokens in `src/globals.css`.
   - Display: Newsreader 400, every heading ends in a `#0FABBB` full stop. Body: Inter.
   - Text `#0F172A`, secondary `#475569`, muted `#5B6B80`, hairlines `#DCE3EA`, label text `#066F7B` (small uppercase, letter-spaced).
   - Surfaces: white, tint `#F2FAFB`, mist `#E7F6F8`. Ink `#0B1220` only for a rare dark band (Abhi dislikes dark slides; use at most once per book, e.g. the back cover, or not at all).
   - `#087E8C` for the one filled action (the consultation button).
   - Icons: lucide only. Product frames: the soft two-layer marketing shadow.
   - Banned list from the doc applies in full.
2. **Logo**: the small Smartify mark only (`smartify-pro-frontend/public/logo512.png`), no wordmark.
3. **Product photos**: the high-fidelity masters from the inventory system (IMS stock feed `image_url`, key in SSM (parameter name supplied at build time via env, never committed), JSON field `apiKey`; see `smartify-pro-backend/scripts/ims_catalog_refresh.mjs`). They are transparent PNG renders, consistent gold-frame angle. Download at build time into a git-ignored cache, crop to alpha bbox, downscale (max 2400 px). Never hot-link the supplier host; never write its URL or name into any output. Check each photo for a printed supplier logo before use (one shutter-module master had one; see the OCR approach in memory `product-photos-can-print-supplier-logo`). Fall back to `smartify-business/public/images/products/smartify/*.webp` only where IMS has no image.
4. **"Works with"** is shown as logos only: Zigbee, Amazon Alexa, Google Home, Apple (Simple Icons, monochrome in text colour at ~82% opacity, ~22 px tall). Matter added where a product actually supports it.
5. **This repo is public.** It must never contain dealer prices (history was already rewritten once, 2026-11-07). No catalogue build reads dealer prices.
6. **Prices**: customer price = `pricing.srp_inr` in `products.json`, which is GST-inclusive. The price list carries an edition date and "Prices valid until …". The dealer book never shows a price.
7. **Format**: 16:9 landscape, 1600 × 900 CSS px pages (as the samples), so the existing viewer and page previews keep working. HTML + CSS templates rendered to PDF with headless Chromium (Playwright), the same way the current PDF and Business decks were made. Fonts embedded.
8. **Short links** `/p/<slug>` in `catalogue/pages.json` are public and must not be renamed. With family pages, several slugs point at the same page; that is accepted.
9. **Deploys** go only through the existing approval pipeline (merge to `main`). No manual deploys.

## Approaches considered

| | Approach | Trade-off | Decision |
|---|---|---|---|
| A | Generate from product data: HTML/CSS templates + `products.json` + IMS photos, printed to PDF by headless Chromium | Prices and specs never drift; re-run on change; fine art direction is code, not drag-and-drop | **Chosen** (Abhi, 2026-11-28) |
| B | Design in Figma, export PDF | Hand-tweakable by a designer; every price change is manual; drifts like today | Rejected |
| C | One-off hand-written HTML, no data link | Fastest first edition; goes stale like today | Rejected |

Structure: a **visual restructure** (family pages, flagship spreads, swatches) was chosen over a page-for-page restyle of the 60 pages (Abhi, 2026-11-28).

## Decisions made with the owner

- Pro design system, not the Business decks or smartify.in styles.
- Visual restructure; premium, minimal, white space over decoration.
- Generated from data (approach A), using IMS data and photos.
- Image generation (Azure OpenAI, Reepl) is allowed for backgrounds and room scenes.
- Two books: customer (Basalte-like) and dealer (LifeSmart-like).
- Customer book: prices only in a price list at the very end, with a priced (A) and unpriced (B) build that are A/B tested.
- Dealer book: no prices at all, one build, shareable openly; it sends dealers to business.smartify.in for prices (Abhi, 2026-11-28). It covers technical specs in detail; no solution chapters or bills of materials.
- Sample pages approved as the direction: `prototypes/catalogue-2027-spike/Smartify-Catalogue-samples.pdf` (cover, TOQ opener, TOQ 10T page). In the final books the product page drops the inline price (prices move to the end).

## The customer catalogue

Tone: Basalte. One idea per page, product huge, a few words. Roughly 34–40 pages.

1. **Cover**: white, hero product (TOQ 10T+3S), "Smart, by design." Edition label "Catalogue 2026–27".
2. **One app, every room**: a generated room scene with real panels composited, one line on what Smartify is.
3. **Contents**: the families as large type, nothing else.
4. Per family (TAC, TOQ, Interface, Layer, Aware, Core, Lume, Reach), in this order:
   - **Opener**: tint page, huge family name, one line, hero render. For TAC, TOQ and Interface, a second full-bleed room page (generated room + real product composited) with one short line.
   - **Product pages**: flagships get their own page (layout of sample page 3: big render left, label + Newsreader headline + one sentence + 4–5 hairline spec rows + swatches right). Products that differ only by button/channel count share a **family page**: shown side by side at true relative size, each with name and one fact (e.g. TAC 1–4 on one page; TOQ 4T/8T/10T on one page; TOQ socket and fan variants on another).
   - **Finishes page** for TAC (white, grey, gold) and TOQ (glass white/black × frame silver/gold/black): the same product repeated in every finish with swatches, Basalte "collection" style.
5. **Layer** gets a simple drawing: an existing switch with the module behind it ("your switches stay"). **Core** gets a hub-and-spoke drawing. Drawn in the design system's line style, not generated.
6. **Works with**: one page of logos.
7. **Warranty and support**: one quiet page, only claims Smartify already makes publicly (5-year warranty, professional installation). No invented promises.
8. **Key specs**: dense appendix, all products, small type, hairline table.
9. **Price list** (priced build only): all products by family, GST-inclusive, edition date.
10. **Back page**: "Book a free consultation" with the one filled button (`#087E8C`) linking to WhatsApp `https://wa.me/917949121212?text=<prefilled>` and smartify.in.

Which products are flagships (own page) vs family pages is left to the builder within the ~40-page target; TOQ 10T, TAC 6+, Interface 10, Convergia, Aware Wave Pro and Core Matter are the starting list.

## The dealer catalogue

Tone: LifeSmart, in the same design language, denser. Roughly 50–60 pages. No prices anywhere.

1. Cover (same system, "For installers and dealers" label).
2. **The system**: one diagram of how Core gateways, Interface panels, TAC/TOQ switches, Layer modules, Aware sensors, Lume, Reach and the app connect (Zigbee mesh, Matter bridge, cloud/local). Drawn, not generated.
3. **Protocols and ecosystems**: logo page plus a compact compatibility table (from today's page 4, redrawn).
4. Per family: a short opener (no room scenes needed), then **one product per page**: render, SKU, 3–5 lucide icon features, "Works with" logos, full spec table (from `specs` and the technical description), load/wiring notes and warnings (the "⚠" lines in the data), and "Needs" (dependencies, e.g. which Core gateway). Finishes as swatches.
5. **Full spec appendix**: every product in one dense table set, for quick comparison.
6. Warranty, support and ordering: prices, stock and orders are on business.smartify.in for verified businesses.
7. Back page: "Prices and ordering: business.smartify.in" and contact.

## Pricing, builds and access

| Build | Price list | Where it lives | Who can get it |
|---|---|---|---|
| Customer A | Retail, GST-incl., at the end | catalog.smartify.in (variant A) | Anyone with the link |
| Customer B | None | catalog.smartify.in (variant B) | Anyone with the link |
| Dealer | None (points to business.smartify.in) | A public URL on catalog.smartify.in (path left to builder, e.g. `/dealer`), also linked from Smartify Business | Anyone |

- No build reads dealer prices, so no private data enters this public repo's build.

## A/B test (customer book)

- Same link, catalog.smartify.in. On first visit the viewer assigns A or B at random (50/50) and remembers it on that device (first-party cookie or localStorage). `/p/<slug>` links and page previews work in both.
- **No analytics scripts** are added; the site stays third-party-free. Measurement uses the enquiry itself: the consultation and WhatsApp buttons (in the PDF and on the page) carry a variant tag in the prefilled message or URL (e.g. "Ref: CAT-A"), so each lead arrives marked in the lead system. Where the tag is recorded and how it is reported (lead source field vs a note) is left to the builder, as long as it needs no change to how the WhatsApp bot answers.
- Success measure: enquiries per variant over the same period. Expect low volume; read results after a few months, not weeks.
- Downloaded PDFs keep their variant tag, so a forwarded PDF still attributes correctly.

## Questions the books must answer

Taken from about 88 WhatsApp chats and about 80 recorded calls (2026-11-28). The research notes and the list of facts to confirm are kept outside this public repo, in the private workspace `docs/catalogue-2026-27/`. No answer goes into either book until the owner confirms it there.

Most asked, in rough order, and where each is answered:

| Question | Customer book | Dealer book |
|---|---|---|
| Works with Alexa, Google Home, Apple Home, Matter? | "Works with" logo page | Logos on every product page + compatibility table |
| Do I need a hub, and how much does one cover? | One page "How Smartify works" | System page: Core coverage, devices per Core, range per hop |
| Works without internet? Power cut / inverter? | "Questions" page near the end | System page + per-product relay-state behaviour |
| Works with my own Zigbee hub (Home Assistant, Zigbee2MQTT)? Third-party switches on Core? | n/a | Compatibility table, only tested combinations |
| Neutral wire, box depth, plate size | Key specs appendix | Every product page, as fixed rows |
| Load ratings: fans (incl. BLDC), geysers, pumps, ACs | n/a | Every product page + a "Choosing the right module" page |
| Keep my existing switches? | Layer drawing page | Layer section: what fits behind which switch |
| Dimming: which LEDs and drivers, phase-cut vs 0–10V vs DALI | n/a | Lume/Layer "Choosing a dimmer" page with a driver-type table |
| LED strips: which controller, amps per unit, max strip length | n/a | Lume pages |
| Curtains: motor vs shutter module, track, weight | Curtain line on the Layer opener | Curtain page with limits |
| TAC vs TOQ (tactile vs touch); what each family name means | Contents page: one line per family; a TAC vs TOQ comparison page | Same, plus a family index |
| Finishes available | Finishes pages | Swatches on product pages |
| Warranty and service after install | Warranty page | Warranty page |
| What to plan at the wiring stage | n/a | "Before the electrician leaves" checklist page |
| Price and stock | Price list (variant A) | "Prices and stock: business.smartify.in" |

The dealer book adds two pages that the current catalogue lacks: **"Choosing the right module"** (load type → product) and **"Before the electrician leaves"** (neutral, box depth, wiring per load type).

## Imagery rules

- Product pixels always come from the real renders. Generated images are backgrounds and rooms only (Azure OpenAI or Reepl image generation).
- Room scenes: Indian homes, calm, daylight or warm evening, muted palette that sits under the teal; the real render is composited onto the wall with matching perspective and a soft contact shadow.
- No generated people's faces in close-up, no generated text, no other brands' devices in frame.
- Every generated scene is listed in the build manifest as generated, so real install photos can replace them later one by one.

## Build and update

- Lives in `smartify-product-catalog/catalogue/` next to the viewer. A new build step produces both books and their variants from `products.json` and the IMS photo cache.
- A product with `enabled: false` is left out. New Smartify products (e.g. TOQ 10T+3S, TOQ 6T+1F+1S, the water leak sensor) appear once they are in `products.json`.
- `pages.json` slugs are remapped to the new page numbers by the build (the existing guard that refuses a stale mapping stays).
- The old 60-page PDF stays available at its content-addressed URL; the landing page switches to the new edition.

## Known data issues to resolve before release

- Price drift between the old PDF and `products.json` (e.g. TOQ 4T ₹32,000 vs ₹13,116). The new books use `products.json`; Abhi confirms the figures before release.
- `products.json` image for TOQ 4T shows a fan-and-socket panel; IMS images fix this in the catalogue, the product data should be corrected separately.
- Edition label "Catalogue 2026–27" is assumed.

## Calls made by Claude after the builder check (owner may override)

- **Finishes come only from real renders.** `products.json` has no finish field. TAC finish renders exist in `images/` (White, Grey, Gold for TAC 1–4, 6, HL, SH, curtain, remote), so the TAC finishes page uses those. TOQ has renders for some glass/frame combinations only; the TOQ finishes page shows the combinations that have a render and lists the rest as swatches without a picture. Never generate a missing finish. A small hand-kept `catalogue/finishes.json` maps product → available finishes → image.
- **Family pages come from a hand-kept grouping file** (`catalogue/families.json`: family, page groups, flagship flag, order), not from name matching. Starting groups: TAC 1–4; TAC 6 / 6+ / S (scene); TAC HL / SH / F / K / SS (special); TOQ 4T / 8T / 10T; TOQ socket and fan variants.
- **IMS SKU mapping** uses `IMS_SKU_MAP` in `smartify-pro-backend/lambdas/SmartifyPro_BusinessPortal/imsSkuMap.mjs`. Fallback when IMS has no image: `smartify-business/public/images/products/smartify/*.webp`, never `products.json` `images.hero` (known wrong for TOQ 4T).
- **New products**: the cover uses TOQ 10T+3S only if it is in `products.json` at build time; otherwise TOQ 10T. Nothing in the book depends on an unreleased product.
- **A/B and page numbers**: the price list is always the last pages, so every page before it is identical in A and B and one `pages.json` mapping serves both. `/p/<slug>` and `#page=N` work in both; links never carry the variant; a new device is assigned at random.
- **One PDF per build**, images sized for screen, target at most 15 MB per PDF; no separate full-quality file.
- **Variant tag**: before relying on "Ref: CAT-A" in the WhatsApp prefill, the builder confirms (by replaying a message through the WhatsApp agent's test harness) that the bot treats it as an ordinary first message; if it would change the bot's reply, use a tagged smartify.in booking URL instead.
- **Fonts** downloaded once from Google Fonts into the build cache and embedded; the logo mark is used at 32 px, which `logo512.png` covers.

## Left to the builder

- Exact page list within the target lengths, flagship vs family-page choice, and copy (short, factual, in the house voice; no invented claims).
- How the A/B assignment and variant tagging are implemented in the viewer.
- Image-generation prompts and compositing method, within the imagery rules.
- Test strategy (at minimum: no price of any kind in the dealer book, no supplier name in any output, every enabled product present, every price matches the data).
