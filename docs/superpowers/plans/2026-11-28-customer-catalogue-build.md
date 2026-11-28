# Customer Catalogue 2026–27 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Generate the new customer catalogue as two local PDFs, version A (with the price list at the end) and version B (without it). Both are built from `products.json`, the inventory photos and a confirmed-facts file, in the Smartify Pro design system.

**Architecture:** A Node build step in `catalogue/book/`:
- **Data:** loads products, family groupings, finishes and confirmed facts into one book model.
- **Templates:** pure functions turn the model into one HTML document of 1600 × 900 px pages.
- **Render:** a local Chrome (via `playwright-core`) prints it to PDF.

Inventory photos are fetched into a git-ignored cache by a separate script whose feed URL and key come from SSM and are never committed. This plan stops at local PDFs. Swapping the live catalogue (manifest, `pages.json` remap, A/B viewer) is Plan 3; the dealer book is Plan 2.

**Tech Stack:** Node 20 ESM, `node:test`, `sharp` (already a dependency), `playwright-core` with `channel: 'chrome'` (new devDependency), Google Fonts Inter and Newsreader downloaded into the cache.

**Spec:** `docs/superpowers/specs/2026-11-28-catalogue-redesign-design.md`. The visual reference is `../prototypes/catalogue-2027-spike/samples.html` (the approved sample pages).

## Global Constraints

- Page size 1600 × 900 CSS px, `@page { size:1600px 900px; margin:0 }`, print backgrounds on.
- Tokens: text `#0F172A`, secondary `#475569`, muted `#5B6B80`, hairline `#DCE3EA`, label `#066F7B`, full stop `#0FABBB`, action `#087E8C`, tint `#F2FAFB`, mist `#E7F6F8`. Display font Newsreader 400; body Inter 400/500/600.
- Every display heading ends in `<span class="stop">.</span>`.
- Banned: pills, stats bands, check-mark lists, numbered labels, gradients, invented quotes, dark full pages.
- Logo: the small mark only (`logo512.png` copied into `catalogue/book/assets/mark.png`), shown at 32 px, no wordmark.
- "Works with" shows logos only: Zigbee, Amazon Alexa, Google Home, Apple. Use Simple Icons `simple-icons@13.21.0` SVGs, committed into `catalogue/book/assets/logos/`.
- Customer price = `pricing.srp_inr`, GST-inclusive, formatted `₹23,469`. Prices appear only on the price-list pages and only in version A.
- No dealer price, no supplier name, and no supplier URL or host in any committed file or any output.
- The supplier's company name must not appear anywhere in the repo, in any case (a test enforces this; the pattern is built from fragments so the word itself is never committed).
- A spec value prints only if `facts.json` marks it `confirmed`, or if it is a plain `products.json` spec field the facts file does not override. Anything `pending` prints as "Confirming" in a draft build, and fails a `--final` build.
- Products with `enabled: false` are left out.
- Generated room images are background or room scenes only. The product pixels always come from real renders. Every generated scene is listed in `assets/rooms/manifest.json` with `"generated": true`.
- The public repo must never receive the photo cache or the built PDFs, until Plan 3 decides how the PDFs are released.

## Review Focus

1. **A product with no inventory photo:** it falls back to `smartify-business` webp, else the page still renders with a clear placeholder and the build reports it. It never crashes or leaves a blank page. *Test:* Task 3.
2. **A price of 0 or missing:** version A's price list shows "On request" for that product; it never shows ₹0. *Test:* Task 5.
3. **A long product name or many family members** (TOQ has 9): the family page splits into a second page instead of overflowing. *Test:* Task 4.
4. **A `pending` fact in a `--final` build:** the build fails and names each product and field. *Test:* Task 2.
5. **Text overflow at render time:** any element whose content overflows its page is reported by the render check. *Test:* Task 6.

---

### Task 1: Book data model

**Files:**
- Create: `catalogue/book/data.mjs`
- Create: `catalogue/book/families.json`, `catalogue/book/finishes.json`, `catalogue/book/facts.json`
- Test: `catalogue/test/book-data.test.mjs`

