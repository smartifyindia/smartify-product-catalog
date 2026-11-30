import { mkdtemp, mkdir, cp, copyFile, rm, stat, writeFile, readFile, access } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { readJson, loadBook } from './data.mjs';
import { assertFinal, assertFamiliesResolve } from './gates.mjs';
import { resolvePhoto } from './photos.mjs';
import { loadRooms } from './compose.mjs';
import { bookHtml } from './templates.mjs';
import { renderPdf } from './render.mjs';
import { dealerHtml, dealerPending } from './dealer.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..');
const FONT_DIR = join(ROOT, 'catalogue', '.fonts');
const FONT_CSS_URL = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap';
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
// Pixel widths for embedded photos. Chrome stores alpha images as raw pixels, so these are kept just above the displayed size.
const HERO_PX = Number(process.env.BOOK_HERO_PX ?? 1400);
const PHOTO_PX = Number(process.env.BOOK_PHOTO_PX ?? 750);
const FINISH_PX = Number(process.env.BOOK_FINISH_PX ?? 700);
const TILE_PX = Number(process.env.BOOK_TILE_PX ?? 280);
const THUMB_PX = Number(process.env.BOOK_THUMB_PX ?? 112);
const SHADOW_SCALE = Number(process.env.BOOK_SHADOW_SCALE ?? 1.5);
const MAX_BYTES = 15 * 1024 * 1024;

export const FILES = { a: 'Smartify-Catalogue-2026-27-A.pdf', b: 'Smartify-Catalogue-2026-27-B.pdf', dealer: 'Smartify-Catalogue-2026-27-Dealer.pdf' };
export const EDITIONS = Object.keys(FILES);

const exists = p => access(p).then(() => true, () => false);

/** Download the Google Fonts woff2 files once; returns the @font-face CSS pointing at `fonts/<file>`, or null on failure. */
export async function localFonts(dir = FONT_DIR) {
  const cssPath = join(dir, 'fonts.css');
  if (await exists(cssPath)) return readFile(cssPath, 'utf8');
  try {
    await mkdir(dir, { recursive: true });
    const res = await fetch(FONT_CSS_URL, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(30_000) });
    if (!res.ok) throw new Error(`css ${res.status}`);
    let css = await res.text();
    for (const url of new Set([...css.matchAll(/url\((https:[^)]+\.woff2)\)/g)].map(m => m[1]))) {
      const file = createHash('sha1').update(url).digest('hex').slice(0, 12) + '.woff2';
      const r = await fetch(url, { signal: AbortSignal.timeout(30_000) });
      if (!r.ok) throw new Error(`font ${r.status}`);
      await writeFile(join(dir, file), Buffer.from(await r.arrayBuffer()));
      css = css.split(url).join(`fonts/${file}`);
    }
    await writeFile(cssPath, css);
    return css;
  } catch {
    return null;
  }
}

