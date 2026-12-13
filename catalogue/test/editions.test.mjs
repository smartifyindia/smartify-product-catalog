// The committed web editions (/brochure and /technical) and the public rule for the books they are made from.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile, cp } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import sharp from 'sharp';
import { copyEditions, verifyEditions, publishedPath } from '../scripts/editions.mjs';
import { loadBook, readJson, inBook } from '../book/data.mjs';
import { loadRooms } from '../book/compose.mjs';
import { bookHtml } from '../book/templates.mjs';
import { dealerHtml } from '../book/dealer.mjs';
import { slug } from '../book/web/sections.mjs';

const DIR = fileURLToPath(new URL('../editions/', import.meta.url));
const root = new URL('../../', import.meta.url);
const json = rel => readJson(new URL(rel, root));
const manifest = JSON.parse(readFileSync(join(DIR, 'manifest.json')));
const page = name => readFileSync(join(DIR, 'web', `${name}.html`), 'utf8');
const text = html => html.replace(/<(style|script|head)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/\s+/g, ' ');
const OPEN = /Confirming|Being confirmed/i;
const enabled = async () => (await json('products.json')).filter(inBook);
const sections = html => html.split(/(?=<section )/).slice(1).map(s => s.slice(0, s.indexOf('</section>')));

async function pdfText(key) {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const task = pdfjs.getDocument({ data: new Uint8Array(await readFile(join(DIR, manifest.pdfs[key].source))), isEvalSupported: false, verbosity: 0 });
  const pdf = await task.promise;
  let out = '';
  for (let i = 1; i <= pdf.numPages; i++) {
    const content = await (await pdf.getPage(i)).getTextContent();
    out += `${content.items.map(x => x.str + (x.hasEOL ? '\n' : '')).join('')}\n`;
  }
  await task.destroy();
  return out.replace(/\s+/g, ' ');
}

test('the committed editions match their manifest, and every reference resolves', async () => {
  await verifyEditions(DIR);
});

test('a changed, missing or stray file fails the build', async () => {
  const tmp = await mkdtemp(join(tmpdir(), 'ed-'));
  try {
    await cp(DIR, tmp, { recursive: true });
    await writeFile(join(tmp, 'web', 'assets', 'js', 'stray.js'), '');
    await assert.rejects(verifyEditions(tmp), /not in the editions manifest/);
    await rm(join(tmp, 'web', 'assets', 'js', 'stray.js'));
    await writeFile(join(tmp, 'web', 'brochure.html'), `${page('brochure')} `);
    await assert.rejects(verifyEditions(tmp), /checksum mismatch/);
    await rm(join(tmp, 'web', 'brochure.html'));
    await assert.rejects(verifyEditions(tmp), /Missing edition file/);
  } finally { await rm(tmp, { recursive: true, force: true }); }
});

test('the editions only add /brochure, /technical and /editions/*: the current site is left as it is', async () => {
  const out = await mkdtemp(join(tmpdir(), 'dist-'));
  try {
    const before = { 'index.html': 'root', 'release.json': '{}', 'pages.json': '[]', 'style.css': 'css', 'p/convergia.html': 'p', 'dorset.html': 'd' };
    for (const [name, body] of Object.entries(before)) {
      await mkdir(join(out, name, '..'), { recursive: true });
      await writeFile(join(out, name), body);
    }
    await copyEditions(DIR, out);
    for (const [name, body] of Object.entries(before)) assert.equal(await readFile(join(out, name), 'utf8'), body, name);
    const all = (await readdir(out, { recursive: true, withFileTypes: true })).filter(e => e.isFile()).map(e => relative(out, join(e.parentPath, e.name)));
    const added = all.filter(f => !(f in before));
    assert.deepEqual(added.sort(), Object.keys(manifest.files).map(publishedPath).sort());
    for (const f of added) assert.match(f, /^(brochure\.html|technical\.html|editions\/)/);
    await assert.rejects(copyEditions(DIR, out), /EEXIST/);
  } finally { await rm(out, { recursive: true, force: true }); }
});

test('nothing public says Confirming or Being confirmed: web pages and downloads', async () => {
  for (const name of ['brochure', 'technical']) assert.doesNotMatch(page(name), OPEN, name);
  for (const key of ['a', 'b', 'dealer']) {
    const body = await pdfText(key);
    assert.ok(body.length > 5000, `${key} has text`);
    assert.doesNotMatch(body, OPEN, key);
  }
});

const books = async draft => {
  const products = await json('products.json');
  const facts = await json('catalogue/book/facts.json');
  const finishes = await json('catalogue/book/finishes.json');
  const book = loadBook({ products, families: await json('catalogue/book/families.json'), finishes, facts });
  const o = { draft, finishes, rooms: await loadRooms(fileURLToPath(new URL('catalogue/book/assets/rooms', root))) };
  return { customer: bookHtml(book, { ...o, variant: 'a' }), dealer: dealerHtml(book, { ...o, products, facts }) };
};