**Interfaces:**
- Produces: `loadBook({ products, families, finishes, facts }) -> Book`.
  - `Book = { families: Family[], products: Map<sku, Product>, pending: {sku, field}[] }`
  - `Family = { id, name, line, opener: {heroSku}, groups: Group[] }`
  - `Group = { kind: 'flagship'|'family', skus: string[] }`
  - `Product = { sku, slug, name, family, headline, sentence, specs: SpecRow[], finishes: Finish[], price: number|null, worksWith: string[], photo: null }`
  - `SpecRow = { label, value, status: 'confirmed'|'data'|'pending' }`
- Produces: `readJson(path)` helper.

**Data to write:**
- `families.json`: the 8 families in this order, each with a one-line description:
  - TAC: "Tactile switches"
  - TOQ: "Glass touch panels"
  - Interface: "Touchscreens and scene controllers"
  - Layer: "Modules behind your existing switches"
  - Aware: "Sensors"
  - Core: "Hubs"
  - Lume: "LED strip controllers"
  - Reach: "IR and RF blasters"
- `families.json` groups: TAC 1–4 · TAC 6 / 6+ / S · TAC HL / SH / F / K / SS · TOQ 4T / 8T / 10T · TOQ socket and fan variants. Flagships: TOQ 10T, TAC 6+, Interface 10, Convergia, Aware Wave Pro, Core Matter.
- `facts.json` is seeded from section 1 of the private answers file, with **public-safe values only**. Each entry is `{ sku | "*", field, value, status }`. The Section 2 conflicts are `pending`.

- [ ] **Step 1: Write failing tests**

  ```js
  test('groups products into families in the fixed order', ...)
    // assert.deepEqual(book.families.map(f => f.id), ['tac','toq','interface','layer','aware','core','lume','reach'])
  test('leaves out disabled products', ...)        // fixture product enabled:false is absent from book.products
  test('pending fact overrides data and is listed', ...)
    // spec row status === 'pending'; book.pending includes {sku, field}
  test('price is null when srp is missing or 0', ...)
  test('every enabled product belongs to exactly one group', ...)  // against the real products.json and families.json
  ```

- [ ] **Step 2:** Run `node --test catalogue/test/book-data.test.mjs`. Expected: FAIL, module not found.
- [ ] **Step 3:** Implement `loadBook` and the three JSON files. The headline and sentence come from the first paragraph of `description.consumer` (split on the first full stop).
- [ ] **Step 4:** Run the test. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(catalogue): book data model with families, finishes and confirmed facts`.

### Task 2: Final-build fact gate and repo hygiene tests

**Files:**
- Create: `catalogue/book/gates.mjs`
- Test: `catalogue/test/book-gates.test.mjs`

**Interfaces:**
- Produces: `assertFinal(book) -> void`. It throws `Error` with message `Pending facts: <sku>:<field>, ...`.
- Produces: `scanForbidden(paths: string[]) -> {path, match}[]`. It looks for the supplier's name (case-insensitive), `dealer_price`, `"DP"`, and any `http(s)://` host other than an allow-list: `smartify.in`, `catalog.smartify.in`, `business.smartify.in`, `wa.me`, `fonts.googleapis.com`, `fonts.gstatic.com`, `cdn.jsdelivr.net`.

- [ ] **Step 1:** Write failing tests:
  - `assertFinal` throws on a book with one pending row, and names it.
  - It passes on a book with none.
  - `scanForbidden` over `catalogue/book/**` returns `[]`.
  - A fixture file containing the supplier's name is caught.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement both functions.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `test(catalogue): final-build fact gate and forbidden-content scan`.

### Task 3: Inventory photo cache

**Files:**
- Create: `catalogue/book/photos.mjs`
- Create: `catalogue/book/ims-codes.json`: products.json SKU → inventory code, copied from `IMS_SKU_MAP` in `smartify-pro-backend/lambdas/SmartifyPro_BusinessPortal/imsSkuMap.mjs`, with comments stripped. Codes only.
- Modify: `.gitignore`: add `catalogue/.photos/` and `catalogue/.fonts/`.
- Test: `catalogue/test/book-photos.test.mjs`

