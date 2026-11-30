import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { verifyFile } from './guards.mjs';
import { fillTemplate, linkData, pageValues, rootValues, validateLinks } from './links.mjs';
import { extraPage, validateExtra } from './extras.mjs';
import { copyEditions, verifyEditions } from './editions.mjs';
import { renderPreviews } from './previews.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const manifest = JSON.parse(await readFile(join(root, 'manifest.json')));
if (!/^\d{4}-\d{2}-\d{2}$/.test(manifest.version) || !Number.isInteger(manifest.pages) || manifest.pages < 1) throw new Error('Invalid catalogue metadata');
for (const [variant, filename] of [['mobile', 'SmartifyB2C-mobile.pdf'], ['full', 'SmartifyB2C-full-quality.pdf']]) {
  const item = manifest.files[variant];
  if (item.filename !== filename || item.source !== `files/${filename}` || !/^[a-f0-9]{64}$/.test(item.sha256) || !Number.isSafeInteger(item.bytes) || item.bytes < 1) throw new Error('Invalid PDF manifest');
  await verifyFile(join(root, item.source), item);
}
const extras = manifest.extras ?? [];
for (const extra of extras) {
  validateExtra(extra);
  await verifyFile(join(root, extra.source), extra);
}
// The web editions of the books are committed artifacts; a bad or missing file fails the build before anything is written.
await verifyEditions(join(root, 'editions'));
const out = join(root, 'dist');
await rm(out, { recursive: true, force: true }); await mkdir(out, { recursive: true });
await cp(join(root, 'public'), out, { recursive: true });
// Self-host the pinned reader, including its fonts and image decoders.
const pdfjs = join(root, '../node_modules/pdfjs-dist');
const vendor = join(out, 'vendor/pdfjs');
await mkdir(vendor, { recursive: true });
for (const name of ['pdf.min.mjs', 'pdf.worker.min.mjs']) {
  await cp(join(pdfjs, 'legacy/build', name), join(vendor, name));
}
for (const name of ['cmaps', 'standard_fonts', 'wasm', 'iccs', 'LICENSE']) {
  await cp(join(pdfjs, name), join(vendor, name), { recursive: true });
}
await cp(join(pdfjs, 'web/pdf_viewer.css'), join(vendor, 'pdf_viewer.css'));
const links = validateLinks(JSON.parse(await readFile(join(root, 'pages.json'))), manifest);
const tokens = { VERSION: manifest.version, DATE: new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${manifest.version}T00:00:00Z`)), PAGES: String(manifest.pages), LINKS: JSON.stringify(linkData(links)) };
for (const [variant, prefix] of [['mobile', 'MOBILE'], ['full', 'FULL']]) {
  const item = manifest.files[variant];
  tokens[`${prefix}_URL`] = `/files/${item.sha256}/${item.filename}`;
  tokens[`${prefix}_SIZE`] = (item.bytes / 1e6).toFixed(1);
}
// One HTML file per page link, so crawlers that never run JavaScript (WhatsApp) read that page's own tags.
const template = await readFile(join(out, 'index.html'), 'utf8');
await writeFile(join(out, 'index.html'), fillTemplate(template, { ...tokens, ...rootValues(manifest) }));
await mkdir(join(out, 'p'), { recursive: true });
for (const entry of links) await writeFile(join(out, 'p', `${entry.slug}.html`), fillTemplate(template, { ...tokens, ...pageValues(entry) }));
await renderPreviews({ pdfPath: join(root, manifest.files.mobile.source), pdfjsDir: pdfjs, entries: links, outDir: join(out, 'previews') });
await cp(join(root, 'pages.json'), join(out, 'pages.json'));
// Single-document pages (a brand's price list, say): the same viewer at its own address.
for (const extra of extras) {
  await writeFile(join(out, `${extra.slug}.html`), extraPage(template, extra));
  await renderPreviews({ pdfPath: join(root, extra.source), pdfjsDir: pdfjs, entries: [{ page: 1, slug: extra.slug }], outDir: join(out, 'previews') });
}
// /brochure, /technical and /editions/*: added beside the current catalogue, never over it.
const editions = await copyEditions(join(root, 'editions'), out);
const commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
await writeFile(join(out, 'release.json'), JSON.stringify({ commit, version: manifest.version, files: manifest.files, extras, editions: { version: editions.version, pdfs: editions.pdfs } }, null, 2) + '\n');
console.log(`Catalogue built for ${commit}; PDF checksums verified; editions ${editions.version} added. PDFs remain outside static assets.`);