test('the public books leave no holes where a pending fact was; drafts still show Confirming', async () => {
  const pub = await books(false);
  const draft = await books(true);
  for (const [name, html] of Object.entries(pub)) {
    const body = html.slice(html.indexOf('<body>'));
    assert.doesNotMatch(body, OPEN, name);
    assert.deepEqual(body.match(/<(ul|ol|dl|tbody|dd|h3|p)( [^>]*)?>\s*<\/\1>/g) ?? [], [], `${name}: empty blocks`);
    // A note must not end on the lead-in to something that was left out.
    assert.deepEqual([...body.matchAll(/<p[^>]*>([^<]*:)\s*<\/p>/g)].map(m => m[1]), [], `${name}: dangling lead-in`);
    assert.match(draft[name], /Confirming/);
  }
  const heads = (html, cls) => [...html.split('<section class="page').find(s => s.startsWith(` ${cls}`)).matchAll(/<th[^>]*>(.*?)<\/th>/g)].map(m => m[1].replace(/<[^>]+>/g, ''));
  assert.ok(heads(pub.customer, 'specs-page').includes('Neutral')); // confirmed for wired TAC
  assert.ok(heads(draft.customer, 'specs-page').includes('Neutral'));
  assert.equal(heads(pub.customer, 'explain layer-pick').includes('Handles'), false);
  assert.ok(heads(draft.customer, 'explain layer-pick').includes('Handles'));
  assert.ok(heads(pub.dealer, 'd-table d-boxes').includes('Neutral'));
  const matrix = html => html.split('<section class="page').find(s => s.startsWith(' d-table d-protocols'));
  assert.doesNotMatch(matrix(pub.dealer), /<b>Lume<\/b>/);
  assert.match(matrix(draft.dealer), /<b>Lume<\/b>/);
  assert.doesNotMatch(text(pub.dealer), /BLDC fans:|Curtain weight and track:|Largest geyser and pump:/);
});

test('/technical: no price of any kind, no inventory code, and the portal address is written once', async () => {
  const html = page('technical');
  for (const body of [text(html), await pdfText('dealer')]) {
    assert.equal(body.includes('₹'), false);
    assert.equal(/\b(MRP|SRP)\b|price list/i.test(body), false);
    assert.deepEqual(body.match(/\d,\d{3}(?!\s*sq ft)/g) ?? [], []);
    for (const p of await enabled()) assert.equal(body.includes(p.sku), false, p.sku);
    assert.equal(/smartify-business|inventory|ims\./i.test(body), false);
  }
  // A measurement such as the "103 × 56 mm" cut-out is not stock code 103.
  for (const code of Object.values(await json('catalogue/book/ims-codes.json'))) assert.equal(new RegExp(`(?<![\\d.,×x-])${code}(?![\\d.]| × \\d+ mm)`).test(text(html)), false, `inventory code ${code}`);
  assert.equal((text(html).match(/business\.smartify\.in/g) ?? []).length, 1);
  assert.match(html, /href="https:\/\/business\.smartify\.in\/sign-up\/">Sign up<\/a>/);
  assert.match(html, /Ref%3A%20CAT-D/);
  assert.ok(html.includes(`/files/${manifest.pdfs.dealer.sha256}/${manifest.pdfs.dealer.filename}?download=1`));
});

test('/brochure: prices and CAT-A only in version A, CAT-B in version B, each with its own PDF', async () => {
  const html = page('brochure');
  const withoutA = sections(html).filter(s => !/^<section [^>]*class="page [^"]*only-a"/.test(s)).join('\n');
  assert.ok(html.includes('₹'));
  assert.equal(withoutA.includes('₹'), false, 'a price outside the A-only pages');
  assert.match(html, /id="master-price-list"/);
  for (const v of ['a', 'b']) {
    const V = v.toUpperCase();
    assert.match(html, new RegExp(`class="wx-btn wx-fill wx-chat only-${v}" href="https://wa\\.me/917949121212\\?text=[^"]*CAT-${V}"`));
    assert.ok(html.includes(`class="wx-btn wx-line wx-pdf only-${v}" href="/files/${manifest.pdfs[v].sha256}/${manifest.pdfs[v].filename}?download=1"`));
  }
  assert.match(await pdfText('a'), /₹/);
  const b = await pdfText('b');
  assert.equal(b.includes('₹'), false);
  assert.match(b, /CAT-B/);
});

test('the contents list has one row per chapter in each version; only the price list and closing rows differ', () => {
  const rows = [...page('brochure').match(/<dialog id="wx-menu"[\s\S]*?<\/dialog>/)[0].matchAll(/<li class="([^"]*)"[\s\S]*?<a class="go" href="#([^"]+)"/g)].map(m => [m[1], m[2]]);
  const marked = rows.filter(([cls]) => /only-/.test(cls));
  assert.deepEqual(marked.map(([cls, to]) => `${cls.match(/only-[ab]/)[0]} ${to}`), ['only-a master-price-list', 'only-a get-started', 'only-b get-started']);
  assert.equal(new Set(rows.map(([, to]) => to)).size, 14);
  assert.equal(rows.length, 15);
});

