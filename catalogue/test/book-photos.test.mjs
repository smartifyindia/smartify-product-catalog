import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { cropToAlpha, resolvePhoto, apiKey } from '../book/photos.mjs';

const products = [{ sku: 'A1', slug: 'thing' }];

test('cropToAlpha trims transparent padding and caps size', async () => {
  const fixture = await sharp({ create: { width: 400, height: 400, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: await sharp({ create: { width: 100, height: 60, channels: 4, background: { r: 200, g: 30, b: 30, alpha: 1 } } }).png().toBuffer(), left: 150, top: 170 }])
    .png().toBuffer();
  const meta = await sharp(await cropToAlpha(fixture)).metadata();
  assert.equal(meta.format, 'png');
  assert.equal(meta.width, 100);
  assert.equal(meta.height, 60);

  const big = await sharp({ create: { width: 3000, height: 1000, channels: 4, background: { r: 1, g: 2, b: 3, alpha: 1 } } }).png().toBuffer();
  assert.equal((await sharp(await cropToAlpha(big)).metadata()).width, 2400);
});

test('resolvePhoto returns missing for unknown sku and never throws', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'photos-'));
  try {
    assert.deepEqual(await resolvePhoto('nope', { cacheDir: dir, fallbackDir: dir, products }), { path: null, source: 'missing' });
    assert.equal((await resolvePhoto(undefined, { cacheDir: '/does/not/exist', fallbackDir: '/does/not/exist', products })).source, 'missing');
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('resolvePhoto prefers the cache over the fallback', async () => {
  const cache = await mkdtemp(join(tmpdir(), 'cache-'));
  const fallback = await mkdtemp(join(tmpdir(), 'fallback-'));
  try {
    await writeFile(join(fallback, 'thing.webp'), 'x');
    assert.equal((await resolvePhoto('A1', { cacheDir: cache, fallbackDir: fallback, products })).source, 'fallback');
    await writeFile(join(cache, 'A1.png'), 'x');
    assert.deepEqual(await resolvePhoto('A1', { cacheDir: cache, fallbackDir: fallback, products }), { path: join(cache, 'A1.png'), source: 'ims' });
  } finally {
    await rm(cache, { recursive: true, force: true });
    await rm(fallback, { recursive: true, force: true });
  }
});

test('apiKey failures never expose the parameter name or the secret', async () => {
  const param = '/some/secret/param-name';
  const secret = 'sk-live-abc123';
  const failing = async () => { throw new Error(`Command failed: aws ssm get-parameter --name ${param}`); };
  await assert.rejects(apiKey(param, failing), err => err.message === 'Could not read the inventory key from SSM');
  const malformed = async () => ({ stdout: `{"apiKey":"${secret}"` });
  await assert.rejects(apiKey(param, malformed), err => err.message === 'Inventory key is not valid JSON' && !err.message.includes(secret));
  assert.equal(await apiKey(param, async () => ({ stdout: `{"apiKey":"${secret}"}\n` })), secret);
});
