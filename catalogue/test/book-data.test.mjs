import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadBook, readJson } from '../book/data.mjs';

const mk = (sku, name, extra = {}) => ({
  sku, name, slug: name.toLowerCase().replace(/\W+/g, '-'), enabled: true,
  description: { consumer: 'One touch. The right response.\n\nMore copy. Even more.' },
  specs: { channels: '2', max_switching_capacity: '10A per channel' },
  pricing: { srp_inr: 1000 }, ...extra,
});
const families = [
  { id: 'tac', name: 'TAC', line: 'Tactile switches', hero: 'TAC 1', groups: [{ kind: 'family', products: ['TAC 1', 'TAC 2'] }] },
  { id: 'toq', name: 'TOQ', line: 'Glass touch panels', hero: 'TOQ 10T', groups: [{ kind: 'flagship', products: ['TOQ 10T'] }] },
];
const finishes = { tac: { status: 'pending', finishes: [{ name: 'White', image: null }] } };
const base = () => [mk('1', 'TAC 1'), mk('2', 'TAC 2'), mk('3', 'TOQ 10T')];

test('groups products into families in the fixed order', async () => {
  const book = loadBook({ products: base(), families, finishes, facts: [] });
  assert.deepEqual(book.families.map(f => f.id), ['tac', 'toq']);
  assert.equal(book.families[0].opener.heroSku, '1');
  assert.deepEqual(book.families[0].groups, [{ kind: 'family', skus: ['1', '2'] }]);
  assert.equal(book.products.get('1').family, 'tac');
  assert.equal(book.products.get('1').headline, 'One touch. The right response.');
  assert.equal(book.products.get('1').sentence, 'More copy.');
  assert.equal(book.products.get('1').photo, null);
  const real = await readJson(new URL('../book/families.json', import.meta.url));
  assert.deepEqual(real.map(f => f.id), ['tac', 'toq', 'interface', 'layer', 'aware', 'core', 'lume', 'reach']);
});

test('leaves out disabled products', () => {
  const products = [...base(), mk('4', 'TAC 3', { enabled: false })];
  const f = [{ ...families[0], groups: [{ kind: 'family', products: ['TAC 1', 'TAC 2', 'TAC 3'] }] }, families[1]];
  const book = loadBook({ products, families: f, finishes, facts: [] });
  assert.equal(book.products.has('4'), false);
  assert.deepEqual(book.families[0].groups[0].skus, ['1', '2']);
});

test('pending fact overrides data and is listed', () => {
  const facts = [{ sku: '2', field: 'load', value: 'Confirming', status: 'pending' }];
  const book = loadBook({ products: base(), families, finishes, facts });
  const row = book.products.get('2').specs.find(r => r.label === 'Load');
  assert.deepEqual(row, { label: 'Load', value: 'Confirming', status: 'pending' });
  assert.deepEqual(book.pending, [{ sku: '2', field: 'load' }]);
  assert.equal(book.products.get('1').specs.find(r => r.label === 'Load').status, 'data');
});

test('confirmed fact overrides data; book-wide facts do not become product rows', () => {
  const facts = [
    { sku: '1', field: 'load', value: '40A', status: 'confirmed' },
    { sku: '*', field: 'warranty', value: '5 years on devices', status: 'confirmed' },
    { sku: '*', field: 'power_cut', value: 'Confirming', status: 'pending' },
  ];
  const book = loadBook({ products: base(), families, finishes, facts });
  assert.deepEqual(book.products.get('1').specs.find(r => r.label === 'Load'), { label: 'Load', value: '40A', status: 'confirmed' });
  assert.equal(book.products.get('1').specs.some(r => r.label === 'Warranty'), false);
  assert.equal(book.facts.warranty.value, '5 years on devices');
  assert.deepEqual(book.pending, [{ sku: '*', field: 'power_cut' }]);
});

