// Build the public web editions of the two books and their PDFs into catalogue/editions/, which is committed.
// Run locally (npm run editions:build): it needs Chrome and the photo cache, which CI does not have.
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile, copyFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { dirname, extname, join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { buildVariant, composeBook, FILES, localFonts } from '../build-book.mjs';
import { whatsappLink } from '../templates.mjs';
import { dealerWhatsapp } from '../dealer.mjs';
import { PROMISE, COVER, EDITION } from '../copy.mjs';
import * as X from '../dealer-copy.mjs';
import { splitPages, annotate, mergeVariants } from './sections.mjs';
import { transform, apply, serialise } from './dom.mjs';
import { shell } from './shell.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const BOOK = join(HERE, '..');
const OUT = join(BOOK, '..', 'editions');
const FONT_DIR = join(BOOK, '..', '.fonts');
const BASE = '/editions';
const WIDTHS = [640, 1000, 1600];

// Where the product or subject sits in each wide room photo, so the phone crop keeps it in view.
const FOCUS = {
  brochure: { top: '66%', 'about-smartify': '50%', scenes: '66%', tac: '50%', toq: '55%', interface: '72%', layer: '80%', dimming: '50%', aware: '50%', 'how-it-works': '62%', core: '72%', privacy: '74%', 'warranty-and-support': '32%' },
  technical: {},
};

const sha = buf => createHash('sha256').update(buf).digest('hex');

/** Content-addressed file with its extension: web/assets/<dir>/<hash>.<ext>. */
async function asset(web, dir, buf, ext, prefix = '') {
  const file = `${prefix}${sha(buf).slice(0, 12)}.${ext}`;
  await mkdir(join(web, 'assets', dir), { recursive: true });
  await writeFile(join(web, 'assets', dir, file), buf);
  return `${BASE}/${dir}/${file}`;
}

const cache = new Map();
/** One webp of `src` at `width` px wide (never enlarged). sharp writes no EXIF or other metadata. */
async function webp(web, src, width) {
  const key = `${src}:${width}`;
  if (!cache.has(key)) {
    const { data, info } = await sharp(src).rotate().resize({ width, withoutEnlargement: true }).webp({ quality: width > 1000 ? 70 : 76, alphaQuality: 90, effort: 5 }).toBuffer({ resolveWithObject: true });
    cache.set(key, { url: await asset(web, 'img', data, 'webp'), width: info.width, height: info.height });
  }
  return cache.get(key);
}

async function convert(web, image, edition) {
  const src = fileURLToPath(image.src);
  if (extname(src) === '.svg') return { src: await asset(web, 'img', await readFile(src), 'svg') };
  const meta = await sharp(src).metadata();
  // A photo that spans the page gets a srcset; a render or thumbnail gets one file at twice its drawn size
  // (a srcset would change its natural size, which the book layout uses).
  if (image.bleed || (!image.shot && image.width > 320)) {
    const widths = [...new Set(WIDTHS.map(w => Math.min(w, meta.width)))];
    const set = [];
    for (const w of widths) set.push(await webp(web, src, w));
    const full = set.at(-1);
    const cropped = image.bleed ? '(max-width: 899px) 125vw, 1200px' : '(max-width: 899px) 100vw, 900px';
    const mid = set[Math.min(1, set.length - 1)];
    const focus = FOCUS[edition][image.section];
    return {
      src: mid.url, srcset: set.map(s => `${s.url} ${s.width}w`).join(', '), sizes: cropped, width: full.width, height: full.height,
      ...(focus ? { style: `--fx:${focus}` } : {}),
    };
  }
  const target = Math.min(meta.width, Math.max(Math.ceil(image.width * 2), image.width < 60 ? 112 : 200));
  const one = await webp(web, src, target);
  return { src: one.url, width: one.width, height: one.height };
}

/** Run the book HTML through Chrome at its design size and turn it into web markup with converted images. */
async function webBody(browser, { html, assets }, pages, anchors, web, edition) {
  const dir = join(assets, '..');
  const doc = `${html.slice(0, html.indexOf('<body>') + 6)}\n${pages.join('\n')}\n</body>\n</html>\n`;
  await writeFile(join(dir, 'web.html'), doc);
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  try {
    await page.goto(pathToFileURL(join(dir, 'web.html')).href, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    // Variant-only pages are all measured: nothing is hidden at this stage.
    const images = await page.evaluate(transform, anchors);
    const list = [];
    let first = null;
    for (const image of images) {
      const attrs = await convert(web, image, edition);
      const eager = !first && image.bleed;
      if (eager) first = attrs;
      Object.assign(attrs, eager ? { fetchpriority: 'high', decoding: 'async' } : { loading: 'lazy', decoding: 'async' });
      list.push({ i: image.i, attrs });
    }
    // SVG <image> takes href only.
    const svgImages = new Set(await page.evaluate(() => [...document.querySelectorAll('svg image')].map(el => Number(el.dataset.wx))));
    await page.evaluate(apply, list.map(({ i, attrs }) => ({ i, attrs: svgImages.has(i) ? { href: attrs.src } : attrs })));
    return { ...(await page.evaluate(serialise)), first };
  } finally {
    await page.close();
  }
}

/** The book styles for the desktop layout: print rules out, and the drawing rules that both widths need apart. */
async function styles(web, technical) {
  const book = await readFile(join(BOOK, 'styles.css'), 'utf8');
  const dealer = technical ? await readFile(join(BOOK, 'dealer.css'), 'utf8') : '';
  const all = `${book}\n${dealer}`.replace(/^@page[^\n]*\n/m, '');
  const drawings = all.split('\n').filter(l => /^\.(dg|tmark)\b/.test(l)).join('\n');
  const own = async f => readFile(join(HERE, f), 'utf8');
  // Inter, latin and latin-ext (₹), served from here: no third-party requests.
  await localFonts(FONT_DIR);
  const css = await readFile(join(FONT_DIR, 'fonts.css'), 'utf8');
  const faces = [];
  let preload = null;
  for (const [, subset, face] of css.matchAll(/\/\* (latin|latin-ext) \*\/\s*(@font-face \{[\s\S]*?\})/g)) {
    const file = face.match(/url\(fonts\/([^)]+)\)/)[1];
    const url = await asset(web, 'fonts', await readFile(join(FONT_DIR, file)), 'woff2');
    if (subset === 'latin') preload ??= url;
    faces.push(face.replace(/url\([^)]+\)/, `url(${url})`));
  }
  if (!preload) throw new Error('Inter is not available: run again with a network connection');
  const css1 = async (name, text) => asset(web, 'css', Buffer.from(text), 'css', `${name}-`);
  return {
    font: preload,
    chrome: await css1('chrome', `${[...new Set(faces)].join('\n')}\n${await own('chrome.css')}\n${drawings}\n`),
    mobile: await css1('mobile', await own('mobile.css')),
    desktop: await css1(technical ? 'technical' : 'brochure', `${all}\n${await own('desktop.css')}`),
    js: await asset(web, 'js', await readFile(join(HERE, 'web.js')), 'js', 'web-'),
    mark: await asset(web, 'img', await sharp(join(BOOK, 'assets', 'mark.png')).resize(96, 96).png().toBuffer(), 'png', 'mark-'),
  };
}