/** Swap the Google Fonts link tags for local @font-face rules (when we have them). */
export function useLocalFonts(html, css) {
  if (!css) return html;
  return html
    .replace(/<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">\n?/, '')
    .replace(/<link href="https:\/\/fonts\.googleapis\.com[^>]*>/, `<style>\n${css.replaceAll('url(fonts/', 'url(assets/fonts/')}\n</style>`);
}

/** Downscale a photo to `width` px wide, keeping transparency; returns the new path. */
async function shrink(src, width, dir) {
  const out = join(dir, createHash('sha1').update(`${src}:${width}`).digest('hex').slice(0, 14) + '.png');
  if (!(await exists(out))) {
    await sharp(src).resize({ width, withoutEnlargement: true }).png({ compressionLevel: 9, palette: true, quality: 90 }).toFile(out);
  }
  return out;
}

/** Trim the flat border around a render, then downscale to `width` px. */
async function trimShrink(src, width, dir) {
  const out = join(dir, createHash('sha1').update(`trim:${src}:${width}`).digest('hex').slice(0, 14) + '.png');
  if (!(await exists(out))) {
    const trimmed = await sharp(src).trim({ threshold: 12 }).toBuffer();
    await sharp(trimmed).resize({ width, withoutEnlargement: true }).png({ compressionLevel: 9, palette: true, quality: 90 }).toFile(out);
  }
  return out;
}

/**
 * Compose a book as HTML plus its assets, inside the temp folder `work`. `draft` prints pending facts as "Confirming";
 * the published editions and --final leave them out.
 */
export async function composeBook(variant, { draft, work, log = console.log }) {
  const [productsAll, families, finishes, facts] = await Promise.all(
    ['products.json', 'catalogue/book/families.json', 'catalogue/book/finishes.json', 'catalogue/book/facts.json'].map(f => readJson(join(ROOT, f))));
  assertFamiliesResolve(families, productsAll);
  const book = loadBook({ products: productsAll, families, finishes, facts });

  const heroSkus = new Set(book.families.map(f => f.opener.heroSku));
  const missing = [];
  for (const p of book.products.values()) {
    // A cleaned render (make-renders.py: Aware Motion's top face cropped, Wave Pro's clips keyed out) wins over the cache.
    const clean = join(HERE, 'assets', 'renders', `${p.sku}.png`);
    const path = (await exists(clean)) ? clean : (await resolvePhoto(p.sku, { products: productsAll })).path;
    if (!path) { missing.push(p.sku); continue; }
    p.photo = await shrink(path, heroSkus.has(p.sku) ? HERO_PX : PHOTO_PX, work);
    p.thumb = await trimShrink(path, THUMB_PX, work); // the small render in its drawing's node
  }
  // TAC finish tiles: the product's own render in each finish, trimmed to the plate.
  for (const p of book.products.values()) {
    const base = finishes[p.family]?.renders?.[p.name];
    if (!base) continue;
    for (const f of finishes[p.family].finishes ?? []) {
      const src = join(ROOT, 'images', `${base} - ${f.name}.png`);
      if (await exists(src)) p.finishRenders.push({ name: f.name, photo: await trimShrink(src, TILE_PX, work) });
    }
  }
  for (const list of Object.values(finishes)) {
    for (const f of list?.finishes ?? []) {
      if (f.image && !f.photo) f.image = pathToFileURL(await shrink(join(ROOT, f.image), FINISH_PX, work)).href;
    }
  }

  const assets = join(work, 'assets');
  await cp(join(HERE, 'assets'), assets, { recursive: true });
  const css = await localFonts();
  if (css) await cp(FONT_DIR, join(assets, 'fonts'), { recursive: true });
  else log('Fonts: download failed, falling back to the Google Fonts link');

  const rooms = await loadRooms(join(HERE, 'assets', 'rooms'));
  const html = useLocalFonts(variant === 'dealer'
    ? dealerHtml(book, { products: productsAll, facts, draft, assetBase: 'assets', rooms, finishes })
    : bookHtml(book, { variant, draft, assetBase: 'assets', rooms, finishes }), css);
  return { html, assets, book, finishes, products: productsAll, missing };
}

/** `final` is the print build and its gates; `publicEdition` is the published web download: pending facts left out, no gates. */
export async function buildVariant(variant, { final = false, publicEdition = false, outDir, log = console.log, maxBytes = MAX_BYTES } = {}) {
  const work = await mkdtemp(join(tmpdir(), 'book-build-'));
  try {
    const { html, assets, book, finishes, missing } = await composeBook(variant, { draft: !final && !publicEdition, work, log });
    if (final) assertFinal(book, { finishes });
    // The dealer book also holds its own open items (dealer-copy.mjs PENDING), which the customer book never prints.
    if (final && variant === 'dealer' && dealerPending().length) throw new Error(`Pending facts: ${dealerPending().join(', ')}`);
    if (final && missing.length) throw new Error(`Final build refused: missing photos: ${missing.join(', ')}`);
    if (publicEdition && missing.length) throw new Error(`Public edition refused: missing photos: ${missing.join(', ')}`);
    // Render beside the other temp files; the final-named PDF only appears once every check has passed.
    const outPath = join(outDir, FILES[variant]);
    const tmpPdf = join(work, FILES[variant]);
    const { pages, overflow, fonts } = await renderPdf(html, { outPath: tmpPdf, assetsDir: assets, shadowScale: SHADOW_SCALE });
    const fontProblems = [...fonts.errors.map(f => `failed to load: ${f}`), ...['Inter'].filter(f => !fonts.loaded.includes(f)).map(f => `never loaded: ${f}`)];
    if (fontProblems.length) {
      const msg = `FONT PROBLEM (${FILES[variant]}): ${fontProblems.join('; ')}. The PDF would fall back to a system font.`;
      if (final || publicEdition) throw new Error(msg);
      log(`!!! ${msg}`);
    }
    if ((final || publicEdition) && overflow.length) throw new Error(`${final ? 'Final build' : 'Public edition'} refused: overflow on ${overflow.map(x => `p${x.page} ${x.selector}`).join('; ')}`);
    const { size } = await stat(tmpPdf);
    if (size > maxBytes) throw new Error(`${FILES[variant]} is ${(size / 1048576).toFixed(1)} MB, over the ${(maxBytes / 1048576).toFixed(0)} MB limit`);
    await mkdir(outDir, { recursive: true });
    await copyFile(tmpPdf, outPath);
    return { variant, outPath, pages, size, overflow, missing, pending: book.pending, fontProblems };
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}

function args(argv) {
  const o = { variants: [...EDITIONS], final: false, out: join(ROOT, 'catalogue', '.verify', 'book') };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--variant') { const v = argv[++i]; if (!['a', 'b'].includes(v)) throw new Error('--variant must be a or b'); o.variants = [v]; }
    else if (argv[i] === '--edition') { const v = argv[++i]; if (!EDITIONS.includes(v)) throw new Error(`--edition must be ${EDITIONS.join(', ')}`); o.variants = [v]; }
    else if (argv[i] === '--final') o.final = true;
    else if (argv[i] === '--out') o.out = resolve(argv[++i]);
    else throw new Error(`Unknown argument ${argv[i]}`);
  }
  return o;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const o = args(process.argv.slice(2));
    await mkdir(o.out, { recursive: true });
    for (const v of o.variants) {
      const r = await buildVariant(v, { final: o.final, outDir: o.out });
      console.log(`${v.toUpperCase()}: ${r.outPath}`);
      console.log(`  pages: ${r.pages}, size: ${(r.size / 1048576).toFixed(2)} MB`);
      console.log(`  pending facts (${r.pending.length}): ${r.pending.map(p => `${p.sku}:${p.field}`).join(', ') || 'none'}`);
      console.log(`  missing photos (${r.missing.length}): ${r.missing.join(', ') || 'none'}`);
      console.log(`  overflow (${r.overflow.length}): ${r.overflow.map(x => `p${x.page} ${x.selector} (dy ${x.dy} dx ${x.dx})`).join('; ') || 'none'}`);
    }
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
