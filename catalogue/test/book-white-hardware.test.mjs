// White hardware (sensors, Lume, Core, white Layer modules) must not sit washed out on the grey band:
// sensors are shown in place, Lume leads with the light it makes, other white casings sit on a warm material.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadBook, readJson } from '../book/data.mjs';
import { loadRooms } from '../book/compose.mjs';
import { bookHtml } from '../book/templates.mjs';
import { PLACEMENT, OUTCOME, MATERIAL } from '../book/product-copy.mjs';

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

test('loadRooms passes the sensor close-up and where the device sits in the half crop', async () => {
  const rooms = await loadRooms(ROOMS);
  for (const id of ['aware-motion', 'aware-wave', 'aware-wave-pro', 'aware-contact', 'aware-vibration']) {
    assert.equal(rooms[id].half, `rooms/${id}-half.jpg`);
    assert.equal(rooms[id].detail, `rooms/${id}-detail.jpg`);
    const d = rooms[id].device;
    assert.ok(d.x > 50 && d.x < 750 && d.y > 0 && d.y < 900 && d.d >= 40, `${id} device inside the 700 px panel`);
  }
  assert.equal(rooms['oak-texture'].image, 'rooms/oak-texture.jpg');
  assert.equal(rooms['stone-warm'].image, 'rooms/stone-warm.jpg');
});

test('each sensor page shows the sensor in its room, with the close-up and a caption naming where it is', async () => {
  const h = await html();
  for (const [name, { room, caption }] of Object.entries(PLACEMENT)) {
    const p = productPage(h, name);
    assert.ok(p, name);
    assert.match(p, /^ product fam-aware placed"/);
    assert.ok(p.includes(`<img class="pp-photo" src="assets/rooms/${room}-half.jpg"`), `${name} placement photo`);
    assert.ok(p.includes(`<img src="assets/rooms/${room}-detail.jpg" alt="${name}">`), `${name} close-up`);
    assert.ok(p.includes(`<figcaption>${caption}</figcaption>`), `${name} caption`);
    assert.match(p, /<span class="pp-ring" style="left:-?\d+(\.\d+)?px;top:/, `${name} ring`);
    assert.equal(p.includes('pp-shot'), false, `${name} has no render on the band`);
    assert.match(p, /<div class="pp-lists">[\s\S]*Good for[\s\S]*You need/, `${name} keeps the right column`);
  }
  assert.ok(productPage(h, 'Aware Contact').includes('Aware Contact on the main door frame'));
});

test('Lume pages lead with the outcome photo and show the controller small on stone', async () => {
  const h = await html();
  for (const [name, { room, tag }] of Object.entries(OUTCOME)) {
    const p = productPage(h, name);
    assert.match(p, /^ product fam-lume small outcome"/);
    assert.ok(p.includes(`<img class="pp-photo" src="assets/rooms/${room}-half.jpg"`), `${name} outcome plate`);
    assert.ok(p.includes(`<div class="pp-tag">${tag}</div>`), `${name} tag`);
    assert.match(p, /<figure class="pp-device card"><div class="mat mat-stone"><img class="tex" src="assets\/rooms\/stone-warm\.jpg"/, `${name} device on stone`);
  }
});

test('other white casings sit on a warm material; dark products keep the band', async () => {
  const h = await html();
  for (const [name, material] of Object.entries(MATERIAL)) {
    const p = productPage(h, name);
    assert.ok(p, name);
    const tex = material === 'oak' ? 'oak-texture' : 'stone-warm';
    assert.ok(p.includes(`<div class="mat mat-${material} pp-mat"><img class="tex" src="assets/rooms/${tex}.jpg"`), `${name} on ${material}`);
    assert.equal(p.includes('pp-stage'), false, `${name} is not on the band`);
  }
  for (const name of ['Core LAN', 'Core Matter', 'Core VRV', 'Core DALI', 'Layer Dimmer Analog', 'Layer Shutter']) assert.ok(MATERIAL[name], `${name} is listed`);
  for (const name of ['TAC 1', 'TOQ 10T', 'Interface 10', 'Reach IR', 'Convergia', 'Layer Relay 1', 'Layer Dimmer 1']) {
    const p = productPage(h, name);
    assert.ok(p.includes('<div class="pp-stage"><div class="shot pp-shot">'), `${name} keeps the band`);
    assert.equal(/class="mat |pp-photo/.test(p), false, `${name} has no material or photo`);
  }
});

test('range pages: sensors in place, Lume, Core and the Layer table on a material', async () => {
  const s = pages(await html());
  const sensors = s.find(x => x.startsWith(' explain sensors'));
  for (const id of ['aware-motion', 'aware-wave', 'aware-wave-pro', 'aware-contact', 'aware-vibration']) assert.ok(sensors.includes(`<img class="det" src="assets/rooms/${id}-detail.jpg"`), id);
  assert.equal(sensors.includes('shot sensor'), false);
  const strips = s.find(x => x.startsWith(' explain strips'));
  assert.equal((strips.match(/<div class="mat mat-stone lc-mat">/g) ?? []).length, 3);
  const core = s.find(x => x.startsWith(' range core'));
  assert.equal((core.match(/<div class="mat mat-stone qc-mat">/g) ?? []).length, 5);
  const pick = s.find(x => x.startsWith(' explain layer-pick'));
  assert.equal((pick.match(/<div class="mat mat-oak thumb">/g) ?? []).length, 7);
  const reach = s.find(x => x.startsWith(' light'));
  assert.equal(reach.includes('class="mat '), false, 'Reach is dark and stays as it was');
});
