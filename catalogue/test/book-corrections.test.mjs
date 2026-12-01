// Owner corrections of 2026-12-01: what these pages must and must not say.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const json = async rel => JSON.parse(await readFile(new URL(rel, root), 'utf8'));
const products = await json('products.json');
const facts = await json('catalogue/book/facts.json');
const byName = name => products.find(p => p.name === name);
const fact = (name, field) => facts.find(f => f.sku === byName(name).sku && f.field === field);

test('TAC F is a non-smart fan regulator', () => {
  const p = byName('TAC F');
  assert.equal(p.protocol, '');
  assert.deepEqual(p.assistants, []);
  assert.equal(p.dependencies, '');
  assert.doesNotMatch(JSON.stringify([p.description, p.specs]), /Zigbee|from anywhere/);
});

test('TAC boxes, neutral wire, TAC K depth and TAC 6+ side by side', () => {
  for (const p of products.filter(x => x.name.startsWith('TAC ') && x.name !== 'TAC SS')) {
    assert.match(fact(p.name, 'box').value, /86 mm, 2M or 2\/3\/4-gang GI box/, p.name);
    assert.equal(fact(p.name, 'neutral').value, 'Needed', p.name);
  }
  assert.match(fact('TAC 6+', 'box').value, /3 inches/);
  assert.match(fact('TAC 6+', 'side_by_side').value, /MM1102\/1103\/1104.*anodized frame/);
  assert.equal(fact('TAC K', 'plate').value, '86 × 86 × 25.4 mm (knob 16 mm)');
});

test('Core VRV connects to the VRF communication port, not by LAN', () => {
  const p = byName('Core VRV');
  assert.match(p.specs.installation, /VRF communication port \(X, Y\)/);
  assert.doesNotMatch(JSON.stringify([p.description, p.specs]), /LAN/);
});
