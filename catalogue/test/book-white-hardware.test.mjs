// Products in a room are generated with a look-alike of the product already in the scene (never a pasted render), and
// our real render sits below the scene on a light band with the name and where it goes (owner, 2026-11-29). Lume and
// Layer lead with what they do in a room, with the render or the exploded view on the same band (Layer:
// book-layer.test.mjs). White casings elsewhere in the book (range pages, contents) still sit on a warm material.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { loadBook, readJson } from '../book/data.mjs';
import { loadRooms } from '../book/compose.mjs';
import { bookHtml } from '../book/templates.mjs';
import { SCENE, OUTCOME } from '../book/product-copy.mjs';

const root = new URL('../../', import.meta.url);
const ROOMS = fileURLToPath(new URL('catalogue/book/assets/rooms', root));
const book = async () => loadBook({
  products: await readJson(new URL('products.json', root)),
  families: await readJson(new URL('catalogue/book/families.json', root)),
  finishes: await readJson(new URL('catalogue/book/finishes.json', root)),
  facts: await readJson(new URL('catalogue/book/facts.json', root)),
});
const html = async () => bookHtml(await book(), { variant: 'b', draft: true, rooms: await loadRooms(ROOMS), finishes: await readJson(new URL('catalogue/book/finishes.json', root)) });
const pages = h => h.split('<section class="page').slice(1);
const productPage = (h, name) => pages(h).find(x => x.startsWith(' product ') && x.includes(`<h2 class="pp-name">${name.replace(/&/g, '&amp;')}</h2>`));
const manifest = () => JSON.parse(readFileSync(join(ROOMS, 'manifest.json'), 'utf8'));

test('every scene product: Aware, Core, Reach and Interface each have a scene', () => {
  for (const name of ['Aware Motion', 'Aware Wave', 'Aware Wave Pro', 'Aware Contact', 'Aware Vibration', 'Core LAN', 'Core Matter', 'Convergia',
    'Core VRV', 'Core DALI', 'Reach IR', 'Reach IR+', 'Reach IR Pro', 'Interface 10', 'Interface 4', 'Interface Scene']) assert.ok(SCENE[name], name);
});

