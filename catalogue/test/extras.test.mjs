import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { extraPage, validateExtra } from '../scripts/extras.mjs';
import { pathForPage } from '../public/viewer-math.mjs';

const manifest = JSON.parse(readFileSync(new URL('../manifest.json', import.meta.url)));
const template = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const dorset = manifest.extras.find(e => e.slug === 'dorset');

test('the Dorset record is valid and matches the committed PDF', () => {
  validateExtra(dorset);
  const data = readFileSync(new URL(`../${dorset.source}`, import.meta.url));
  assert.equal(data.length, dorset.bytes);
  assert.equal(createHash('sha256').update(data).digest('hex'), dorset.sha256);
});

test('/dorset has its own viewer, link preview and single download', () => {
  const html = extraPage(template, dorset);
  assert.match(html, /<title>Dorset digital locks \| Smartify<\/title>/);
  assert.match(html, /property="og:url" content="https:\/\/catalog\.smartify\.in\/dorset"/);
  assert.match(html, /data-base="\/dorset"/);
  assert.ok(html.includes(`/files/${dorset.sha256}/Dorset-Digital-Locks.pdf`));
  assert.equal(html.includes('SmartifyB2C'), false, 'no link to the Smartify catalogue PDFs');
  assert.equal(html.includes('{{'), false);
  assert.equal((html.match(/class="save-option/g) ?? []).length, 1);
});

test('page links stay under the page address; the catalogue root is unchanged', () => {
  assert.equal(pathForPage(0, [], '/dorset'), '/dorset');
  assert.equal(pathForPage(3, [], '/dorset'), '/dorset#page=4');
  assert.equal(pathForPage(0, []), '/');
  assert.equal(pathForPage(3, []), '/#page=4');
});

test('reserved or odd addresses are refused', () => {
  for (const slug of ['p', 'files', 'index', 'brochure', 'technical', 'editions', 'Dorset', 'a/b', '']) assert.throws(() => validateExtra({ ...dorset, slug }), /Invalid page address/);
});

test('/onetouch is the same viewer inside a Smartify header, with its own address and no other page changed', () => {
  const extra = manifest.extras.find(e => e.slug === 'onetouch');
  validateExtra(extra);
  const data = readFileSync(new URL(`../${extra.source}`, import.meta.url));
  assert.equal(createHash('sha256').update(data).digest('hex'), extra.sha256);
  const html = extraPage(template, extra);
  assert.match(html, /class="brandbar"/);
  assert.match(html, /onetouch-logo\.png" alt="OneTouch"><span aria-hidden="true">×<\/span>/);
  assert.match(html, /<title>OneTouch × Smartify catalogue \| Smartify<\/title>/);
  assert.match(html, /wa\.me\/917949121212\?text=[^"]*Ref%3A%20ONETOUCH/);
  assert.match(html, /data-base="\/onetouch"/);
  assert.equal(extraPage(template, dorset).includes('brandbar'), false);
});
