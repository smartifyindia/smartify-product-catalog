import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadBook, readJson, inBook } from '../book/data.mjs';
import { loadRooms } from '../book/compose.mjs';
import { dealerHtml, dealerPending } from '../book/dealer.mjs';
import { scanForbidden } from '../book/gates.mjs';

const root = new URL('../../', import.meta.url);
const ROOMS = fileURLToPath(new URL('catalogue/book/assets/rooms', root));
const json = rel => readJson(new URL(rel, root));
const load = async (facts) => {
  const products = await json('products.json');
  facts ??= await json('catalogue/book/facts.json');
  const book = loadBook({ products, families: await json('catalogue/book/families.json'), finishes: await json('catalogue/book/finishes.json'), facts });
  return { book, products, facts };
};
const dealer = async ({ draft = true, facts } = {}) => {
  const { book, products, facts: f } = await load(facts);
  return dealerHtml(book, { products, facts: f, draft, rooms: await loadRooms(ROOMS), finishes: await json('catalogue/book/finishes.json'), editionDate: '1 January 2027' });
};
const sections = html => html.split('<section class="page').slice(1);
const text = html => html.replace(/<style>[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/\s+/g, ' ');
const page = (html, cls) => sections(html).find(x => x.startsWith(` ${cls}"`) || x.startsWith(` ${cls} `)) ?? '';
const pagesOf = (html, cls) => sections(html).filter(x => x.includes(` ${cls}`) && x.slice(0, 80).includes(cls));

test('every enabled product has exactly one dealer product page, and each product page holds one product', async () => {
  const html = await dealer();
  const prods = sections(html).filter(x => x.startsWith(' d-prod '));
  const skus = prods.map(x => [...x.matchAll(/data-product="([^"]+)"/g)].map(m => m[1]));
  for (const s of skus) assert.equal(s.length, 1);
  const enabled = (await json('products.json')).filter(inBook).map(p => p.sku).sort();
  assert.deepEqual(skus.flat().sort(), enabled);
});

test('the dealer book has the system, protocols, integrations, choosing, electrician, back-box, setup, appendix, partner, support and back pages', async () => {
  const html = await dealer();
  for (const cls of ['d-system', 'd-table d-cores', 'd-table d-protocols', 'd-table d-integrations', 'd-table d-choosing', 'd-electrician', 'd-table d-boxes', 'd-setup',
    'd-table d-appendix', 'd-partner d-order', 'd-partner d-services', 'd-support', 'd-back']) assert.ok(page(html, cls), cls);
  const pages = sections(html);
  assert.ok(pages[0].startsWith(' d-cover'));
  assert.ok(pages.at(-1).startsWith(' d-back'));
  assert.match(text(pages[0]), /For installers and dealers/);
  assert.match(text(pages[0]), /Edition of 1 January 2027/);
});

test('no price of any kind, no price list, no MRP or SRP', async () => {
  for (const draft of [true, false]) {
    const body = text(await dealer({ draft }));
    assert.equal(body.includes('₹'), false);
    // Thousands groupings are money, except the coverage rule ("1,000 sq ft").
    assert.deepEqual(body.match(/\d,\d{3}(?!\s*sq ft)/g) ?? [], []);
    assert.equal(/price list/i.test(body), false);
    assert.equal(/\b(MRP|SRP)\b/.test(body), false);
  }
});

test('no numeric inventory codes and no supplier name, URL or host in the dealer book', async () => {
  const html = await dealer();
  const body = text(html);
  const products = await json('products.json');
  for (const p of products) assert.equal(body.includes(p.sku), false, p.sku);
  const ims = Object.values(await json('catalogue/book/ims-codes.json'));
  // A measurement such as the "103 × 56 mm" cut-out is not stock code 103.
  for (const code of ims) assert.equal(new RegExp(`(?<![\\d.,×x-])${code}(?![\\d.]| × \\d+ mm)`).test(body), false, `inventory code ${code}`);
  assert.equal(/smartify-business|inventory|ims\./i.test(body), false);
  const { writeFile, mkdtemp } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const dir = await mkdtemp(`${tmpdir()}/dealer-`);
  await writeFile(`${dir}/dealer.html`, html.replace(/<style>[\s\S]*?<\/style>/g, ''));
  assert.deepEqual(await scanForbidden([dir]), []);
});

test('business.smartify.in is printed exactly once, on the partner ordering page; links may carry it', async () => {
  for (const draft of [true, false]) {
    const html = await dealer({ draft });
    assert.equal((text(html).match(/business\.smartify\.in/g) ?? []).length, 1, 'visible mentions in the book');
    assert.match(text(page(html, 'd-partner d-order')), /business\.smartify\.in/);
  }
  const back = page(await dealer(), 'd-back');
  assert.match(back, /href="https:\/\/business\.smartify\.in\/sign-up\/"/);
  assert.match(back, /Ref%3A%20CAT-D/);
  assert.match(text(back), /Ref: CAT-D/);
});

test('the partner facts come from facts.json', async () => {
  const facts = await json('catalogue/book/facts.json');
  const html = await dealer({ facts });
  for (const f of ['partner_signup', 'demo_kits', 'experience_centre', 'partner_services']) {
    const row = facts.find(x => x.field === f && x.sku === '*');
    assert.equal(row?.status, 'confirmed', f);
    // partner_services prints as a list, a row per service (checked below).
    if (f !== 'partner_services') assert.ok(text(html).includes(row.value), f);
  }
  assert.match(facts.find(x => x.field === 'demo_kits').value, /TAC and TOQ/);
  const changed = facts.map(x => (x.field === 'demo_kits' ? { ...x, value: 'Kit sentence from the facts file' } : x));
  assert.ok(text(await dealer({ facts: changed })).includes('Kit sentence from the facts file'));
  const without = facts.filter(x => !['partner_signup', 'demo_kits', 'experience_centre', 'partner_services'].includes(x.field));
  const services = page(await dealer({ facts: without }), 'd-partner d-services');
  assert.equal(/<h3>(Demo kits|Experience centre|Services for partners)/.test(services), false);
  assert.match(page(html, 'd-partner d-services'), /<h3>Project execution support[\s\S]*<h3>Leads[\s\S]*<h3>AI estimates[\s\S]*<h3>Branding support/);
});

const BANNED = [/\bzero\b/i, /\bone\b/i, /\btwo\b/i, /\bthree\b/i, /\bsingle\b/i, /all-in-one/i, /seamless/i, /effortless/i, /magical/i,
  /smart haven/i, /superior/i, /\bbest\b/i, /designed around/i, /already knows/i, /straight answers/i, /!/, /\?/];
const strings = v => (typeof v === 'string' ? [v] : Array.isArray(v) ? v.flatMap(strings) : v && typeof v === 'object' && !(v instanceof RegExp) ? Object.values(v).flatMap(strings) : []);

test('dealer copy and the rendered dealer book pass the copy rule', async () => {
  const copy = await import('../book/dealer-copy.mjs');
  const lines = strings(Object.fromEntries(Object.entries(copy).filter(([k]) => k !== 'DATA_WORDING')));
  assert.ok(lines.length > 100);
  for (const line of lines) for (const re of BANNED) assert.equal(re.test(line), false, `${re} in copy: ${line}`);
  for (const draft of [true, false]) {
    // The owner asked for the gang box TAC 6+ needs side by side to be named (2026-12-01); no other mention is allowed.
    const body = text(await dealer({ draft })).replaceAll('Schneider gang box (MM1102/1103/1104)', '');
    for (const re of BANNED) assert.equal(re.test(body), false, `${re}: …${body.match(re) && body.slice(Math.max(0, body.search(re) - 60), body.search(re) + 60)}…`);
    for (const b of ['Aqara', 'Tuya', 'Sonoff', 'Wipro', 'Havells', 'Legrand', 'Schneider', 'Philips Hue', 'Keus', 'Intel', 'NUC']) assert.equal(body.includes(b), false, b);
  }
});

test('pending items print Confirming in a draft, leave a final build, and are named for the --final gate', async () => {
  const draft = text(await dealer({ draft: true }));
  assert.match(draft, /Confirming/);
  const final = text(await dealer({ draft: false }));
  assert.equal(/Confirming/.test(final), false);
  const open = dealerPending();
  for (const k of ['range_per_hop', 'third_party', 'training', 'spares', 'turnaround', 'response_time', 'api']) assert.ok(open.includes(`dealer:${k}`), k);
  for (const k of ['commissioning', 'handover']) assert.equal(open.includes(`dealer:${k}`), false, k);
  const { buildVariant } = await import('../book/build-book.mjs');
  await assert.rejects(buildVariant('dealer', { outDir: '/nonexistent', final: true, log: () => {} }), /Pending facts:/);
});

const WALL = ['tac', 'toq', 'interface', 'layer'];

test('every wall-mounted product page has a Back box and a Dimensions row', async () => {
  const { book } = await load();
  const html = await dealer();
  const wall = [...book.products.values()].filter(p => WALL.includes(p.family));
  assert.ok(wall.length > 25);
  for (const p of wall) {
    const sec = sections(html).find(x => x.includes(`data-product="${p.sku}"`));
    assert.match(sec, /<dt>Back box<\/dt>/, p.name);
    assert.match(sec, /<dt>Dimensions<\/dt>/, p.name);
  }
  const boxes = text(page(html, 'd-table d-boxes'));
  for (const p of wall) assert.ok(boxes.includes(p.name), p.name);
  assert.match(boxes, /86 mm, 2M or 2\/3\/4-gang GI box, at least 50 mm deep/);
  assert.match(boxes, /12M modular box/);
});

test('a figure a pending fact holds never prints from the product data', async () => {
  const html = await dealer();
  const tac2 = sections(html).find(x => x.includes('data-product="38698147296"'));
  assert.equal(/10A total|10 A total/.test(text(tac2)), false);
  const coreLan = text(sections(html).find(x => x.includes('data-product="38678840105"')));
  assert.equal(/\b300\b/.test(coreLan), false);
  for (const [sku, re] of [['38649421973', /20\s*A/], ['38684154573', /150\s*W/]]) {
    assert.equal(re.test(text(sections(html).find(x => x.includes(`data-product="${sku}"`)))), false, sku);
  }
  assert.equal(/200m|200 m/.test(text(html)), false);
});

test('setting up a project uses the commissioning and handover facts; support and integrations pages print', async () => {
  const facts = await json('catalogue/book/facts.json');
  const html = await dealer();
  const setup = text(page(html, 'd-setup'));
  for (const f of ['commissioning', 'handover']) assert.ok(setup.includes(facts.find(x => x.field === f).value), f);
  assert.match(setup, /Dealer training Confirming/);
  const integ = text(page(html, 'd-table d-integrations'));
  for (const n of ['Amazon Alexa', 'Google Home', 'Apple Home', 'Matter', 'Home Assistant', 'Convergia', 'Core VRV', 'Core DALI', 'Reach IR']) assert.ok(integ.includes(n), n);
  assert.match(text(page(html, 'd-support')), /5 years on every Smartify product/);
});

test('contents rows point at the page each chapter starts on', async () => {
  const html = await dealer();
  const pages = sections(html);
  const refs = Object.fromEntries([...pages[1].matchAll(/data-ch="([a-z]+)">[\s\S]*?<span class="cref">(\d+)<\/span>/g)].map(m => [m[1], Number(m[2])]));
  const expect = { system: ' d-system', protocols: ' d-table d-protocols', setup: ' d-setup', core: ' d-open fam-core', tac: ' d-open fam-tac', specs: ' d-table d-appendix', partner: ' d-partner', back: ' d-back' };
  for (const [id, cls] of Object.entries(expect)) assert.ok(pages[refs[id] - 1]?.startsWith(cls), `${id} -> ${refs[id]}`);
  assert.equal(Object.keys(refs).length, 20);
});

// --- Task 10b: a visual book --------------------------------------------------------------------------------

test('no bare text pages: every dealer page holds at least one image or drawing', async () => {
  for (const draft of [true, false]) {
    sections(await dealer({ draft })).forEach((sec, i) => assert.match(sec, /<img |<svg /, `page ${i + 1}: ${sec.slice(0, 40)}`));
  }
});

test('the integrations and load-type pages carry product thumbnails and line icons', async () => {
  const html = await dealer();
  for (const cls of ['d-table d-integrations', 'd-table d-choosing']) {
    const sec = page(html, cls);
    // A product render (a placeholder frame here, where the test has no photos).
    assert.ok((sec.match(/<div class="shot[^"]*">/g) ?? []).length >= 8, `${cls} thumbnails`);
    assert.ok((sec.match(/<svg class="ic"/g) ?? []).length >= 10, `${cls} icons`);
  }
  const integ = page(html, 'd-table d-integrations');
  for (const id of ['amazonalexa', 'googlehome', 'apple', 'homeassistant']) assert.match(integ, new RegExp(`logos/${id}\\.svg`), id);
  assert.ok((page(html, 'd-table d-choosing').match(/class="lcard"/g) ?? []).length >= 13);
});

test('the cover uses the composed scene, with at least 4 real product renders in it per the manifest', async () => {
  const cover = sections(await dealer())[0];
  assert.match(cover, /<img class="dc-photo" src="assets\/rooms\/dealer-cover\.jpg"/);
  const entry = (await json('catalogue/book/assets/rooms/manifest.json')).find(e => e.id === 'dealer-cover');
  assert.equal(entry?.generated, true);
  assert.ok(entry.products_real.length >= 4, 'real renders in the scene');
  for (const r of entry.products_real) assert.ok(r.image || (r.sku && r.source === 'inventory-cache'), r.product);
});

test('the demo kit page uses the kit photos; the experience centre is a listed generated plate', async () => {
  const html = await dealer();
  const sec = page(html, 'd-partner d-services');
  for (const f of ['tac-kit-case.png', 'tac-kit-contents.jpg', 'toq-kit-case.png', 'toq-kit-contents.jpg']) assert.ok(sec.includes(`assets/kits/${f}`), f);
  assert.match(sec, /rooms\/experience-centre\.jpg/);
  const manifest = await json('catalogue/book/assets/rooms/manifest.json');
  assert.equal(manifest.find(e => e.id === 'experience-centre')?.generated, true);
});

test('the TOQ 10T+3S line states no socket count while it is being confirmed', async () => {
  const html = await dealer();
  const sec = sections(html).find(x => x.includes('data-product="38676065011"'));
  const line = sec.match(/<p class="dp-line">([^<]*)<\/p>/)[1];
  assert.equal(/\b(3|three|triple)\b/i.test(line), false, line);
});

test('the Business portal page uses the portal facts and prints no price, fee, percentage or slab quantity', async () => {
  const facts = await json('catalogue/book/facts.json');
  const html = await dealer();
  const pages = sections(html);
  const at = pages.findIndex(x => x.startsWith(' d-portal'));
  assert.ok(at > 0 && pages[at + 1].startsWith(' d-back'), 'just before the back page');
  const body = text(pages[at]);
  for (const f of ['portal_plans', 'portal_slabs', 'portal_delivery']) {
    const row = facts.find(x => x.field === f);
    assert.equal(row?.status, 'confirmed', f);
    assert.ok(body.includes(row.value), f);
  }
  assert.equal(/₹|%|\bRs\b|\d+\s*(days?|units?|pcs)\b|\d,\d{3}/i.test(body.replace(/width:\d+%/g, '')), false, body);
  assert.equal(/\d/.test(body.replace(/TOQ 10T/g, '').replace(/\d+\s*$/, '')), false, 'no figures on the portal page');
});

test('the back page is simple: no photo, a headline, ONE Sign up button, a quiet WhatsApp and site line, Ref CAT-D', async () => {
  const back = sections(await dealer()).at(-1);
  assert.equal(/<img (?!class="mark")/.test(back), false);
  assert.equal((back.match(/class="btn[ "]/g) ?? []).length, 1, 'one button');
  assert.match(back, /<a class="btn" href="https:\/\/business\.smartify\.in\/sign-up\/">Sign up<\/a>/);
  for (const t of ['Get dealer prices', 'Sign up on the Smartify Business portal to see prices and stock, and order.', 'WhatsApp +91 79491 21212', 'smartify.in', 'Ref: CAT-D']) assert.ok(text(back).includes(t), t);
});

// --- Task 10d: Convergia as a spread ----------------------------------------------------------------------------

test('Convergia is a two-page spread: the ring of what it brings together, then what it does with its specs', async () => {
  const facts = await json('catalogue/book/facts.json');
  const html = await dealer();
  const pages = sections(html);
  const at = pages.findIndex(x => x.includes('data-product="38616756936"'));
  const [first, second] = [pages[at], pages[at + 1]];
  assert.ok(first.startsWith(' d-prod d-conv'), 'first page carries the product ref');
  assert.ok(second.startsWith(' d-conv2'));
  assert.equal(pages.filter(x => x.includes('data-product="38616756936"')).length, 1);
  for (const n of ['KNX', 'DALI', 'Zigbee', 'Matter', 'Wi-Fi', 'LAN/IP', 'AV systems', 'IP cameras']) assert.match(first, new RegExp(`<span class="rt-n">${n}</span>`), n);
  assert.match(first, /logos\/zigbee\.svg/);
  assert.match(first, /<span class="tmark">KNX<\/span>/);
  const dali = facts.find(f => f.field === 'convergia_dali');
  assert.equal(dali?.status, 'confirmed');
  assert.ok(text(first).includes(dali.value));
  for (const h of ['Rule engine', 'Interface', 'Integrations', 'Installation', 'Convergia or Core']) assert.ok(text(second).includes(h), h);
  assert.match(second, /<dl class="dspec">/);
  assert.equal(/Intel|NUC/.test(text(first + second)), false);
  // Without the DALI fact, DALI leaves the ring.
  const without = sections(await dealer({ facts: facts.filter(f => f.field !== 'convergia_dali') }));
  assert.equal(/<span class="rt-n">DALI<\/span>/.test(without.find(x => x.includes('data-product="38616756936"'))), false);
});

// --- Task 10c: the architecture in layers, and the mesh floor plan --------------------------------------------

test('the architecture page shows the four layers, top to bottom, with a single Core choice', async () => {
  const html = await dealer();
  const arch = page(html, 'd-system d-arch');
  const labels = [...arch.matchAll(/<div class="alabel"><b>([^<]+)<\/b>/g)].map(m => m[1]);
  assert.deepEqual(labels, ['Control', 'Network', 'Hub', 'Devices']);
  assert.match(text(arch), /Core LAN p\. \d+ or Core Matter/);
  for (const n of ['Core VRV', 'Core DALI', 'Convergia', 'Reach IR', 'Interface 10', 'Aware Motion', 'TAC SS']) assert.ok(text(arch).includes(n), n);
  assert.equal(/<svg class="dg/.test(arch), false, 'no line diagram on the architecture page');
});

test('the mesh page draws a floor plan and prints the coverage rule from the facts', async () => {
  const facts = await json('catalogue/book/facts.json');
  const html = await dealer();
  const mesh = page(html, 'd-system d-mesh');
  assert.match(mesh, /<svg class="dg meshplan"/);
  assert.ok(text(mesh).includes('A Core for every 1,000 sq ft on each floor'), 'coverage, in the copy-rule wording of the fact');
  assert.equal(facts.find(f => f.field === 'hub_coverage').value, 'One Core per 1,000 sq ft per floor');
  assert.match(text(mesh), /Core Matter: Up to 128 devices/);
  assert.match(text(mesh), /Range per hop Confirming/);
  const pages = sections(html);
  const at = pages.findIndex(x => x.startsWith(' d-system d-arch'));
  assert.ok(pages[at + 1].startsWith(' d-system d-mesh') && pages[at + 2].startsWith(' d-table d-cores'), 'architecture, mesh, then Which Core');
});

test('the dealer cover keeps the owner-approved headline', async () => {
  const { COVER } = await import('../book/dealer-copy.mjs').then(m => ({ COVER: Object.values(m).find(v => v && Array.isArray(v.title) && v.title.join(' ').includes('Smartify home')) }));
  assert.ok(COVER, 'cover copy with the headline');
  assert.equal(COVER.title.join(' '), 'Plan, install and hand over a Smartify home');
});
