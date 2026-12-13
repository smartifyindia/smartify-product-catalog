import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { inBook } from './data.mjs';

const run = promisify(execFile);
const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..');
export const CACHE_DIR = join(ROOT, 'catalogue', '.photos');
// A sibling checkout of the business app, when there is one next to this repo; BOOK_FALLBACK_DIR overrides it.
const DEFAULT_FALLBACK = join(ROOT, '..', 'smartify-business', 'public', 'images', 'products', 'smartify');
const FALLBACK_EXT = ['webp', 'png', 'jpg', 'jpeg'];
const MAX_SIDE = 2400;
const BROWSER_UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

/** Env override, else the sibling business app's images when that folder exists, else no fallback. */
export function defaultFallbackDir(env = process.env) {
  if (env.BOOK_FALLBACK_DIR) return env.BOOK_FALLBACK_DIR;
  return existsSync(DEFAULT_FALLBACK) ? DEFAULT_FALLBACK : undefined;
}

/** Trim transparent padding, then fit inside 2400 px (never enlarging). Returns a PNG buffer. */
export async function cropToAlpha(buffer) {
  return sharp(buffer)
    .ensureAlpha()
    .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 1 })
    .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: 'inside', withoutEnlargement: true })
    .png()
    .toBuffer();
}

let productsCache;
async function loadProducts() {
  productsCache ??= JSON.parse(await readFile(join(ROOT, 'products.json'), 'utf8'));
  return productsCache;
}

const exists = path => access(path).then(() => true, () => false);

/** Photo for one product: the cache first, then a fallback image matched by slug. Never throws. */
export async function resolvePhoto(sku, { cacheDir = CACHE_DIR, fallbackDir = defaultFallbackDir(), products } = {}) {
  try {
    const cached = join(cacheDir, `${sku}.png`);
    if (await exists(cached)) return { path: cached, source: 'ims' };
    if (fallbackDir) {
      const slug = (products ?? await loadProducts()).find(p => p.sku === sku)?.slug;
      if (slug) {
        for (const ext of FALLBACK_EXT) {
          const candidate = join(fallbackDir, `${slug}.${ext}`);
          if (await exists(candidate)) return { path: candidate, source: 'fallback' };
        }
      }
    }
  } catch { /* fall through to missing */ }
  return { path: null, source: 'missing' };
}

const TIMEOUT_MS = 30_000;

// Failure messages here are fixed strings: the underlying errors can quote the parameter name or the secret.
export async function apiKey(param, exec = run) {
  let stdout;
  try {
    ({ stdout } = await exec('aws', ['ssm', 'get-parameter', '--name', param, '--with-decryption',
      '--query', 'Parameter.Value', '--output', 'text', '--region', 'ap-south-1']));
  } catch {
    throw new Error('Could not read the inventory key from SSM');
  }
  let key;
  try { key = JSON.parse(String(stdout).trim()).apiKey; } catch { throw new Error('Inventory key is not valid JSON'); }
  if (typeof key !== 'string' || !key) throw new Error('Inventory key is missing');
  return key;
}

async function fetchBuffer(url) {
  let res;
  try {
    res = await fetch(url, { headers: { 'user-agent': BROWSER_UA }, signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch { throw new Error('image request failed'); }
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

/** Download every mapped product's photo into the cache. Logs only counts and skus. */
export async function fetchAll({ env = process.env, cacheDir = CACHE_DIR } = {}) {
  const feed = env.IMS_STOCK_URL;
  const param = env.IMS_SSM_PARAM;
  if (!feed || !param) throw new Error('IMS_STOCK_URL and IMS_SSM_PARAM must be set');
  const codes = JSON.parse(await readFile(join(HERE, 'ims-codes.json'), 'utf8'));
  const skuByCode = new Map(Object.entries(codes).map(([sku, code]) => [code, sku]));
  const products = await loadProducts();

  const key = await apiKey(param);
  let rows;
  try {
    const res = await fetch(feed, { headers: { authorization: `Bearer ${key}`, 'user-agent': BROWSER_UA }, signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    rows = (await res.json()).data ?? [];
  } catch (err) {
    throw new Error(`Feed request failed${/^HTTP \d+$/.test(err.message) ? `: ${err.message}` : ''}`);
  }

  await mkdir(cacheDir, { recursive: true });
  const failed = [];
  for (const row of rows) {
    const sku = skuByCode.get(String(row.sku));
    if (!sku || !row.image_url) continue;
    try {
      await writeFile(join(cacheDir, `${sku}.png`), await cropToAlpha(await fetchBuffer(row.image_url)));
    } catch (err) {
      failed.push(`${sku} (${err.message})`);
    }
  }

  const counts = { ims: 0, fallback: 0, missing: 0 };
  const missing = [];
  for (const p of products.filter(inBook)) {
    const { source } = await resolvePhoto(p.sku, { cacheDir, products });
    counts[source]++;
    if (source === 'missing') missing.push(`${p.sku} ${p.name}`);
  }
  console.log(`ims: ${counts.ims}, fallback: ${counts.fallback}, missing: ${counts.missing}`);
  for (const m of missing) console.log(`missing: ${m}`);
  for (const f of failed) console.log(`download failed: ${f}`);
  return counts;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--fetch')) {
    fetchAll().catch(err => { console.error(`fetch failed: ${err.message}`); process.exit(1); });
  } else {
    console.error('usage: node catalogue/book/photos.mjs --fetch');
    process.exit(2);
  }
}
