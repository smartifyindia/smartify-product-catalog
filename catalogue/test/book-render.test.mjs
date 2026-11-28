import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdtemp, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { renderPdf } from '../book/render.mjs';

const hasChrome = existsSync('/Applications/Google Chrome.app') || existsSync('/usr/bin/google-chrome');
const skip = hasChrome ? false : 'Chrome is not installed';

const doc = pages => `<!doctype html><html><head><style>
@page{size:1600px 900px;margin:0} body{margin:0}
.page{position:relative;width:1600px;height:900px;overflow:hidden;break-after:page}
.page:last-child{break-after:auto}
</style></head><body>${pages.join('')}</body></html>`;

test('a two-page fixture renders to two pages with no overflow', { skip }, async () => {
  const out = join(await mkdtemp(join(tmpdir(), 'rt-')), 'a.pdf');
  const r = await renderPdf(doc(['<div class="page"><h1>One</h1></div>', '<div class="page"><h1>Two</h1></div>']), { outPath: out });
  assert.equal(r.pages, 2);
  assert.deepEqual(r.overflow, []);
  assert.ok((await stat(out)).size > 0);
});

test('an overflowing fixture reports exactly one overflow', { skip }, async () => {
  const tall = '<div class="page"><div class="body" style="height:100%;overflow:auto"><div style="height:2000px">tall</div></div></div>';
  const ok = '<div class="page"><p>fine</p></div>';
  const r = await renderPdf(doc([ok, tall]));
  assert.equal(r.overflow.length, 1);
  assert.equal(r.overflow[0].page, 2);
});

test('display heading glyph padding is not flagged', { skip }, async () => {
  const head = '<div class="page"><div class="head"><div class="label">Label</div><h2 class="display" style="font-size:80px;line-height:.98;margin:0">Heading</h2></div></div>';
  const r = await renderPdf(doc([head]));
  assert.deepEqual(r.overflow, []);
});

test('a clipped body paragraph is flagged', { skip }, async () => {
  const clipped = '<div class="page"><div class="head"><h2 class="display" style="font-size:80px;line-height:.5;margin:0">Heading</h2><p style="font-size:16px;width:200px;margin:0">' + 'Body text that wraps over many lines. '.repeat(20) + '</p></div></div>';
  const r = await renderPdf(doc([clipped.replace('class="head"', 'class="head" style="height:60px;overflow:hidden"')]));
  assert.equal(r.overflow.length, 1);
});

test('an element spilling past the page edge is flagged', { skip }, async () => {
  const spill = '<div class="page"><div style="position:absolute;top:850px;left:0;width:100px;height:200px"></div></div>';
  const r = await renderPdf(doc([spill]));
  assert.equal(r.overflow.length, 1);
});

test('shadow baking keeps the page count and writes a PDF', { skip }, async () => {
  const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
  const page = `<div class="page"><div class="shot" style="position:absolute;left:300px;top:200px;width:300px;height:300px"><img style="width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 20px 30px rgba(0,0,0,.3))" src="${png}"></div></div>`;
  const out = join(await mkdtemp(join(tmpdir(), 'rt-')), 'b.pdf');
  const r = await renderPdf(doc([page, '<div class="page"><p>two</p></div>']), { outPath: out, shadowScale: 1.5 });
  assert.equal(r.pages, 2);
  assert.ok((await stat(out)).size > 0);
});

test('fonts that fail to load are reported', { skip }, async () => {
  const bad = '<style>@font-face{font-family:Nope;src:url(assets/missing.woff2)}</style><div class="page" style="font-family:Nope">x</div>';
  const r = await renderPdf(doc([bad]));
  assert.ok(r.fonts.errors.length >= 1);
});

test('a refused build leaves no final-named PDF, and a good build writes both text-clean PDFs', { skip, timeout: 240000 }, async () => {
  const { buildVariant } = await import('../book/build-book.mjs');
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const { readFile, readdir } = await import('node:fs/promises');
  const quiet = { log: () => {} };
  // size refusal after the render: nothing may land in the out dir
  const refused = await mkdtemp(join(tmpdir(), 'rt-'));
  await assert.rejects(buildVariant('b', { outDir: refused, maxBytes: 1, ...quiet }), /over the/);
  assert.deepEqual(await readdir(refused), []);
  // --final refuses on pending facts before anything is written
  const finalDir = await mkdtemp(join(tmpdir(), 'rt-'));
  await assert.rejects(buildVariant('a', { outDir: finalDir, final: true, ...quiet }), /Pending facts:.*photo_cleared/);
  assert.deepEqual(await readdir(finalDir), []);
  // a draft build writes the PDF; its text has no third-party brand and fonts loaded
  const ok = await mkdtemp(join(tmpdir(), 'rt-'));
  const r = await buildVariant('b', { outDir: ok, ...quiet });
  assert.deepEqual(r.fontProblems, []);
  const doc = await getDocument({ data: new Uint8Array(await readFile(r.outPath)) }).promise;
  let text = '';
  for (let i = 1; i <= doc.numPages; i++) text += (await (await doc.getPage(i)).getTextContent()).items.map(x => x.str).join(' ');
  assert.ok(!/\bIntel\b|\bNUC\b/i.test(text));
  assert.ok(/Apple Home via Core Matter/.test(text));
});