test('each scene page shows the generated scene, then the real render on a light band with its name and placement', async () => {
  const h = await html();
  for (const [name, { room, caption, dark }] of Object.entries(SCENE)) {
    const p = productPage(h, name);
    assert.ok(p, name);
    assert.match(p, /^ product fam-\w+(?: small)? scene"/, name);
    assert.ok(p.includes(`<div class="pp-scene"><img class="pp-photo" src="assets/rooms/${room}.jpg"`), `${name} scene`);
    assert.ok(p.includes(`<div class="pp-band${dark ? ' white' : ''}"><div class="pb-art"><div class="shot pb-shot">`), `${name} real render on the band`);
    assert.ok(p.includes(`<div class="pb-cap"><b>${name.replace(/&/g, '&amp;')}</b><span>${caption}</span></div>`), `${name} name and caption`);
    // No rings, pasted-product insets or close-up crops any more.
    assert.equal(/pp-ring|pp-inset|pp-device|-detail\.jpg|pp-stage|class="mat /.test(p), false, `${name} has no ring, inset, detail or material`);
    assert.match(p, /<div class="pp-lists">[\s\S]*Good for[\s\S]*You need/, `${name} keeps the right column`);
  }
  assert.ok(productPage(h, 'Reach IR Pro').includes('On the wall below the AC, about 150 cm up'));
});

const LOOK = 'generated look-alike; real render shown below';
const REAL = 'real render matched into the generated scene (hybrid); real render also shown below';
// Front-on wall devices with screens, and every product whose drawn look-alike differed from ours, show our real
// render in the scene (Task 9e): the hybrid. The rest are close look-alikes.
const HYBRID = ['Interface 10', 'Interface 4', 'Interface Scene', 'Reach IR', 'Reach IR Pro', 'Aware Motion', 'Aware Vibration', 'Core Matter', 'Core VRV', 'Core DALI'];

test('scene plates: our real render in the scene where the look-alike differed; the rest recorded as look-alikes', () => {
  const man = new Map(manifest().map(e => [e.id, e]));
  for (const [name, { room }] of Object.entries(SCENE)) {
    const e = man.get(room);
    assert.ok(e, room);
    assert.equal(e.generated, true, room);
    assert.ok(e.prompt.length > 100 && /unbranded/i.test(e.prompt) && /no logos/i.test(e.prompt), `${room}: prompt asks for plain, unbranded, no logos`);
    if (HYBRID.includes(name)) {
      assert.equal(e.product_in_scene, REAL, `${name} is our real product in the scene`);
      assert.ok(e.productImage, `${name} records the render used`);
    } else {
      assert.equal(e.product_in_scene, LOOK, room);
      assert.equal(e.productImage, null, room);
    }
  }
  for (const id of ['dining', 'router-shelf', 'scene-movie']) assert.equal(man.get(id).product_in_scene, REAL, `${id}: real render in the scene`);
  assert.equal(man.get('reach-open').product_in_scene, LOOK);
  assert.equal(man.get('in-short').product_in_scene, 'no product');
  assert.equal(man.get('scene-movie').productImage, 'images/TAC 6 Scene Switch - Grey.png');
});

test('cleaned renders: Wave Pro without its orange clips, Aware Motion without its top face', async () => {
  const sharp = (await import('sharp')).default;
  const dir = fileURLToPath(new URL('catalogue/book/assets/renders/', root));
  const { data, info } = await sharp(join(dir, '38678738240.png')).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let orange = 0;
  for (let i = 0; i < data.length; i += 4) if (data[i + 3] > 128 && data[i] > 190 && data[i + 1] < 160 && data[i + 2] < 130) orange++;
  assert.ok(orange < info.width * info.height * 0.0005, `Wave Pro has ${orange} orange pixels`);
  const m = await sharp(join(dir, '38687599521.png')).metadata();
  assert.ok(m.height / m.width < 501 / 404 - 0.1, 'Aware Motion is cropped below its top face');
  const build = readFileSync(fileURLToPath(new URL('catalogue/book/build-book.mjs', root)), 'utf8');
  assert.match(build, /assets', 'renders'/, 'the build prefers the cleaned renders everywhere');
});

test('the In short page and the "Start a scene" page use the new generated scenes; the old media-room plate is gone', async () => {
  const s = pages(await html());
  assert.ok(s.find(x => x.startsWith(' split summary')).includes('assets/rooms/in-short-half.jpg'));
  assert.ok(s.find(x => x.startsWith(' split triggers')).includes('assets/rooms/scene-movie-half.jpg'));
  assert.equal(manifest().some(e => e.id === 'media-room'), false);
});

test('no orphan plates: the manifest and the files in assets/rooms match, and the pasted sensor plates are gone', () => {
  const man = manifest();
  const listed = new Set(man.flatMap(e => [e.file, e.half, e.detail, e.lead].filter(Boolean)));
  const onDisk = new Set(readdirSync(ROOMS).filter(f => f.endsWith('.jpg')));
  assert.deepEqual([...onDisk].filter(f => !listed.has(f)), [], 'files nothing lists');
  assert.deepEqual([...listed].filter(f => !onDisk.has(f)), [], 'listed files missing');
  const srcs = new Set(man.map(e => e.source?.replace(/^src\//, '')).filter(Boolean));
  assert.deepEqual(readdirSync(join(ROOMS, 'src')).filter(f => !srcs.has(f)), [], 'sources nothing uses');
  const ids = new Set(man.map(e => e.id));
  for (const id of ['aware-motion', 'aware-wave', 'aware-wave-pro', 'aware-contact', 'aware-vibration', 'layer-box-dimmer-analog']) assert.equal(ids.has(id), false, id);
});

test('Lume pages lead with the outcome photo, with the controller render on the band', async () => {
  const h = await html();
  for (const [name, { room, tag }] of Object.entries(OUTCOME)) {
    const p = productPage(h, name);
    assert.match(p, /^ product fam-lume small scene outcome"/);
    assert.ok(p.includes(`<div class="pp-scene"><img class="pp-half" src="assets/rooms/${room}-half.jpg"`), `${name} outcome plate`);
    assert.ok(p.includes(`<div class="pp-tag">${tag}</div>`), `${name} tag`);
    assert.ok(p.includes('<div class="pp-band"><div class="pb-art"><div class="shot pb-shot">'), `${name} render on the band`);
    assert.equal(/class="mat |pp-device/.test(p), false, `${name}: no stone inset`);
  }
});

test('dark products keep the band where they have no scene; TAC and TOQ are unchanged', async () => {
  const h = await html();
  for (const name of ['TAC 1', 'TOQ 10T']) {
    const p = productPage(h, name);
    assert.ok(p.includes('<div class="pp-stage"><div class="shot pp-shot">'), `${name} keeps the band`);
    assert.equal(/class="mat |pp-photo|pp-band/.test(p), false, `${name} has no material, scene or render band`);
  }
});

test('range pages: sensors, Lume, Core and the Layer table on a material; the openers are generated scenes', async () => {
  const s = pages(await html());
  const sensors = s.find(x => x.startsWith(' explain sensors'));
  assert.equal((sensors.match(/<div class="mat mat-stone det">/g) ?? []).length, 5, 'each sensor render on stone');
  assert.equal(sensors.includes('-detail.jpg'), false);
  const strips = s.find(x => x.startsWith(' explain strips'));
  assert.equal((strips.match(/<div class="mat mat-stone lc-mat">/g) ?? []).length, 3);
  const core = s.find(x => x.startsWith(' range core'));
  assert.equal((core.match(/<div class="mat mat-stone qc-mat">/g) ?? []).length, 5);
  const pick = s.find(x => x.startsWith(' explain layer-pick'));
  assert.equal((pick.match(/<div class="mat mat-oak thumb">/g) ?? []).length, 7);
  const reach = s.find(x => x.startsWith(' light'));
  assert.equal(reach.includes('class="mat '), false, 'Reach is dark and stays as it was');
  assert.ok(reach.includes('<img class="half" src="assets/rooms/reach-open-half.jpg"'), 'Reach opener is the generated scene');
  assert.ok(s.some(x => x.startsWith(' photo') && x.includes('assets/rooms/dining.jpg') && x.includes('Interface 10 on the dining-room wall')));
  assert.ok(s.some(x => x.startsWith(' photo') && x.includes('assets/rooms/router-shelf.jpg') && x.includes('Core Matter next to the router')));
});
