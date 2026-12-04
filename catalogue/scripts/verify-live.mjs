import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

const origin = 'https://catalog.smartify.in';
const release = JSON.parse(await readFile(new URL('../dist/release.json', import.meta.url)));
const expected = process.env.GITHUB_SHA;
if (!expected || release.commit !== expected) throw new Error('Expected workflow revision is required');
// Cloudflare's bot checks answer the bare `node` User-Agent from CI with 403, so identify the check.
const agent = 'Mozilla/5.0 (compatible; SmartifyCatalogueVerify/1.0; +https://github.com/smartifyindia/smartify-product-catalog)';
const get = (path, options = {}) => fetch(`${origin}${path}`, { ...options, headers: { 'User-Agent': agent, ...options.headers }, signal: AbortSignal.timeout(180000) });
let ready = false, last = 'no response';
for (let attempt = 0; attempt < 30; attempt++) {
  try {
    // A fresh query per attempt: the edge caches release.json by URL, so a stale answer would otherwise stick.
    const r = await get(`/release.json?revision=${expected}&attempt=${attempt}-${Date.now()}`, { headers: { 'Cache-Control': 'no-cache' } });
    const body = r.ok ? await r.json() : null;
    const detail = r.ok ? '' : `, server ${r.headers.get('server')}, mitigated ${r.headers.get('cf-mitigated')}, body ${(await r.text()).slice(0, 120).replace(/\s+/g, ' ')}`;
    last = `HTTP ${r.status}, cache ${r.headers.get('cf-cache-status')}, ray ${r.headers.get('cf-ray')}, commit ${body?.commit}${detail}`;
    if (body?.commit === expected) { ready = true; break; }
  } catch (error) { last = `fetch failed: ${error.cause?.code || error.message}`; /* DNS/certificate propagation can be briefly delayed on the first release. */ }
  if (attempt % 5 === 0) console.log(`Waiting for ${expected.slice(0, 7)}: ${last}`);
  await new Promise(resolve => setTimeout(resolve, 10000));
}
if (!ready) throw new Error(`Live revision did not become ready (last answer: ${last}). Inspect CI/Cloudflare; do not deploy manually.`);
// The bare domain is no longer a page: it sends everyone to the brochure (a temporary redirect).
const landing = await get('/', { redirect: 'manual' });
if (landing.status !== 302 || landing.headers.get('Location') !== `${origin}/brochure`) throw new Error(`Root does not redirect to /brochure (HTTP ${landing.status}, ${landing.headers.get('Location')})`);
// The viewer still runs under every /p/<name> link, so one of those pages carries the viewer's PDF links.
const { pages } = JSON.parse(await readFile(new URL('../dist/pages.json', import.meta.url)));
const sample = pages.find(entry => entry.slug === 'convergia') || pages[0];
const linked = await get(`/p/${sample.slug}`);
const linkedHtml = await linked.text();
if (!linked.ok || !linked.headers.get('Content-Type')?.includes('text/html')) throw new Error('Viewer page not available');
const html = linkedHtml;
const documents = Object.values(release.files).map(item => ({ item, page: html }));
for (const extra of release.extras ?? []) {
  const r = await get(`/${extra.slug}`);
  const page = await r.text();
  if (!r.ok || !page.includes(`property="og:url" content="${origin}/${extra.slug}"`)) throw new Error(`Page /${extra.slug} is not available`);
  documents.push({ item: extra, page });
}
// Cloudflare adds its own scripts to HTML (bot checks and the like) that differ on every request, so two copies of a
// page are never byte-identical. Compare what the build put there: the title, share tags and file references.
const fingerprint = html => [...html.matchAll(/<title>[^<]*<\/title>|property="og:[a-z:]+" content="[^"]*"|\/(?:files|editions)\/[A-Za-z0-9/_.-]+/g)].map(m => m[0]).join('\n');
// The web editions: both addresses, with and without the trailing slash, their preview image, an asset and their PDFs.
const { pdfs } = release.editions;
for (const [route, keys] of [['brochure', ['a', 'b']], ['technical', ['dealer']]]) {
  const r = await get(`/${route}`, { redirect: 'manual' });
  const page = await r.text();
  if (r.status !== 200 || !r.headers.get('Content-Type')?.includes('text/html') || !page.includes(`property="og:url" content="${origin}/${route}"`)) throw new Error(`Page /${route} is not available`);
  const slashed = await get(`/${route}/`, { redirect: 'manual' });
  if (slashed.status !== 200 || fingerprint(await slashed.text()) !== fingerprint(page)) throw new Error(`Page /${route}/ does not match /${route}`);
  const og = page.match(/property="og:image" content="([^"]+)"/)?.[1];
  const image = og && await get(og.slice(origin.length));
  if (!image?.ok || image.headers.get('Content-Type') !== 'image/jpeg' || (await image.arrayBuffer()).byteLength < 5000) throw new Error(`Preview image of /${route} is not a JPEG`);
  for (const [ref] of page.matchAll(/\/editions\/(?:css|js)\/[a-z0-9-]+\.(?:css|js)/g)) {
    const asset = await get(ref);
    if (!asset.ok || !asset.headers.get('Cache-Control')?.includes('immutable')) throw new Error(`Edition asset ${ref} is not available`);
    await asset.arrayBuffer();
  }
  for (const key of keys) documents.push({ item: pdfs[key], page });
  console.log(`Verified live page /${route}`);
}
for (const { item, page } of documents) {
  const path = `/files/${item.sha256}/${item.filename}`;
  if (!page.includes(path)) throw new Error(`Page missing ${item.filename}`);
  const head = await get(path, { method: 'HEAD' });
  if (head.status !== 200 || head.headers.get('Content-Type') !== 'application/pdf' || Number(head.headers.get('Content-Length')) !== item.bytes) throw new Error('Live PDF metadata mismatch');
  const partial = await get(path, { headers: { Range: 'bytes=0-4' } });
  if (partial.status !== 206 || partial.headers.get('Content-Range') !== `bytes 0-4/${item.bytes}` || await partial.text() !== '%PDF-') throw new Error('Live PDF byte-range check failed');
  const download = await get(`${path}?download=1`, { method: 'HEAD' });
  if (download.status !== 200 || !download.headers.get('Content-Disposition')?.startsWith('attachment;')) throw new Error('Download response is not an attachment');
  const r = await get(path);
  if (r.status !== 200) throw new Error('Live PDF download failed');
  const hash = createHash('sha256'); let bytes = 0;
  for await (const chunk of r.body) { hash.update(chunk); bytes += chunk.length; }
  if (bytes !== item.bytes || hash.digest('hex') !== item.sha256) throw new Error('Live PDF checksum mismatch');
  console.log(`Verified live ${item.filename}: ${bytes} bytes`);
}
// A page link must be its own HTML page whose preview image is that page, since WhatsApp never runs the viewer.
if (!linkedHtml.includes(`property="og:image" content="https://catalog.smartify.in/previews/${sample.slug}.jpg"`)) throw new Error(`Page link /p/${sample.slug} is missing its own preview tags`);
const preview = await get(`/previews/${sample.slug}.jpg`);
if (!preview.ok || preview.headers.get('Content-Type') !== 'image/jpeg' || (await preview.arrayBuffer()).byteLength < 5000) throw new Error('Page preview image is not a JPEG');
console.log(`Verified live page link /p/${sample.slug}`);
console.log(`Verified live catalogue revision ${expected}`);