**Interfaces:**
- Produces: `cropToAlpha(buffer) -> Promise<Buffer>` (sharp `trim` on alpha, then resize to fit 2400 px, PNG).
- Produces: `resolvePhoto(sku, { cacheDir, fallbackDir }) -> { path, source: 'ims'|'fallback'|'missing' }`.
- Produces: CLI `node catalogue/book/photos.mjs --fetch`.
  - It reads the feed URL from env `IMS_STOCK_URL` and the key from the SSM parameter named in env `IMS_SSM_PARAM` (JSON `apiKey`), via `aws ssm get-parameter`.
  - The SSM parameter name is the one exception to the forbidden scan. Keep it in `catalogue/book/.secret-names.mjs`, which is allow-listed by exact path.
  - It downloads each `image_url` and writes `catalogue/.photos/<sku>.png`.
  - It never logs the URL, the key or the host.
- Fallback dir: `../smartify-business/public/images/products/smartify/`, matched by product slug.

- [ ] **Step 1:** Write failing tests:
  - `cropToAlpha` on a fixture PNG with transparent padding returns a tighter image.
  - `resolvePhoto` returns `missing` for an unknown sku and never throws.
  - It prefers the cache over the fallback.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run the tests (expected: PASS). Then run `IMS_STOCK_URL=<from Abhi> node catalogue/book/photos.mjs --fetch`. Expected: a summary line `ims: N, fallback: M, missing: K` that lists the missing skus.
- [ ] **Step 5:** Eyeball a contact sheet of the cache for any printed supplier logo, using the OCR approach from the private notes, then commit (code only): `feat(catalogue): inventory photo cache`.

### Task 4: Page templates

**Files:**
- Create: `catalogue/book/styles.css`, taking tokens and base classes from the sample page.
- Create: `catalogue/book/templates.mjs`
- Create: `catalogue/book/assets/` (`mark.png`, `logos/*.svg`)
- Test: `catalogue/test/book-templates.test.mjs`

**Interfaces:**
- Produces page functions. Each returns a `<section class="page ...">` string, HTML-escaped:
  - `cover(book)`
  - `contents(book)`
  - `familyOpener(family, product)`
  - `roomPage(family, room)`
  - `productPage(product)`
  - `familyPages(group, products) -> string[]` (splits at 4 products per page)
  - `finishesPage(family, products)`
  - `worksWith()`
  - `howItWorks()`: inline SVG hub-and-spoke drawing of Core
  - `layerDrawing()`: inline SVG of an existing switch with the module behind it ("your switches stay")
  - `compareTacToq(tac, toq)`: side-by-side comparison of tactile vs touch
  - `questions(facts)`
  - `warranty(facts)`
  - `keySpecs(products) -> string[]`
  - `priceList(families, products) -> string[]`
  - `back(variant)`
- Produces: `bookHtml(book, { variant: 'a'|'b', draft: boolean }) -> string`. It produces the full document, numbers the pages, and puts the price list only in variant A, as the last pages before `back`.
- `back(variant)` links the WhatsApp button to `https://wa.me/917949121212?text=` + encoded `Hi, I saw the Smartify catalogue. Ref: CAT-A` (or `CAT-B`).