test('every product and chapter has its own anchor, named as in pages.json', async () => {
  const names = (await json('catalogue/pages.json')).pages.map(p => p.slug);
  for (const name of ['brochure', 'technical']) {
    const html = page(name);
    const ids = [...html.matchAll(/<(?:section|span) [^>]*?id="([^"]+)"/g)].map(m => m[1]);
    // The brochure's closing page exists once per version, both reached through one anchor.
    const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
    assert.deepEqual(dup, [], `${name}: duplicate anchors`);
    for (const p of await enabled()) assert.ok(ids.includes(slug(p.name)), `${name}: ${p.name}`);
    for (const id of ['tac', 'toq', 'interface', 'layer', 'lume', 'reach', 'aware', 'core', 'contents', 'get-started', 'warranty-and-support']) {
      assert.ok(ids.includes(id) && names.includes(id) !== undefined, `${name}: #${id}`);
    }
    for (const [, target] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(target), `${name}: link to missing #${target}`);
  }
});

test('the pages are self-contained and safe under the site policy: no inline script, no third party, no noindex', () => {
  for (const name of ['brochure', 'technical']) {
    const html = page(name);
    for (const [tag] of html.matchAll(/<script[^>]*>/g)) assert.match(tag, /src="\/editions\/js\//);
    assert.doesNotMatch(html, /\son[a-z]+="/);
    assert.doesNotMatch(html, /noindex|file:\/\/|data-product|googletagmanager|analytics/i);
    for (const [, url] of html.matchAll(/(?:src|srcset|imagesrcset)="([^"]+)"/g)) assert.match(url, /^\/editions\//);
    for (const [, url] of html.matchAll(/<link [^>]*?(?:rel="(?:stylesheet|preload|icon)")[^>]*?href="([^"]+)"/g)) assert.match(url, /^\/editions\//);
    assert.match(html, new RegExp(`property="og:url" content="https://catalog\\.smartify\\.in/${name}"`));
    assert.match(html, /property="og:image" content="https:\/\/catalog\.smartify\.in\/editions\/og\/[a-z0-9-]+\.jpg"/);
    for (const [tag] of html.matchAll(/<img [^>]*>/g)) {
      if (!/\.svg"/.test(tag) && !/mark-/.test(tag)) assert.match(tag, /width="\d+" height="\d+"|height="\d+" width="\d+"/, tag.slice(0, 120));
    }
  }
});

test('images carry no EXIF; the preview images are 1200x630 JPEGs', async () => {
  let og = 0;
  for (const rel of Object.keys(manifest.files).filter(f => /\.(webp|jpg|png)$/.test(f))) {
    const meta = await sharp(join(DIR, rel)).metadata();
    assert.equal(meta.exif, undefined, rel);
    assert.equal(meta.xmp, undefined, rel);
    if (rel.includes('/og/')) { og++; assert.deepEqual([meta.format, meta.width, meta.height], ['jpeg', 1200, 630], rel); }
  }
  assert.equal(og, 2);
});

test('the brochure variant: ?v= wins, then the remembered one, else 50/50; blocked storage still works', () => {
  const source = readFileSync(new URL('../book/web/web.js', import.meta.url), 'utf8');
  const run = ({ search = '', stored = null, random = 0.2, broken = false, edition = 'brochure' }) => {
    const saved = { value: stored };
    const documentElement = { dataset: { edition }, classList: { add() {} } };
    vm.runInNewContext(source, {
      document: { documentElement, addEventListener() {} },
      location: { search }, URLSearchParams,
      localStorage: { getItem: () => { if (broken) throw new Error('blocked'); return saved.value; }, setItem: (_, v) => { if (broken) throw new Error('blocked'); saved.value = v; } },
      Math: { random: () => random },
    });
    return [documentElement.dataset.v, saved.value];
  };
  assert.deepEqual(run({}), ['a', 'a']);
  assert.deepEqual(run({ random: 0.8 }), ['b', 'b']);
  assert.deepEqual(run({ stored: 'b' }), ['b', 'b']);
  assert.deepEqual(run({ search: '?v=a', stored: 'b' }), ['a', 'a']);
  assert.deepEqual(run({ search: '?v=B' }), ['b', 'b']);
  assert.deepEqual(run({ search: '?v=z', stored: 'a', random: 0.9 }), ['a', 'a']);
  assert.deepEqual(run({ broken: true, random: 0.9 }), ['b', null]);
  assert.deepEqual(run({ edition: 'technical' }), [undefined, null]);
});
