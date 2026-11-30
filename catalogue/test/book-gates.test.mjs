import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { assertFinal, assertFamiliesResolve, scanForbidden } from '../book/gates.mjs';
import { readJson } from '../book/data.mjs';

// Built from fragments so this repo never contains the forbidden word.
const WORD = ['you', 'tomatic'].join('');
const bookWith = pending => ({ families: [], products: new Map(), facts: {}, pending });

test('assertFinal throws and names every pending row', () => {
  const book = bookWith([{ sku: '12', field: 'load' }, { sku: '*', field: 'warranty' }]);
  assert.throws(() => assertFinal(book), err => err.message === 'Pending facts: 12:load, *:warranty');
});

test('assertFinal passes when nothing is pending', () => {
  assert.doesNotThrow(() => assertFinal(bookWith([]), { finishes: { tac: { status: 'confirmed' } } }));
  assert.doesNotThrow(() => assertFinal(bookWith([])));
});

test('assertFinal also fails on pending finishes, named finishes:<family>', () => {
  const finishes = { tac: { status: 'pending' }, toq: { status: 'confirmed' }, lume: { status: 'pending' } };
  assert.throws(() => assertFinal(bookWith([{ sku: '12', field: 'load' }]), { finishes }),
    err => err.message === 'Pending facts: 12:load, finishes:tac, finishes:lume');
});

test('assertFamiliesResolve passes on the real files', async () => {
  const families = await readJson(new URL('../book/families.json', import.meta.url));
  const products = await readJson(new URL('../../products.json', import.meta.url));
  assert.doesNotThrow(() => assertFamiliesResolve(families, products));
});

test('assertFamiliesResolve lists every unresolved name', () => {
  const products = [{ name: 'TAC 1', enabled: true }, { name: 'TAC 2', enabled: false }];
  const families = [{ id: 'tac', hero: 'TAC 1', groups: [{ kind: 'family', products: ['TAC 1', 'TAC 2', 'Bogus 9'] }] }];
  assert.throws(() => assertFamiliesResolve(families, products),
    err => /TAC 2/.test(err.message) && /Bogus 9/.test(err.message) && !/TAC 1[^\d]/.test(err.message.replace('TAC 1,', '')));
});

test('scanForbidden finds nothing in catalogue/ (tests included) or docs/superpowers/', async () => {
  assert.deepEqual(await scanForbidden([new URL('..', import.meta.url).pathname], { hosts: false }), []);
  const docs = new URL('../../docs/superpowers', import.meta.url).pathname;
  if (existsSync(docs)) assert.deepEqual(await scanForbidden([docs], { hosts: false, supplierOnly: true }), []);
  // the book itself is also held to the host allowlist
  assert.deepEqual(await scanForbidden([new URL('../book', import.meta.url).pathname]), []);
});

test('scanForbidden catches forbidden content and foreign hosts', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'gates-'));
  try {
    const bad = join(dir, 'bad.txt');
    const ok = join(dir, 'ok.txt');
    await writeFile(bad, `Made by ${WORD}. ${['dealer', 'price'].join('_')} 5. {"D${'P'}": 1} see https://example.com/x`);
    await writeFile(ok, 'https://smartify.in/a https://wa.me/91 https://fonts.gstatic.com/s https://catalog.smartify.in');
    const hits = await scanForbidden([bad, ok]);
    assert.ok(hits.every(h => h.path === bad));
    assert.equal(hits.length, 4);
    // binary files are skipped, not read as text
    const png = join(dir, 'pic.png');
    await writeFile(png, `${WORD}`);
    assert.deepEqual(await scanForbidden([png]), []);
    assert.deepEqual(await scanForbidden([dir]).then(h => h.filter(x => x.path === png)), []);
    assert.ok(hits.some(h => new RegExp(WORD, 'i').test(h.match)));
    assert.ok(hits.some(h => h.match.includes('example.com')));
  } finally { await rm(dir, { recursive: true }); }
});