- [ ] **Step 1:** Write failing tests:
  - `productPage` contains no `₹`.
  - `bookHtml(...,{variant:'b'})` contains no `₹`.
  - `bookHtml(...,{variant:'a'})` contains `₹23,469` for TOQ 10T.
  - The price list renders `On request` for a null price.
  - `familyPages` with 9 TOQ products returns 3 pages.
  - Every heading has a `class="stop"`.
  - A product name containing `<` is escaped.
  - The `back('a')` link contains `Ref%3A%20CAT-A`.
  - A draft build shows `Confirming` for a pending row.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement the templates. Follow the approved sample layouts: cover, opener and product page. Families and finishes pages follow the Basalte "collection" pattern in the spec.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(catalogue): customer book page templates`.

### Task 5: Room scenes (generated backgrounds + real product)

**Files:**
- Create: `catalogue/book/assets/rooms/<family>.jpg` for TAC, TOQ, Interface and the "One app" page.
- Create: `catalogue/book/assets/rooms/manifest.json`, with entries `{ file, family, generated: true, prompt, productSku }`.
- Create: `catalogue/book/compose.mjs`: `composite({ roomPath, productPath, box: {x,y,w,h}, shadow }) -> Buffer` (sharp; adds a soft contact shadow).
- Test: `catalogue/test/book-compose.test.mjs`

- [ ] **Step 1:** Write failing tests:
  - `composite` output has the room's dimensions.
  - The product's pixel region is non-transparent.
  - Every manifest entry has `generated: true` and an existing file.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Generate empty-wall room plates with Azure OpenAI image generation, falling back to Reepl `generate_image`. Brief: Indian homes, calm daylight or warm evening, muted palette, a clear wall area at switch height, no people's faces, no text, no devices. Then composite the real render with `composite`.
- [ ] **Step 4:** Run the tests (expected: PASS). Look at each scene; reject any with warped perspective.
- [ ] **Step 5:** Commit: `feat(catalogue): room scenes with real product renders`.

### Task 6: Render to PDF and build CLI

**Files:**
- Create: `catalogue/book/render.mjs`
- Create: `catalogue/book/build-book.mjs`
- Modify: `package.json`: add the devDependency `playwright-core` and the script `"book:build": "node catalogue/book/build-book.mjs"`.
- Test: `catalogue/test/book-render.test.mjs` (skipped when Chrome is absent)

**Interfaces:**
- Produces: `renderPdf(html, { outPath }) -> Promise<{ pages: number, overflow: {page, selector}[] }>`.
  - It launches `chromium.launch({ channel: 'chrome' })`, loads the HTML from a temp dir next to copied assets, and waits for `document.fonts.ready`.
  - It checks every `.page` child for `scrollHeight > clientHeight` or `scrollWidth > clientWidth`, then prints with `preferCSSPageSize`.
- Produces the CLI: `npm run book:build -- --variant a|b [--final] [--out <dir>]`.
  - Default out dir: `catalogue/.verify/book/`.
  - Output files: `Smartify-Catalogue-2026-27-A.pdf` and `-B.pdf`.
  - Images are downscaled so each PDF is at most 15 MB; it fails if one is larger.
  - It prints the page count, the pending facts, the missing photos and any overflow.

- [ ] **Step 1:** Write failing tests:
  - A 2-page fixture renders to a 2-page PDF.
  - An overflowing fixture reports one overflow.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm run catalogue:test` (all green). Then run `npm run book:build -- --variant a` and `-- --variant b`. Expected:
  - Both PDFs exist and are under 15 MB.
  - B has exactly the price-list page count fewer pages than A.
  - Overflow is empty.
  - Pending facts are listed.
- [ ] **Step 5:** Render every page of A to PNG at 60 dpi and review them as a contact sheet against the samples and the banned list. Fix anything off. Then commit: `feat(catalogue): build customer catalogue PDFs`.

### Task 7: Draft review copy

- [ ] **Step 1:** Run `node --test catalogue/test/book-*.test.mjs` and `npm run catalogue:test`. Both must be green.
- [ ] **Step 2:** Run `scanForbidden` over `catalogue/book/**` and over the text extracted from both PDFs. It must return `[]`.
- [ ] **Step 3:** Copy both PDFs to `../prototypes/catalogue-2027-spike/` (outside the public repo) and send them to Abhi as the draft, together with the list of "Confirming" fields still waiting on Gagan.

### Task 4b: Smaller products and "how it's used" pages (owner feedback, 2026-11-28)

Owner feedback on the first draft: the product photos are too big, and the pages don't explain the use case (for example, how a retrofit module fits behind a switchboard).

**Files:** Modify `catalogue/book/templates.mjs`, `catalogue/book/styles.css`, `catalogue/book/families.json` (add `useCase` per family). Test: `catalogue/test/book-templates.test.mjs`.

**Interfaces:**
- Produces `howItsUsed(family) -> string`: one page per family, placed right after the family opener.
  - Contents: a clean inline-SVG line diagram plus three short numbered-by-position steps (no numbered labels; the steps are laid out left to right). Copy and diagram come from `family.useCase` = `{ title, steps:[3 strings], diagram:'<id>' }`.
- Produces `useLine(product) -> string`: a single "Use it for" line on every product and family page (e.g. "Lights, fans and scenes"), from `families.json` `useCase.useFor` or a per-product override.