test('price is null when srp is missing or 0', () => {
  const products = [mk('1', 'TAC 1', { pricing: {} }), mk('2', 'TAC 2', { pricing: { srp_inr: 0 } }), mk('3', 'TOQ 10T')];
  const book = loadBook({ products, families, finishes, facts: [] });
  assert.equal(book.products.get('1').price, null);
  assert.equal(book.products.get('2').price, null);
  assert.equal(book.products.get('3').price, 1000);
});

test('every enabled product belongs to exactly one group', async () => {
  const [products, fam, fin, facts] = await Promise.all(['../../products.json', '../book/families.json', '../book/finishes.json', '../book/facts.json']
    .map(p => readJson(new URL(p, import.meta.url))));
  const book = loadBook({ products, families: fam, finishes: fin, facts });
  const enabled = products.filter(p => p.enabled !== false).map(p => p.sku);
  const seen = book.families.flatMap(f => f.groups.flatMap(g => g.skus));
  assert.equal(new Set(seen).size, seen.length, 'a sku is in two groups');
  assert.deepEqual([...seen].sort(), [...enabled].sort());
  assert.deepEqual(['38617579105', '3861317782'].map(s => book.products.get(s).family), ['toq', 'tac']);
  assert.ok(book.pending.length > 0);
});

test('the real facts hold the Aware Motion photo as a pending gate', async () => {
  const [products, families, finishes, facts] = await Promise.all(
    ['../../products.json', '../book/families.json', '../book/finishes.json', '../book/facts.json'].map(f => readJson(new URL(f, import.meta.url))));
  const book = loadBook({ products, families, finishes, facts });
  const named = book.pending.map(p => `${p.sku}:${p.field}`);
  const motion = products.find(p => p.name === 'Aware Motion').sku;
  assert.ok(named.includes(`${motion}:photo_cleared`));
  // gate-only facts are never printed as a spec row
  assert.ok(!book.products.get(motion).specs.some(r => /photo/i.test(r.label)));
});

test('third-party hardware brands are stripped from printed spec values', async () => {
  const { stripBrands } = await import('../book/data.mjs');
  assert.equal(stripBrands('Pre-configured Intel NUC-based hardware appliance'), 'Pre-configured hardware appliance');
  const p = mk('9', 'Box', { specs: { installation: 'Pre-configured Intel NUC-based hardware appliance' } });
  const book = loadBook({ products: [p], families: [{ id: 'x', name: 'X', line: 'x', hero: 'Box', groups: [{ kind: 'family', products: ['Box'] }] }], facts: [] });
  assert.ok(!book.products.get('9').specs.some(r => /intel|nuc/i.test(r.value)));
});

test('size, detection range and angle, and battery are read from the spec summary; a fact overrides them', () => {
  const sensor = mk('20', 'Sensor', { specs: { summary: 'Battery: CR2450 (replaceable) | Detection Range: 8m | Detection Angle: 120° | Dimensions: ø52 × 46 mm' } });
  const module = mk('21', 'Module', { specs: { summary: 'Voltage: 90–250V AC | Dimensions (W × D × H): 39 × 39 × 18 mm' } });
  const book = loadBook({ products: [sensor, module], families: [], facts: [{ sku: '20', field: 'battery', value: 'Confirming', status: 'pending' }] });
  const rows = book.products.get('20').specs;
  assert.deepEqual(rows.find(r => r.label === 'Range'), { label: 'Range', value: '8m', status: 'data' });
  assert.deepEqual(rows.find(r => r.label === 'Angle'), { label: 'Angle', value: '120°', status: 'data' });
  assert.deepEqual(rows.find(r => r.label === 'Battery'), { label: 'Battery', value: 'Confirming', status: 'pending' });
  assert.equal(book.products.get('21').specs.find(r => r.label === 'Size').value, '39 × 39 × 18 mm');
  assert.equal(book.products.get('21').specs.some(r => r.label === 'Voltage'), false);
});
