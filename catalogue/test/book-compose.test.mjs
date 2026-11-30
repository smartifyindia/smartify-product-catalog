import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm, readFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { composite, loadRooms } from '../book/compose.mjs';

const ROOMS = join(dirname(fileURLToPath(import.meta.url)), '..', 'book', 'assets', 'rooms');

async function fixtures() {
  const dir = await mkdtemp(join(tmpdir(), 'compose-'));
  const room = join(dir, 'room.jpg');
  const product = join(dir, 'product.png');
  await sharp({ create: { width: 800, height: 450, channels: 3, background: '#e8e2d8' } }).jpeg().toFile(room);
  await sharp({ create: { width: 200, height: 200, channels: 4, background: { r: 20, g: 20, b: 20, alpha: 1 } } }).png().toFile(product);
  return { dir, room, product };
}

test('composite keeps the room dimensions', async () => {
  const f = await fixtures();
  const out = await composite({ roomPath: f.room, productPath: f.product, box: { x: 500, y: 150, w: 100, h: 100 } });
  const m = await sharp(out).metadata();
  assert.equal(m.width, 800);
  assert.equal(m.height, 450);
  await rm(f.dir, { recursive: true });
});

test('composite puts the product pixels in the box and leaves far wall untouched', async () => {
  const f = await fixtures();
  const out = await composite({ roomPath: f.room, productPath: f.product, box: { x: 500, y: 150, w: 100, h: 100 } });
  const { data, info } = await sharp(out).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const px = (x, y) => Array.from(data.subarray((y * info.width + x) * 3, (y * info.width + x) * 3 + 3));
  assert.ok(px(550, 200)[0] < 60, 'product centre is dark');
  assert.ok(px(50, 50)[0] > 200, 'distant wall is untouched');
  await rm(f.dir, { recursive: true });
});

test('composite adds a soft shadow beside the product', async () => {
  const f = await fixtures();
  const out = await composite({ roomPath: f.room, productPath: f.product, box: { x: 500, y: 150, w: 100, h: 100 } });
  const { data, info } = await sharp(out).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const below = data[((254) * info.width + 550) * 3];
  assert.ok(below < 225, `shadow darkens the wall below the product (got ${below})`);
  await rm(f.dir, { recursive: true });
});

test('every manifest entry is generated and its file exists', async () => {
  const manifest = JSON.parse(await readFile(join(ROOMS, 'manifest.json'), 'utf8'));
  assert.ok(manifest.length >= 18);
  for (const e of manifest) {
    assert.equal(e.generated, true);
    assert.ok(e.prompt && (e.family || e.id), 'has prompt and id');
    assert.doesNotMatch(e.prompt, /three-quarter|mirrored/, 'plates are front-on');
    assert.ok(existsSync(join(ROOMS, e.file)), `${e.file} exists`);
  }
});

test('new plates: right size, under 450 KB, scale note and product image recorded', async () => {
  const manifest = JSON.parse(await readFile(join(ROOMS, 'manifest.json'), 'utf8'));
  const plates = manifest.filter(e => e.id);
  const ids = plates.map(e => e.id);
  for (const id of ['cover', 'living', 'bedroom', 'kitchen', 'oak', 'foyer', 'living-evening', 'bedroom-night',
    'toq-wall', 'dining', 'switchboard', 'hallway', 'cove-light', 'in-short', 'scene-movie', 'router-shelf',
    'scene-aware-motion', 'scene-aware-wave-pro', 'scene-aware-wave', 'scene-aware-contact', 'scene-aware-vibration', 'reach-open', 'lume-cv-dim', 'lume-rgb', 'lume-cct', 'stone-warm', 'oak-texture']) assert.ok(ids.includes(id), id);
  for (const e of plates) {
    assert.ok('productImage' in e && e.scale_note, `${e.id} records productImage and scale_note`);
    if (e.productImage) {
      if (typeof e.productImage === 'string') assert.ok(existsSync(join(ROOMS, '..', '..', '..', '..', e.productImage)), `${e.productImage} is a committed file`);
      else assert.ok(e.productImage.sku && e.productImage.source === 'inventory-cache', 'cache refs use sku + source');
    }
    if (e.detail) assert.ok(e.detail_crop && e.detail_crop.w > 0 && e.detail_crop.h > 0, `${e.id} records a detail_crop box`);
    const files = [[e.file, [e.width, e.height]], ...(e.half ? [[e.half, e.halfSize]] : []), ...(e.detail ? [[e.detail, e.detailSize]] : [])];
    for (const [f, [w, h]] of files) {
      const m = await sharp(join(ROOMS, f)).metadata();
      assert.equal(m.width, w, `${f} width`);
      assert.equal(m.height, h, `${f} height`);
      assert.ok((await stat(join(ROOMS, f))).size < 450_000, `${f} under 450 KB`);
    }
  }
});

test('loadRooms maps manifest families to template room objects', async () => {
  const rooms = await loadRooms(ROOMS);
  for (const k of ['foyer', 'in-short', 'switchboard']) assert.match(rooms[k].image, /^rooms\/.+\.jpg$/);
  assert.match(rooms['foyer'].image, /^rooms\/foyer\.jpg$/);
  assert.equal(rooms['foyer'].half, 'rooms/foyer-half.jpg');
  assert.equal(rooms['cover'].half, undefined);
});