**Diagrams (one per family, same line style as the Layer and Core drawings):**
- TAC / TOQ: an existing modular wall box; the Smartify plate replaces the old switch plate. Shows the box, the wiring, and the plate going on.
- Layer: a cutaway of an ordinary switchboard, with the Layer module sitting in the box behind the existing switch, wired between the switch and the light. Arrows mark "your switch stays" and "the app and schedules work too".
- Aware: a plan view of a room, showing the sensor on the ceiling or wall with its detection area, triggering a light.
- Core: the hub on a shelf near the router, with Zigbee reaching switches in other rooms (switches act as repeaters).
- Lume: power supply → Lume controller → LED strip, with the app above.
- Reach: the blaster on a shelf, with IR reaching the AC and TV.
- Interface: a wall panel controlling the rooms shown as small tiles.

**Sizing:** product renders are capped at about 38% of the page width on product pages (target 560 px on a 1600 px page) and about 22% on family pages, with more white space. The family opener hero stays large.

**Tests:**
- `howItsUsed` for every family returns a page containing an `<svg` and three steps.
- Every product page contains the use line.
- The product image `max-width` on product pages is at most 600px.

Commit: `feat(catalogue): how-it's-used pages and calmer product scale`.

## Phase 2: magazine redesign (owner feedback, 2026-11-28 evening)

The owner rejected the white spec-sheet draft ("looks like industrial equipment"). He approved the magazine direction and the Pro look in the sample spreads at `../prototypes/catalogue-magazine-spike/` (the reference is `build/index-pro.html` and `out-pro/`).

The rules:
- Lead with the promise: a complete smart home on open standards.
- Then go through each range in turn, with TAC first as the hero.
- Hidden hardware stays small.
- Typography is Inter only. Colours are Pro tokens only: white, #EEF2F5 bands, slate text, #087E8C as the only accent.
- No teal full stop and no #0FABBB. The logo mark is unchanged.
- Rooms are cool daylight plates. Products are real renders at real scale.

The data, gates, photos, compose, render and build-book code from Tasks 1–6 stays as it is. Only the templates, styles and room assets change.

### Task 8a: Room plates and composites for the whole book (Sonnet)
Generate the cool-daylight plates in the spike's style with Reepl (rooms and textures only), then composite the real renders at real scale. Output goes to `catalogue/book/assets/rooms/` with `manifest.json` (`generated:true`, prompt, productImage).

Plate list:
- The six spike plates (cover, living, bedroom, kitchen strip, oak, stone)
- foyer (Leaving home; grey TAC by the door)
- living-evening (Movie night; cool, not amber; TOQ or TAC)
- bedroom-night (Good night; TAC scene switch)
- toq-wall (a modern living room with a TOQ panel, front-on)
- dining (Interface 10 on the wall)
- switchboard (a plain generic unbranded modular switchboard on a white wall: "your existing switches")
- hallway (Aware: a corridor at night with soft light)
- cove-light (Lume: warm-white cove lighting in a calm room; no device shown)
- media-room (Reach: an AC and a TV wall, unbranded; small Reach on a shelf)
- router-shelf (Core: a small white hub on a shelf next to books)

### Task 8b: Magazine templates (Opus)
Rewrite `templates.mjs` and `styles.css` to the approved spike look, then rebuild A and B with `build-book.mjs`. Page flow, about 40 pages:
- The opening section:
  - cover
  - promise spread
  - one-system spread
  - four scenes (Good morning, Leaving home, Movie night, Good night)
- The ranges:
  - TAC: opener spread, family line-up at true relative size, the special switches (HL geyser, F fan, SH curtain, K knob, S socket, SS wireless) with one use line each, and finishes
  - TOQ: opener and range
  - Interface: photo and range
  - Keep your switches (Layer): the switchboard photo plus a small "behind the wall" grid
  - A home that notices (Aware)
  - Light and climate (Lume and Reach): an outcome photo plus a small hardware grid
  - The hub and open standards (Core): works-with logos
- The closing section:
  - What if… (internet down / hub down / device fails; pending facts show "Confirming")
  - Start with one room (the four steps from smartify.in)
  - Compact spec strips
  - Price list (A only)
  - Book a consultation

The existing tests still apply: no ₹ in B, price list only in A, pending rows show "Confirming", escaping, and the WhatsApp ref tags. Update any test that pins the old layout.
