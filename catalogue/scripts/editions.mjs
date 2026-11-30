// The committed web editions (catalogue/editions/, built locally by `npm run editions:build`): check them against their
// manifest and copy them into dist. They only ever add /brochure, /technical and /editions/*; nothing is overwritten.
import { copyFile, mkdir, readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { constants } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { verifyFile } from './guards.mjs';

export const EDITION_ROUTES = ['brochure', 'technical'];
const PDF_NAMES = { a: 'Smartify-Catalogue-2026-27-A.pdf', b: 'Smartify-Catalogue-2026-27-B.pdf', dealer: 'Smartify-Catalogue-2026-27-Dealer.pdf' };
const WEB_FILE = /^web\/(?:(?:brochure|technical)\.html|assets\/(?:css|js|img|fonts|og)\/[a-z0-9-]+\.(?:css|js|webp|svg|png|jpg|woff2))$/;
const HEX = /^[a-f0-9]{64}$/;

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(path)));
    else if (entry.name !== '.DS_Store') out.push(path);
  }
  return out;
}

/** The published path of a web file: web/brochure.html -> brochure.html, web/assets/x -> editions/x. */
export const publishedPath = rel => (rel.startsWith('web/assets/') ? `editions/${rel.slice(11)}` : rel.slice(4));
export const pdfUrl = item => `/files/${item.sha256}/${item.filename}`;

/** Verify the manifest, every file's checksum, no stray or missing files, and every reference in the pages and CSS. */
export async function verifyEditions(dir) {
  const manifest = JSON.parse(await readFile(join(dir, 'manifest.json')));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(manifest.version)) throw new Error('Invalid editions manifest');
  for (const [key, filename] of Object.entries(PDF_NAMES)) {
    const item = manifest.pdfs?.[key];
    if (!item || item.filename !== filename || item.source !== `pdf/${filename}` || !HEX.test(item.sha256) || !Number.isSafeInteger(item.bytes) || item.bytes < 1) throw new Error(`Invalid edition PDF record: ${key}`);
    await verifyFile(join(dir, item.source), item);
  }
  const listed = Object.keys(manifest.files ?? {});
  for (const rel of listed) {
    if (!WEB_FILE.test(rel)) throw new Error(`Unexpected edition file name: ${rel}`);
    const data = await readFile(join(dir, rel)).catch(() => { throw new Error(`Missing edition file: ${rel}`); });
    const { sha256, bytes } = manifest.files[rel];
    if (data.length !== bytes || createHash('sha256').update(data).digest('hex') !== sha256) throw new Error(`Edition checksum mismatch: ${rel}`);
  }
  const present = (await walk(join(dir, 'web'))).map(p => relative(dir, p).split(sep).join('/'));
  const stray = present.filter(rel => !listed.includes(rel));
  if (stray.length) throw new Error(`Files not in the editions manifest: ${stray.join(', ')}`);

  const published = new Set(listed.map(rel => `/${publishedPath(rel)}`));
  const pdfs = new Set(Object.values(manifest.pdfs).map(pdfUrl));
  for (const route of EDITION_ROUTES) {
    if (!listed.includes(`web/${route}.html`)) throw new Error(`Missing edition page: ${route}`);
  }
  for (const rel of listed.filter(r => /\.(html|css)$/.test(r))) {
    const text = await readFile(join(dir, rel), 'utf8');
    for (const [ref] of text.matchAll(/\/editions\/[A-Za-z0-9_./-]+/g)) if (!published.has(ref)) throw new Error(`${rel} points at a missing file: ${ref}`);
    for (const [ref] of text.matchAll(/\/files\/[A-Za-z0-9_./-]+\.pdf/g)) if (!pdfs.has(ref)) throw new Error(`${rel} points at an unknown PDF: ${ref}`);
  }
  return manifest;
}

/** Copy the verified web files into the built site. Fails rather than replace anything already there. */
export async function copyEditions(dir, out) {
  const manifest = await verifyEditions(dir);
  for (const rel of Object.keys(manifest.files)) {
    const target = join(out, publishedPath(rel));
    await mkdir(dirname(target), { recursive: true });
    await copyFile(join(dir, rel), target, constants.COPYFILE_EXCL);
  }
  return manifest;
}
