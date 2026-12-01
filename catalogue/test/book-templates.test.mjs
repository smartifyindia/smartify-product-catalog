import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadBook, readJson } from '../book/data.mjs';
import { loadRooms } from '../book/compose.mjs';
import { bookHtml, priceList, back, specStrips, interfaceRange, coreRange } from '../book/templates.mjs';

const root = new URL('../../', import.meta.url);
const ROOMS = fileURLToPath(new URL('catalogue/book/assets/rooms', root));
const realBook = async () => loadBook({
  products: await readJson(new URL('products.json', root)),
  families: await readJson(new URL('catalogue/book/families.json', root)),
  finishes: await readJson(new URL('catalogue/book/finishes.json', root)),
  facts: await readJson(new URL('catalogue/book/facts.json', root)),
});
const finishes = () => readJson(new URL('catalogue/book/finishes.json', root));
const fullBook = async (variant, draft = true, extra = {}) => bookHtml(await realBook(), { variant, draft, rooms: await loadRooms(ROOMS), finishes: await finishes(), ...extra });
const sections = html => html.split('<section class="page').slice(1);
const text = html => html.replace(/<style>[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

const mk = (sku, name, extra = {}) => ({
  sku, slug: `p-${sku}`, name, family: 'interface', headline: '', sentence: '',
  specs: [{ label: 'Channels', value: '10', status: 'data' }], finishes: [], price: 1000, worksWith: [], useFor: 'Scenes', photo: null, ...extra,
});
const miniBook = products => ({
  products: new Map(products.map(p => [p.sku, p])),
  families: [{ id: 'interface', name: 'Interface', line: 'Screens', groups: [{ kind: 'family', skus: products.map(p => p.sku) }] }],
  facts: {},
});

test('variant B has no price anywhere', async () => {
  assert.equal((await fullBook('b')).includes('₹'), false);
});

test('variant A carries the TOQ 10T price in the price list, just before the back page', async () => {
  const html = await fullBook('a');
  assert.match(html, /TOQ 10T<\/span><span class="pr">₹23,469</);
  const s = sections(html);
  assert.match(s.at(-1), /^ back/);
  assert.match(s.at(-2), /^ prices/);
  assert.ok(s.length > sections(await fullBook('b')).length);
});

test('price list shows On request for a null price, never ₹0', () => {
  const products = new Map([['1', mk('1', 'TOQ 10T', { price: null })], ['2', mk('2', 'TOQ 4T', { price: 0 })]]);
  const families = [{ id: 'toq', name: 'TOQ', line: 'Glass touch panels', groups: [{ kind: 'family', skus: ['1', '2'] }] }];
  const html = priceList(families, products).join('');
  assert.equal((html.match(/On request/g) ?? []).length, 2);
  assert.equal(html.includes('₹0'), false);
});

test('a product name containing < is escaped on range pages, spec strips and the price list', () => {
  const p = mk('9', 'Interface <script>', { specs: [{ label: 'Channels', value: '<b>', status: 'data' }] });
  const html = [interfaceRange(miniBook([{ ...p, name: 'Interface 10' }, { ...p, sku: '8' }])), ...specStrips([p]),
    ...priceList(miniBook([p]).families, miniBook([p]).products)].join('');
  assert.equal(html.includes('<script>'), false);
  assert.ok(html.includes('Interface &lt;script&gt;'));
  assert.ok(html.includes('&lt;b&gt;'));
});

test('back page links to WhatsApp with the variant tag', () => {
  const a = back('a');
  assert.match(a, /href="https:\/\/wa\.me\/917949121212\?text=[^"]*Ref%3A%20CAT-A"/);
  assert.match(a, /Ref: CAT-A\./);
  assert.match(back('b'), /Ref%3A%20CAT-B"/);
});

test('draft shows Confirming for pending facts; a non-draft build hides them', async () => {
  const book = await realBook();
  assert.ok((await fullBook('b', true)).includes('Confirming'));
  assert.equal((await fullBook('b', false)).includes('Confirming'), false);
  const draft = text(pageOf(await fullBook('b', true), 'photo privacy'));
  assert.match(draft, /what happens when the hub is down and what happens in a power cut\./);
  const final = text(pageOf(await fullBook('b', false), 'photo privacy'));
  assert.equal(/Being confirmed|power cut/.test(final), false);
});

test('a product with no photo renders a placeholder frame, a photo renders as a file URL', () => {
  const none = interfaceRange(miniBook([mk('1', 'Interface 10')]));
  assert.match(none, /class="ph">Interface 10</);
  const withPhoto = interfaceRange(miniBook([mk('1', 'Interface 10', { photo: '/tmp/a b.png' })]));
  assert.match(withPhoto, /src="file:\/\/\/tmp\/a%20b\.png"/);
});

test('pages are numbered and assets use the asset base', async () => {
  const html = await fullBook('b', true, { assetBase: 'x/assets' });
  assert.match(html, /<span class="pn">4<\/span>/);
  assert.match(html, /src="x\/assets\/mark\.png"/);
  assert.match(html, /src="x\/assets\/logos\/zigbee\.svg"/);
  assert.match(html, /src="x\/assets\/rooms\/cover\.jpg"/);
  assert.match(html, /src="x\/assets\/rooms\/foyer-half\.jpg"/);
});

test('spec strips list every product', async () => {
  const book = await realBook();
  const html = specStrips([...book.products.values()], { draft: true }).join('');
  for (const p of book.products.values()) assert.ok(html.includes(`>${p.name.replace(/&/g, '&amp;').replace(/</g, '&lt;')}<`), p.name);
});

test('page flow: four scenes, then TAC before TOQ and the other ranges, then the closing pages', async () => {
  const s = sections(await fullBook('a'));
  const at = cls => s.findIndex(x => x.startsWith(` ${cls}`));
  const scenes = s.map(x => x.match(/<h2>([^<]+)<\/h2>/)?.[1]).filter(h => ['Good morning', 'Leaving home', 'Movie night', 'Good night'].includes(h));
  assert.deepEqual(scenes, ['Good morning', 'Leaving home', 'Movie night', 'Good night']);
  const order = ['cover', 'open', 'contents', 'split summary', 'scene-strip', 'split triggers', 'range-open', 'product fam-tac', 'range toq', 'product fam-toq', 'range-wide', 'product fam-interface', 'explain layer-how', 'explain layer-pick', 'explain dimming', 'explain strips', 'light', 'explain sensors', 'explain sensor-plan', 'explain stack', 'explain compare', 'range core', 'photo privacy', 'photo warranty', 'specs-page', 'prices', 'back'];
  const idx = order.map(at);
  for (const [i, n] of idx.entries()) assert.ok(n >= 0, `${order[i]} is in the book`);
  for (let i = 1; i < idx.length; i++) assert.ok(idx[i] > idx[i - 1], `${order[i]} comes after ${order[i - 1]}`);
  assert.ok(s.length >= 70 && s.length <= 90, `${s.length} pages`);
});

test('hidden hardware (Layer, Lume, Core) only appears small: never in a product card', async () => {
  const book = await realBook();
  const html = await fullBook('b');
  const cards = html.match(/<figure class="pc[\s\S]*?<\/figure>/g) ?? [];
  const hidden = book.families.filter(f => ['layer', 'lume', 'core'].includes(f.id)).flatMap(f => f.groups.flatMap(g => g.skus)).map(s => book.products.get(s).name);
  for (const name of hidden) assert.equal(cards.some(c => c.includes(`<b>${name}</b>`)), false, name);
  assert.ok(coreRange(book).includes('class="qc"'));
});

const BANNED = [/\bzero\b/i, /\bone\b/i, /\btwo\b/i, /\bthree\b/i, /\bsingle\b/i, /all-in-one/i, /seamless/i, /effortless/i, /magical/i,
  /smart haven/i, /superior/i, /\bbest\b/i, /designed around/i, /already knows/i, /straight answers/i, /start with one room/i, /!/, /\?/];
// Questions the owner approved by name (2026-11-29). Every other question still fails the rule.
const APPROVED = ['Prefer to run it yourself?'];
const unapproved = s => APPROVED.reduce((x, q) => x.split(q).join(''), s);
const strings = v => (typeof v === 'string' ? [v] : Array.isArray(v) ? v.flatMap(strings) : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : []);

test('every copy string follows the owner rule: no counting words, slogans, fluff, questions or exclamations', async () => {
  const copy = await import('../book/copy.mjs');
  const lines = strings(Object.fromEntries(Object.entries(copy).filter(([k]) => k !== 'FACT_WORDING')));
  lines.push(...strings(await import('../book/product-copy.mjs').then(m => ({ ...m }))));
  lines.push(...Object.values(copy.FACT_WORDING).map(([, now]) => now));
  assert.ok(lines.length > 80, `${lines.length} copy strings`);
  for (const line of lines.map(unapproved)) for (const re of BANNED) assert.equal(re.test(line), false, `${re} in copy: ${line}`);
});

test('the rendered book text (copy, template literals and product data) passes the same rule', async () => {
  for (const variant of ['a', 'b']) {
    for (const draft of [true, false]) {
      const body = unapproved(text(await fullBook(variant, draft)));
      for (const re of BANNED) assert.equal(re.test(body), false, `${re} in variant ${variant}${draft ? ' draft' : ''}: …${body.match(re) && body.slice(Math.max(0, body.search(re) - 60), body.search(re) + 60)}…`);
    }
  }
});

test('no lock claims: there is no lock product in the book', async () => {
  assert.equal(/\block/i.test(text(await fullBook('b'))), false);
});

test('proof figures come from facts.json', async () => {
  const html = await fullBook('b');
  for (const f of ['Since 2016', '500+ homes', '50+ cities', '4.9 on Google']) assert.ok(html.includes(f), f);
  const book = await realBook();
  const noFacts = bookHtml({ ...book, facts: {} }, { variant: 'b', draft: false, rooms: await loadRooms(ROOMS) });
  assert.equal(noFacts.includes('500+ homes'), false);
});

test('Pro look: Inter only, no serif, no teal full stop, no old brand teal', async () => {
  const css = readFileSync(new URL('../book/styles.css', import.meta.url), 'utf8');
  const html = await fullBook('b');
  assert.equal(/Newsreader|serif;|Georgia/i.test(css.replace(/sans-serif/g, '')), false);
  assert.equal(/#0FABBB/i.test(css + html), false);
  assert.equal(html.includes('class="stop"'), false);
  assert.match(html, /family=Inter:wght@400;500;600&amp;display=swap|family=Inter:wght@400;500;600&display=swap/);
  assert.equal(html.includes('Newsreader'), false);
});

test('Apple Home is described through Core Matter', async () => {
  assert.match(text(await fullBook('b')), /Apple Home via Core Matter/);
});

// --- Task 8c: retrofit, dimming and strips, sensors ---------------------------

const page = (html, cls) => sections(html).find(x => x.startsWith(` explain ${cls}`)) ?? '';

test('the retrofit, dimming and sensor explainers render; dimming and the sensor plan with a line drawing', async () => {
  const html = await fullBook('b');
  for (const cls of ['layer-how', 'layer-pick', 'dimming', 'strips', 'sensors', 'sensor-plan']) assert.ok(page(html, cls), `${cls} page`);
  for (const cls of ['dimming', 'sensor-plan']) assert.match(page(html, cls), /<svg class="dg/, `${cls} drawing`);
});

test('the explainers name the dimmers, the Lume controllers and the sensor kinds', async () => {
  const body = text(await fullBook('b'));
  for (const s of ['Layer Dimmer', 'dimmable', 'Dimmer Analog', 'Lume CV Dim', 'Lume CV RGB+', 'Lume CC-CCT', 'PIR', 'mmWave', 'contact sensor', 'Core DALI', 'Keep your switches', 'Dimming and strip lights', 'Sensors'])
    assert.ok(body.includes(s), s);
  assert.match(body, /Sensors do not switch anything themselves/);
});

test('the module table has a row per job, with each module, from the book data', async () => {
  const pick = text(page(await fullBook('b'), 'layer-pick'));
  for (const s of ['Layer Relay 1', 'Layer Relay 2', 'Layer Relay 1 HL', 'Layer Dimmer 1', 'Layer Dimmer 2', 'Layer Dimmer Analog', 'Layer Shutter', '40 A', '52 × 47 × 18 mm', '40 × 40 × 18 mm'])
    assert.ok(pick.includes(s), s);
});

test('unconfirmed figures print Confirming in drafts and are left out of final builds', async () => {
  const draft = await fullBook('b', true);
  const final = await fullBook('b', false);
  const pick = text(page(draft, 'layer-pick'));
  assert.match(pick, /Box depth needed Confirming/);
  assert.match(pick, /Neutral wire Confirming/);
  assert.match(text(page(draft, 'strips')), /Output per channel Confirming/);
  assert.match(text(page(draft, 'strips')), /Max strip length Confirming/);
  for (const cls of ['layer-pick', 'strips', 'sensors']) {
    const body = text(page(final, cls));
    assert.equal(body.includes('Confirming'), false, cls);
  }
  assert.equal(text(page(final, 'layer-pick')).includes('Neutral wire'), false);
  for (const s of ['Box depth needed', 'Output per channel', 'Max strip length']) assert.equal(text(final).includes(s), false, s);
  const book = await realBook();
  for (const f of ['layer_box_depth']) assert.ok(book.pending.some(p => p.field === f), `${f} blocks a final build`);
  const lume = book.families.find(f => f.id === 'lume').groups.flatMap(g => g.skus);
  for (const sku of lume) for (const f of ['load', 'max_strip_length']) assert.ok(book.pending.some(p => p.sku === sku && p.field === f), `${sku}:${f} blocks a final build`);
});

test('sensor figures come from the products.json spec summary', async () => {
  const body = text(page(await fullBook('b'), 'sensors'));
  assert.match(body, /Range 8 m, 120°/);
  assert.match(body, /0\.3–9 m/);
  assert.match(body, /CR2450/);
});

test('the floor plan numbers follow the key', async () => {
  const plan = page(await fullBook('b'), 'sensor-plan');
  const keyed = [...plan.matchAll(/<li><span class="num">(\d)<\/span>/g)].map(m => +m[1]);
  const badges = [...plan.matchAll(/class="numt"[^>]*>(\d)</g)].map(m => +m[1]);
  assert.deepEqual(keyed, [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(badges, keyed);
});

test('line drawings use only the Pro palette, and label text at 12-13 px', async () => {
  const html = await fullBook('b');
  const svgs = html.match(/<svg class="dg[\s\S]*?<\/svg>/g) ?? [];
  assert.ok(svgs.length >= 6, `${svgs.length} drawings`);
  for (const svg of svgs) assert.equal(/#[0-9a-f]{3,6}\b/i.test(svg), false, 'colours come from the stylesheet');
  const css = readFileSync(new URL('../book/styles.css', import.meta.url), 'utf8');
  const dg = css.split('\n').filter(l => l.startsWith('.dg'));
  for (const l of dg) for (const [, px] of l.matchAll(/font-size: ([\d.]+)px/g)) assert.ok(+px >= 12 && +px <= 13, l);
  for (const l of dg) for (const [hex] of l.matchAll(/#[0-9A-Fa-f]{3,6}\b/g)) assert.ok(['#fff'].includes(hex), `${hex} in ${l}`);
});

// --- Task 8d: a page for every product -------------------------------------------------------------

const productSections = html => sections(html).filter(x => x.startsWith(' product '));
const rawProducts = () => readJson(new URL('products.json', root));
const rawFacts = () => readJson(new URL('catalogue/book/facts.json', root));

test('every enabled product has exactly one product page, and no product page holds more than one product', async () => {
  const html = await fullBook('b');
  const book = await realBook();
  const pages = productSections(html);
  const skus = pages.map(x => [...x.matchAll(/data-product="([^"]+)"/g)].map(m => m[1]));
  for (const list of skus) assert.equal(list.length, 1, 'one product per page');
  const flat = skus.flat();
  assert.deepEqual([...flat].sort(), [...book.products.keys()].sort());
  for (const page of pages) {
    const sku = page.match(/data-product="([^"]+)"/)[1];
    const names = [...page.matchAll(/<h2 class="pp-name">([^<]+)<\/h2>/g)].map(m => m[1]);
    assert.deepEqual(names, [book.products.get(sku).name.replace(/&/g, '&amp;')]);
    // The render on the band, or the render (or Layer's exploded view) on the light band under a scene: exactly one.
    assert.equal((page.match(/class="shot pp-shot"|class="shot pb-shot"|class="pb-exploded"/g) ?? []).length, 1, 'a single render per page');
  }
});

// Independent of DIAGRAM_BY_TYPE: what each kind of device should be drawn as, read from its device_type words.
const expectedDrawing = type => [
  [/with Scene Control/, 'mixed'], [/Scene Control$|Scene Control Switch|\(Battery\)/, 'scene'], [/Rotary/, 'dial'], [/Fan Regulator/, 'fan'],
  [/Touch Control Panel/, 'touch'], [/Shutter|Curtain/, 'curtain'], [/Socket$/, 'socket'], [/Phase-Cut/, 'dimmer'], [/0-10V/, 'analog'],
  [/Relay|Smart Switch/, 'relay'], [/LUX|Motion \+/, 'pir'], [/mmWave/, 'presence'], [/Contact/, 'contact'], [/Vibration/, 'vibration'],
  [/LED/, 'strip'], [/VRV/, 'vrv'], [/DALI/, 'dali'], [/Local Smart Automation/, 'convergia'], [/Gateway|Coordinator/, 'hub'], [/IR/, 'ir'],
].find(([re]) => re.test(type))?.[1];

test('each product page draws the diagram for its device_type', async () => {
  const products = await rawProducts();
  const pages = productSections(await fullBook('b'));
  for (const page of pages) {
    const sku = page.match(/data-product="([^"]+)"/)[1];
    const p = products.find(x => x.sku === sku);
    const want = /Smart Home Touch Control Panel/.test(p.device_type) ? 'screen' : expectedDrawing(p.device_type);
    assert.equal(page.match(/data-diagram="([^"]+)"/)[1], want, `${p.name} (${p.device_type})`);
    assert.match(page, /<svg class="dg/, `${p.name} has a drawing`);
  }
});

const FIGURE = /(\d+(?:[.,]\d+)?)\s*(mm|mA|m|A|W|V|MHz|GHz|kHz|°C|°|%|M|Lux|lux)(?![A-Za-z])/g;
const norm = s => String(s).replace(/&amp;/g, '&').replace(/[–—]/g, '-').replace(/\s+/g, '').replace(/,(?=\d{3})/g, '').toLowerCase();

test('every figure printed on a product page is in products.json or facts.json for that product', async () => {
  const [products, facts] = await Promise.all([rawProducts(), rawFacts()]);
  for (const draft of [true, false]) {
    for (const page of productSections(await fullBook('b', draft))) {
      const sku = page.match(/data-product="([^"]+)"/)[1];
      const p = products.find(x => x.sku === sku);
      const source = norm(JSON.stringify(p) + JSON.stringify(facts.filter(f => f.sku === sku || f.sku === '*').map(f => f.value)));
      // Product names (TAC 1, Interface 10) are not figures; each element is read on its own.
      // Layer's live app controls (Brightness 40%) are examples drawn over the photo, not specs.
      const body = page.replace(/<div class="folio">[\s\S]*?<\/div>/, '').replace(/<div class="pp-live">[\s\S]*?<!--\/live-->/, '').replace(/<h2 class="pp-name">[^<]*<\/h2>/, '').replace(/<[^>]+>/g, ' | ');
      for (const [fig] of body.matchAll(FIGURE)) assert.ok(source.includes(norm(fig)), `${p.name}: "${fig}" is not in the data`);
    }
  }
});

test('unconfirmed product facts print Confirming in drafts and are left out of final product pages', async () => {
  const draft = productSections(await fullBook('b', true));
  const final = productSections(await fullBook('b', false));
  const book = await realBook();
  const tac2 = book.products.get([...book.products.values()].find(x => x.name === 'TAC 2').sku);
  const page = list => list.find(x => x.includes(`data-product="${tac2.sku}"`));
  assert.match(text(page(draft)), /Load Confirming/);
  const toq = [...book.products.values()].find(x => x.name === 'TOQ 4T');
  assert.match(text(draft.find(x => x.includes(`data-product="${toq.sku}"`))), /Neutral wire: Confirming/);
  assert.equal(text(page(final)).includes('Confirming'), false);
  for (const x of final) assert.equal(text(x).includes('Confirming'), false);
});

test('range openers carry an index with the right page numbers', async () => {
  const html = await fullBook('b');
  const s = sections(html);
  const pageOf = new Map(s.flatMap((x, i) => [...x.matchAll(/data-product="([^"]+)"/g)].map(m => [m[1], i + 1])));
  const book = await realBook();
  const opener = s.find(x => x.startsWith(' range-open'));
  for (const x of [...book.products.values()].filter(p => p.family === 'tac')) {
    assert.ok(opener.includes(`<b>${x.name}</b>`), `${x.name} in the TAC index`);
    assert.ok(opener.includes(`p. ${pageOf.get(x.sku)}`), `${x.name} page number`);
  }
  assert.equal(html.includes('data-ref='), false, 'every page reference was filled in');
});

test('TAC pages show finish tiles where a render exists, and the combinations line reads Confirming', async () => {
  const book = await realBook();
  const tac1 = [...book.products.values()].find(x => x.name === 'TAC 1');
  tac1.finishRenders = [{ name: 'White', photo: '/tmp/w.png' }, { name: 'Grey', photo: '/tmp/g.png' }, { name: 'Gold', photo: '/tmp/o.png' }];
  const html = bookHtml(book, { variant: 'b', draft: true, rooms: await loadRooms(ROOMS), finishes: await finishes() });
  const page = productSections(html).find(x => x.includes(`data-product="${tac1.sku}"`));
  assert.equal((page.match(/<figure class="ft">/g) ?? []).length, 3);
  assert.match(text(page), /Combinations: Confirming/);
});

test('variants A and B differ only by the price list', async () => {
  // The contents page differs only by the price-list entry (and the page number of the back page after it).
  const strip = html => sections(html).filter(x => !x.startsWith(' prices')).map(x => x.replace(/CAT-[AB]/g, 'CAT-X')
    .replace(/<li class="ix" data-ch="prices">[\s\S]*?<\/li>/, '').replace(/(data-ch="back">[\s\S]*?<span class="cref">)\d+/, '$1N'));
  const [a, b] = [await fullBook('a'), await fullBook('b')];
  assert.deepEqual(strip(a), strip(b));
});

// --- Task 8d review fixes ----------------------------------------------------------------------------

test('the spec table Size column is filled wherever products.json gives a size', async () => {
  const products = await rawProducts();
  const book = await realBook();
  const html = specStrips([...book.products.values()], { draft: true, families: book.families }).join('');
  const rows = [...html.matchAll(/<td class="nm">([^<]+)<\/td>((?:<td[^>]*>[^<]*<\/td>){5})/g)];
  for (const p of products.filter(x => ['layer', 'lume', 'aware', 'core', 'reach', 'interface'].includes(book.products.get(x.sku)?.family))) {
    if (!/Dimensions\b|Size \(without base\)/.test(p.specs?.summary ?? '')) continue;
    const r = rows.find(m => m[1] === p.name.replace(/&/g, '&amp;'));
    const size = [...r[2].matchAll(/<td[^>]*>([^<]*)<\/td>/g)][2][1];
    assert.match(size, /\d+(\.\d+)? × \d/, `${p.name} size column`);
  }
});

test('wireless battery switches ask for no wall box or neutral wire', async () => {
  const pages = productSections(await fullBook('b'));
  const book = await realBook();
  for (const name of ['TAC SS', 'Interface Scene']) {
    const sku = [...book.products.values()].find(x => x.name === name).sku;
    const body = text(pages.find(x => x.includes(`data-product="${sku}"`)));
    assert.equal(/wall box|Neutral wire/i.test(body), false, name);
  }
});

test('Apple Home is claimed only for Zigbee devices (via Core Matter) and on Core Matter itself', async () => {
  const pages = productSections(await fullBook('b'));
  const book = await realBook();
  for (const page of pages) {
    const x = book.products.get(page.match(/data-product="([^"]+)"/)[1]);
    const apple = page.includes('logos/apple.svg');
    if (x.family === 'core') assert.equal(apple, x.name === 'Core Matter', x.name);
    else if (x.family === 'reach' || x.family === 'lume') assert.equal(apple, false, x.name);
    if (x.family === 'core' && x.name !== 'Core Matter') assert.equal(/Alexa|Google Home/.test(text(page.split('pp-ww')[1] ?? '')), false, x.name);
  }
});

test('a 0–10 V controller shows its signal as Output, not Load', async () => {
  const book = await realBook();
  const x = [...book.products.values()].find(p => p.name === 'Layer Dimmer Analog');
  assert.equal(x.specs.some(r => r.label === 'Load'), false);
  assert.ok(x.specs.some(r => r.label === 'Output' && /control signal/.test(r.value)));
});

// --- Task 8e: open stack, Zigbee and Matter vs Wi-Fi cloud panels, privacy, warranty; owner restructure --------

const pageOf = (html, cls) => sections(html).find(x => x.startsWith(` ${cls}"`) || x.startsWith(` ${cls} `)) ?? '';

test('opening: open-standards cover, a quiet page 2 on a room photo with no brand or products, a photo, contents, then the summary', async () => {
  const html = await fullBook('b');
  const s = sections(html);
  assert.match(text(s[0]), /Turn your whole home smart, on open standards/);
  assert.match(s[1], /^ open[\s\S]*<img class="bleed"[^>]*cove-light\.jpg/);
  const p2 = text(s[1]);
  assert.match(p2, /Light, air and quiet, set the way you live\./);
  assert.match(p2, /Lights, curtains, fans and AC answer to the wall, your phone and your voice\. Built on open standards, so your home is not tied to a brand\./);
  assert.equal(/Smartify/.test(p2), false, 'no brand name on page 2');
  const book = await realBook();
  for (const x of book.products.values()) assert.equal(new RegExp(`\\b${x.name.replace(/[+()]/g, '\\$&')}\\b`).test(p2), false, x.name);
  assert.equal(/class="shot/.test(s[1]), false, 'no product renders on page 2');
  assert.match(s[2], /^ photo[\s\S]*living\.jpg/);
  assert.match(s[3], /^ contents/);
  assert.equal((s[3].match(/class="(?:shot|mat mat-stone) ix-shot"/g) ?? []).length, 8, 'the ranges appear as thumbnails on the contents page');
  assert.match(s[4], /^ split summary[\s\S]*<img class="half"/);
  const sum = text(s[4]);
  for (const t of ['Works with Alexa, Google Home and Apple Home', 'not tied to any brand', 'A local-only setup is available', 'Warranty: 5 years on every Smartify product',
    'Since 2016', '500+ homes', '50+ cities', '4.9 on Google']) assert.ok(sum.includes(t), t);
  assert.equal(/<svg class="dg|<table/.test(s[4]), false, 'the summary has no diagram or table');
});

const contentsOf = html => Object.fromEntries([...sections(html).find(x => x.startsWith(' contents')).matchAll(/data-ch="([a-z]+)">[\s\S]*?<span class="cref">(\d+)<\/span>/g)].map(m => [m[1], Number(m[2])]));
const CHAPTER_PAGE = { scenes: /^ photo"/, tac: /^ photo"/, toq: /^ photo"/, interface: /^ photo"/, layer: /^ photo"/, lume: /^ photo"/, reach: /^ light/, aware: /^ photo"/, how: /^ photo"/, core: /^ photo"/, privacy: /^ photo privacy/, specs: /^ specs-page/, prices: /^ prices/, back: /^ back/ };
const NEXT_PAGE = { scenes: / scene-strip/, tac: / range-open/, toq: / range toq/, interface: / range-wide/, layer: / explain layer-how/, lume: / explain dimming/, aware: / explain sensors/, how: / explain stack/, core: / range core/ };

test('contents: every chapter points at the page it starts on; the price list only in A; B numbers match B', async () => {
  for (const variant of ['a', 'b']) {
    const html = await fullBook(variant);
    const s = sections(html);
    const ix = contentsOf(html);
    assert.equal('prices' in ix, variant === 'a', `prices entry in ${variant}`);
    assert.equal(Object.keys(ix).length, variant === 'a' ? 14 : 13);
    for (const [id, n] of Object.entries(ix)) {
      assert.match(s[n - 1], CHAPTER_PAGE[id], `${variant} ${id} -> p${n}`);
      if (NEXT_PAGE[id]) assert.match(s[n], NEXT_PAGE[id], `${variant} ${id}: the chapter opener follows its photo`);
    }
    assert.equal(ix.back, s.length);
    const nums = Object.values(ix);
    assert.deepEqual(nums, [...nums].sort((x, y) => x - y), 'contents run in page order');
  }
});

test('contents numbers match the built PDFs (run after npm run book:build)', async t => {
  const { existsSync } = await import('node:fs');
  const files = { a: 'Smartify-Catalogue-2026-27-A.pdf', b: 'Smartify-Catalogue-2026-27-B.pdf' };
  const dir = fileURLToPath(new URL('catalogue/.verify/book/', root));
  if (!Object.values(files).every(f => existsSync(dir + f))) return t.skip('no built PDFs');
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  for (const [variant, file] of Object.entries(files)) {
    const html = await fullBook(variant);
    const s = sections(html);
    const doc = await getDocument({ data: new Uint8Array(readFileSync(dir + file)), useSystemFonts: true }).promise;
    assert.equal(doc.numPages, s.length, `${variant}: the PDF has a page per section`);
    const pageText = async n => (await (await doc.getPage(n)).getTextContent()).items.map(x => x.str).join(' ').replace(/\s+/g, ' ');
    for (const [id, n] of Object.entries(contentsOf(html))) {
      const want = text((s[n - 1].match(/<h[12][^>]*>[\s\S]*?<\/h[12]>|<div class="photo-tag">[^<]+|<h3>[^<]+/) ?? [''])[0]).trim();
      assert.ok(want.length > 3, `${variant} ${id}: a heading to look for`);
      const got = await pageText(n);
      assert.ok(got.replace(/\s/g, '').includes(want.replace(/\s/g, '')), `${variant} ${id}: PDF p${n} shows "${want}"`);
    }
  }
});

test('no UPI analogy and no process page anywhere in the book', async () => {
  for (const variant of ['a', 'b']) {
    const html = await fullBook(variant);
    assert.equal(/UPI/.test(text(html)), false);
    assert.equal(/How we work|From your message on WhatsApp|Installed by people we vouch for/.test(text(html)), false);
    assert.equal(sections(html).some(x => x.startsWith(' steps') || x.startsWith(' system')), false);
  }
});

test('how it works sits beside Core: each detail page follows a photo page; no framed diagram cards', async () => {
  for (const variant of ['a', 'b']) {
    const html = await fullBook(variant);
    const s = sections(html);
    const stack = s.findIndex(x => x.startsWith(' explain stack'));
    const cmp = s.findIndex(x => x.startsWith(' explain compare'));
    const core = s.findIndex(x => x.startsWith(' range core'));
    assert.ok(stack > s.findIndex(x => x.startsWith(' explain sensor-plan')) && cmp > stack && core > cmp);
    for (const i of [stack, cmp]) assert.match(s[i - 1], /^ photo/);
    assert.match(s[stack], /<svg class="dg/);
    for (const t of ['TAC', 'TOQ', 'Layer', 'Aware', 'Zigbee', 'Core', 'Alexa', 'Google Home', 'Apple Home', 'Matter apps', 'Reach', 'Wi-Fi']) assert.ok(text(s[stack]).includes(t), `stack: ${t}`);
    assert.match(text(s[stack]), /Interface Scene uses Zigbee\. The touchscreens use Wi-Fi and Zigbee\./);
    assert.equal((s[cmp].split('<tbody>')[1].match(/<tr><th>/g) ?? []).length, 3);
    for (const t of ['Why we build on Zigbee and Matter', 'stay off your Wi-Fi', 'strains the router', 'stop being smart', 'Zigbee and Matter are open standards', 'Apple Home works through Core Matter', "Tied to the maker's devices and app."])
      assert.ok(text(s[cmp]).includes(t), `compare: ${t}`);
    assert.equal(/class="drawing card"|class="(?:sense|kind|ask) card"/.test(html), false);
  }
});

test('privacy and warranty are photo-led, with no boxes of Confirming; there is no What if page', async () => {
  const html = await fullBook('b');
  const priv = pageOf(html, 'photo privacy');
  assert.match(priv, /<img class="bleed"[^>]*bedroom-toq\.jpg/, 'privacy shows the black TOQ by the bed');
  assert.match(text(priv), /Most Wi-Fi smart panels need the maker's cloud to work\. A Smartify home doesn't have to\./);
  assert.match(text(priv), /A local-only setup is available: automations run on the hub in your home, with no cloud account\./);
  // Self-hosting and your own apps, from facts.json (self_hosting, own_apps_ai), with the three marks.
  assert.match(text(priv), /Prefer to run it yourself\? Your home can also run on Home Assistant, on your own hardware\. You can build your own apps that run in your home and, if you choose, connect them to Claude or ChatGPT\./);
  for (const id of ['homeassistant', 'claude', 'openai']) assert.ok(priv.includes(`<img src="assets/logos/${id}.svg" alt="">`), `${id} mark`);
  assert.equal(/Claude[^.]*(runs?|running) (locally|in your home)|AI (runs|that runs) (locally|in your home)/i.test(text(priv)), false, 'never says the AI runs locally');
  assert.equal(/do not connect to the internet/i.test(text(priv)), false);
  assert.match(text(priv), /Being confirmed: which hubs support local-only, what works without the internet, control from outside the home, what happens when the hub is down and what happens in a power cut\./);
  assert.equal((text(priv).match(/Confirming/g) ?? []).length, 0);
  assert.equal(pageOf(html, 'split whatif'), '');
  assert.equal(/What if|When something goes wrong/.test(text(html)), false);
  assert.equal(/what if/i.test(text(sections(html).find(x => x.startsWith(' contents')))), false, 'the contents has no what if');
  const w = pageOf(html, 'photo warranty');
  assert.match(w, /<img class="bleed"[^>]*oak\.jpg/);
  assert.match(text(w), /5-year warranty on every Smartify product You can extend it with an add-on\. Your quote, warranty and support stay with Smartify\. A vetted local partner installs your system\./);
  assert.equal(/Confirming|Service turnaround|Spare parts/.test(text(w)), false);
  assert.equal((text(w).match(/5 years|5-year/g) ?? []).length, 1, 'the warranty is said once');
});

test('warranty wording comes from facts.json: proof line, summary, warranty page and product pages', async () => {
  const book = await realBook();
  assert.equal(book.facts.warranty.value, '5 years on every Smartify product');
  const facts = { ...book.facts, warranty: { value: '7 years on every Smartify product', status: 'confirmed' } };
  const html = bookHtml({ ...book, facts }, { variant: 'b', draft: true, rooms: await loadRooms(ROOMS), finishes: await finishes() });

  assert.match(text(pageOf(html, 'split summary')), /Warranty: 7 years on every Smartify product\. You can extend it with an add-on\./);
  assert.match(text(pageOf(html, 'photo warranty')), /7-year warranty on every Smartify product/);
  assert.match(text(sections(html).find(x => x.startsWith(' product'))), /Warranty 7 years/);
  assert.equal(/5 years|5-year/.test(text(html)), false);
  const none = bookHtml({ ...book, facts: { ...book.facts, warranty: undefined } }, { variant: 'b', draft: true, rooms: await loadRooms(ROOMS) });
  assert.equal(pageOf(none, 'photo warranty'), '');
  assert.equal(/Warranty/.test(text(sections(none).find(x => x.startsWith(' product')))), false);
});

test('no competitor brand names anywhere in the rendered A and B books', async () => {
  const brands = ['Aqara', 'Tuya', 'Sonoff', 'Wipro', 'Havells', 'Legrand', 'Schneider', 'Philips Hue', 'Keus'];
  for (const variant of ['a', 'b']) for (const draft of [true, false]) {
    // The owner asked for the gang box TAC 6+ needs side by side to be named (2026-12-01); no other mention is allowed.
    const body = text(await fullBook(variant, draft)).replaceAll('Schneider gang box (MM1102/1103/1104)', '').toLowerCase();
    for (const b of brands) assert.equal(body.includes(b.toLowerCase()), false, `${b} in ${variant}`);
  }
});

test('pending local-only and Lume mechanics block --final and leave final pages; unprinted facts are not kept pending', async () => {
  const book = await realBook();
  for (const f of ['local_only_hubs', 'local_only_remote', 'lume_protocol', 'offline', 'hub_offline', 'power_cut'])
    assert.ok(book.pending.some(p => p.sku === '*' && p.field === f), `${f} blocks a final build`);
  for (const f of ['service_turnaround', 'spares']) assert.equal(book.facts[f], undefined, `${f} is not printed, so it is not a fact`);
  for (const f of ['warranty', 'warranty_extendable', 'local_only']) assert.equal(book.facts[f].status, 'confirmed', f);
  const draft = await fullBook('b', true);
  assert.match(text(pageOf(draft, 'explain compare')), /Without the internet: Confirming/);
  assert.match(text(pageOf(draft, 'explain stack')), /Lume Network: Confirming/);
  const final = await fullBook('b', false);
  for (const cls of ['explain stack', 'explain compare', 'photo privacy', 'photo warranty', 'split summary']) {
    const body = text(pageOf(final, cls));
    assert.ok(body.length > 100, `${cls} prints in a final build`);
    assert.equal(/Confirming|Being confirmed/.test(body), false, cls);
  }
  assert.equal(text(pageOf(final, 'explain stack')).includes('Lume'), false);
});

test('"How it works": where a node is the product itself, the node carries its own small render', async () => {
  const { productPage } = await import('../book/product-pages.mjs');
  const book = await realBook();
  const fams = new Set(['layer', 'lume', 'core', 'reach']);
  let n = 0;
  for (const p of book.products.values()) {
    if (!fams.has(p.family)) continue;
    const page = productPage({ ...p, thumb: `/thumbs/${p.sku}.png` }, { draft: true });
    const dg = page.match(/<figure class="pp-dg">([\s\S]*?)<\/figure>/)[1];
    assert.ok(dg.includes(`<image class="pthumb" href="file:///thumbs/${p.sku}.png"`), `${p.name}: its render is in the drawing`);
    n++;
  }
  assert.ok(n >= 18, `checked ${n} product pages`);
  // Without a photo the drawing falls back to the label alone.
  const any = [...book.products.values()].find(p => p.family === 'core');
  assert.equal(productPage({ ...any, thumb: undefined, photo: undefined }, { draft: true }).includes('pthumb'), false);
});

test('the self-hosting lines come from confirmed facts and drop out if the facts are not confirmed', async () => {
  const book = await realBook();
  const facts = await readJson(new URL('catalogue/book/facts.json', root));
  for (const f of ['self_hosting', 'own_apps_ai']) assert.equal(facts.find(x => x.field === f)?.status, 'confirmed', f);
  const { privacy } = await import('../book/templates.mjs');
  const off = { ...book, facts: { ...book.facts, self_hosting: { ...book.facts.self_hosting, status: 'pending' }, own_apps_ai: { ...book.facts.own_apps_ai, status: 'pending' } } };
  const page = privacy(off, { draft: true, rooms: {} });
  assert.equal(/Home Assistant|Claude|ChatGPT/.test(page), false);
});

test('every contents row has a product thumbnail or a line icon', async () => {
  const book = await realBook();
  for (const variant of ['a', 'b']) {
    const html = bookHtml(book, { variant, draft: true });
    const rows = [...html.matchAll(/<li class="ix" data-ch="([^"]+)"><span class="ix-art">([\s\S]*?)<\/span><span class="ix-t">/g)];
    assert.ok(rows.length >= 13, `${variant}: expected the contents rows`);
    for (const [, id, art] of rows) assert.match(art, /<svg|class="mat|class="shot|<img/, `${variant}: contents row ${id} has no art`);
  }
});

test('only the owner-approved question appears in the book', async () => {
  const body = text(await fullBook('a'));
  assert.ok(body.includes('Prefer to run it yourself?'));
  assert.equal((body.match(/\?/g) ?? []).length, 1);
});