/** The link preview: the book's cover page, 1200x630. */
async function preview(browser, { html, assets }, web, name) {
  const dir = join(assets, '..');
  await writeFile(join(dir, 'og.html'), html);
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  try {
    await page.goto(pathToFileURL(join(dir, 'og.html')).href, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    const shot = await page.locator('section.page').first().screenshot();
    const jpeg = await sharp(shot).resize(1200, 630, { fit: 'cover' }).jpeg({ quality: 84, mozjpeg: true }).toBuffer();
    return asset(web, 'og', jpeg, 'jpg', `${name}-`);
  } finally {
    await page.close();
  }
}

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(path)));
    else out.push(path);
  }
  return out;
}

const record = async path => {
  const buf = await readFile(path);
  return { sha256: sha(buf), bytes: buf.length };
};

/** `webOnly` keeps the committed PDFs (for layout work on the pages); a release build makes both. */
export async function buildEditions({ out = OUT, webOnly = false, log = console.log } = {}) {
  const work = await mkdtemp(join(tmpdir(), 'editions-'));
  const web = join(work, 'web');
  const pdfDir = join(work, 'pdf');
  let browser;
  try {
    // The downloads first: they carry the same public rule (pending facts left out), and their names and hashes go in the pages.
    let pdfs = {};
    await mkdir(pdfDir, { recursive: true });
    if (webOnly) {
      pdfs = JSON.parse(await readFile(join(out, 'manifest.json'))).pdfs;
      for (const p of Object.values(pdfs)) await copyFile(join(out, p.source), join(pdfDir, p.filename));
    }
    for (const [key, variant] of webOnly ? [] : [['a', 'a'], ['b', 'b'], ['dealer', 'dealer']]) {
      const r = await buildVariant(variant, { publicEdition: true, outDir: pdfDir, log });
      pdfs[key] = { source: `pdf/${FILES[variant]}`, filename: FILES[variant], ...(await record(r.outPath)), pages: r.pages };
      log(`${FILES[variant]}: ${r.pages} pages, ${(r.size / 1048576).toFixed(1)} MB`);
    }
    const pdfUrl = p => `/files/${p.sha256}/${p.filename}`;

    browser = await chromium.launch({ channel: 'chrome' });
    const compose = async variant => {
      const dir = await mkdtemp(join(work, `${variant}-`));
      const composed = await composeBook(variant, { draft: false, work: dir, log });
      if (composed.missing.length) throw new Error(`Missing photos: ${composed.missing.join(', ')}`);
      return composed;
    };
    const names = book => new Map([...book.products.values()].map(p => [p.sku, p.name]));
    const writePage = async (edition, composed, pages, anchors, meta) => {
      const technical = edition === 'technical';
      const { body, menu, first } = await webBody(browser, composed, pages, anchors, web, edition);
      const assets = await styles(web, technical);
      const og = await preview(browser, composed, web, edition);
      const html = shell({ edition, body, menu, assets, og, first, ...meta });
      const leftover = html.match(/file:\/\/[^"')\s]*/);
      if (leftover) throw new Error(`${edition}: a local path survived: ${leftover[0].slice(0, 60)}`);
      await mkdir(web, { recursive: true });
      await writeFile(join(web, `${edition}.html`), html);
    };

    const a = await compose('a');
    const b = await compose('b');
    const merged = annotate(mergeVariants(splitPages(a.html), splitPages(b.html)), 'customer', names(a.book));
    await writePage('brochure', a, merged.pages, merged.anchors, {
      title: `Smartify Home ${EDITION}`, description: PROMISE.lede, home: 'Smartify Home', ogAlt: COVER.title.join(' '),
      downloads: ['a', 'b'].map(v => ({ only: v, url: pdfUrl(pdfs[v]), bytes: pdfs[v].bytes })),
      chats: ['a', 'b'].map(v => ({ only: v, url: whatsappLink(v) })),
    });

    const d = await compose('dealer');
    const tech = annotate(splitPages(d.html), 'technical', names(d.book));
    await writePage('technical', d, tech.pages, tech.anchors, {
      title: `Smartify ${X.EDITION}`, description: `${X.COVER.label}. ${X.COVER.sub}`, home: 'Technical catalogue', ogAlt: X.COVER.title.join(' '), signUp: true,
      downloads: [{ only: null, url: pdfUrl(pdfs.dealer), bytes: pdfs.dealer.bytes }],
      chats: [{ only: null, url: dealerWhatsapp() }],
    });

    const files = {};
    for (const path of (await walk(web)).sort()) files[`web/${relative(web, path)}`] = await record(path);
    const version = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());

    // Publish into the repo only once everything above has succeeded.
    await rm(out, { recursive: true, force: true });
    for (const rel of Object.keys(files)) {
      await mkdir(dirname(join(out, rel)), { recursive: true });
      await copyFile(join(work, rel), join(out, rel));
    }
    await mkdir(join(out, 'pdf'), { recursive: true });
    for (const p of Object.values(pdfs)) await copyFile(join(pdfDir, p.filename), join(out, p.source));
    await writeFile(join(out, 'manifest.json'), `${JSON.stringify({ version, files, pdfs }, null, 2)}\n`);
    const total = Object.values(files).reduce((n, f) => n + f.bytes, 0);
    log(`Web: ${Object.keys(files).length} files, ${(total / 1048576).toFixed(1)} MB. PDFs: ${(Object.values(pdfs).reduce((n, f) => n + f.bytes, 0) / 1048576).toFixed(1)} MB.`);
  } finally {
    await browser?.close();
    await rm(work, { recursive: true, force: true });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await buildEditions({ webOnly: process.argv.includes('--web-only') }).catch(e => { console.error(e.message); process.exit(1); });
}
