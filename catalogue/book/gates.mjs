import { readFile, readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { inBook } from './data.mjs';

const ALLOWED_HOSTS = [
  'smartify.in', 'catalog.smartify.in', 'business.smartify.in', 'wa.me',
  'fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.jsdelivr.net',
  'www.w3.org', // XML namespace URIs in the committed SVG logos; never fetched
];

// Final builds refuse to run while any fact, or any finishes entry, is still pending.
export function assertFinal(book, { finishes = {} } = {}) {
  const pending = book.pending.map(p => `${p.sku}:${p.field}`);
  for (const [family, entry] of Object.entries(finishes)) {
    if (entry?.status === 'pending') pending.push(`finishes:${family}`);
  }
  if (pending.length) throw new Error(`Pending facts: ${pending.join(', ')}`);
}

// Every product name in families.json must match an enabled product.
export function assertFamiliesResolve(families, products) {
  const enabled = new Set(products.filter(inBook).map(p => p.name));
  const missing = [];
  for (const f of families) {
    for (const name of [f.hero, ...f.groups.flatMap(g => g.products)]) {
      if (name && !enabled.has(name) && !missing.includes(name)) missing.push(name);
    }
  }
  if (missing.length) throw new Error(`Unresolved family products: ${missing.join(', ')}`);
}

async function expand(path) {
  if (!(await stat(path)).isDirectory()) return [path];
  const out = [];
  for (const entry of await readdir(path)) out.push(...(await expand(join(path, entry))));
  return out;
}

// Built from fragments so this file never contains the words it scans for.
const FORBIDDEN = [new RegExp(['you', 'tomatic'].join(''), 'gi'), new RegExp(['dealer', 'price'].join('_'), 'g'), new RegExp(`"${'D'}${'P'}"`, 'g')];

const BINARY = /\.(png|jpe?g|gif|webp|avif|ico|pdf|woff2?|ttf|otf|zip)$/i;

const hostAllowed = host => ALLOWED_HOSTS.some(h => host === h || host.endsWith(`.${h}`));

// `hosts: false` skips the host allowlist (for repo areas that legitimately call other services);
// `supplierOnly` checks just the supplier name (for older docs that discuss price fields).
export async function scanForbidden(paths, { hosts = true, supplierOnly = false } = {}) {
  const hits = [];
  for (const root of paths) {
    for (const path of await expand(root)) {
      if (BINARY.test(path)) continue;
      const text = await readFile(path, 'utf8');
      for (const re of supplierOnly ? FORBIDDEN.slice(0, 1) : FORBIDDEN) {
        for (const m of text.matchAll(re)) hits.push({ path, match: m[0] });
      }
      if (hosts) for (const m of text.matchAll(/https?:\/\/([^\s/"'<>)\]:?#]+)/gi)) {
        if (!hostAllowed(m[1].toLowerCase())) hits.push({ path, match: m[0] });
      }
    }
  }
  return hits;
}
