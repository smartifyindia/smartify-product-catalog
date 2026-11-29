// Layer pages lead with what the module does in a room, with live controls drawn in HTML over the photo, and an inset
// of the module in an exploded view of the switch (or, for the analog dimmer, on stone: it lives in the panel).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadBook, readJson } from '../book/data.mjs';
import { loadRooms } from '../book/compose.mjs';
import { bookHtml } from '../book/templates.mjs';
import { LAYER_VIEW } from '../book/product-copy.mjs';
import { slider } from '../book/product-pages.mjs';

const root = new URL('../../', import.meta.url);
const ROOMS = fileURLToPath(new URL('catalogue/book/assets/rooms', root));
const json = rel => readJson(new URL(rel, root));
const html = async (draft = true) => bookHtml(loadBook({
  products: await json('products.json'), families: await json('catalogue/book/families.json'),
  finishes: await json('catalogue/book/finishes.json'), facts: await json('catalogue/book/facts.json'),
}), { variant: 'b', draft, rooms: await loadRooms(ROOMS), finishes: await json('catalogue/book/finishes.json') });
const pages = h => h.split('<section class="page').slice(1);
const productPage = (h, name) => pages(h).find(x => x.startsWith(' product ') && x.includes(`<h2 class="pp-name">${name}</h2>`));
const text = s => s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const LAYER = ['Layer Relay 1', 'Layer Relay 2', 'Layer Relay 1 HL', 'Layer Dimmer 1', 'Layer Dimmer 2', 'Layer Dimmer Analog', 'Layer Shutter'];

test('every Layer product page has an outcome photo and a "Behind your switch" or panel inset', async () => {
  const h = await html();
  for (const name of LAYER) {
    const p = productPage(h, name);
    assert.ok(p, name);
    const v = LAYER_VIEW[name];
    assert.match(p, /^ product fam-layer small layer-view"/, name);
    assert.ok(p.includes(`<img class="pp-photo" src="assets/rooms/${v.room}-half.jpg"`), `${name} photo`);
    assert.match(p, /<figure class="pp-inset card"><img src="assets\/rooms\/[a-z0-9-]+\.jpg" alt="[^"]+"[^>]*><figcaption><b>(Behind your switch|In the panel):<\/b>/, `${name} inset`);
    assert.equal(p.includes('pp-stage'), false, `${name} is not on the band`);
    assert.match(p, /<div class="pp-lists">[\s\S]*Good for[\s\S]*You need/, `${name} keeps the right column`);
  }
  const wallBox = LAYER.filter(n => n !== 'Layer Dimmer Analog');
  for (const name of wallBox) {
    assert.match(LAYER_VIEW[name].box, /^layer-exploded-/, `${name} uses an exploded view`);
    assert.ok(productPage(h, name).includes(`<img src="assets/rooms/${LAYER_VIEW[name].box}.jpg"`), `${name} exploded inset`);
  }
  assert.match(text(productPage(h, 'Layer Relay 1 HL')), /Behind your switch: it fits in the box, or on a DIN rail in the panel, and your switch plate goes back on\./);
  assert.match(text(productPage(h, 'Layer Relay 2')), /Behind your switch: it fits in the box, and your switch plate goes back on\./);
  assert.match(text(productPage(h, 'Layer Dimmer Analog')), /In the panel: it sits on a DIN rail in the electrical panel, not behind a switch\./);
  assert.ok(productPage(h, 'Layer Dimmer Analog').includes('assets/rooms/layer-box-dimmer-analog.jpg'));
});

test('the Relay 1 HL page shows the geyser plate, a ring and a schedule row; Relay 2 pins both channels', async () => {
  const h = await html();
  const hl = productPage(h, 'Layer Relay 1 HL');
  assert.ok(hl.includes('<img class="pp-photo" src="assets/rooms/layer-hl-half.jpg"'));
  assert.match(hl, /<span class="lx-ring" style="left:\d+px;top:\d+px;width:\d+px;height:\d+px">/);
  assert.match(text(hl), /Geyser On at 6:00 am On/);
  const r2 = text(productPage(h, 'Layer Relay 2'));
  assert.match(r2, /Channel 1 · Ceiling light On/);
  assert.match(r2, /Channel 2 · Fan Off/);
  const r1 = productPage(h, 'Layer Relay 1');
  assert.ok(r1.includes('<img src="assets/rooms/layer-exploded-relay-1.jpg"'), 'Relay 1 exploded inset');
  assert.match(text(r1), /Your switch · Light On/);
});

test('dimmer pages render sliders marked 0 and 100; the shutter page has Open, Stop and Close', async () => {
  assert.match(slider({ label: 'Brightness', value: 40 }), /<i style="width:40%"><\/i><u style="left:40%"><\/u>[\s\S]*<span>0<\/span><span>100<\/span>/);
  const h = await html();
  const want = { 'Layer Dimmer 1': ['Brightness 40%'], 'Layer Dimmer 2': ['Downlights 60%', 'Pendant 30%'], 'Layer Dimmer Analog': ['Linear lights 70%'] };
  for (const [name, rows] of Object.entries(want)) {
    const p = productPage(h, name);
    assert.equal((p.match(/<div class="sl-ends"><span>0<\/span><span>100<\/span><\/div>/g) ?? []).length, rows.length, name);
    for (const r of rows) assert.ok(text(p).includes(r), `${name}: ${r}`);
  }
  assert.match(text(productPage(h, 'Layer Shutter')), /Curtain 50% Open Stop Close/);
});

test('overlays are HTML over the photo: every mark the Layer pages use is in the manifest and inside the panel', async () => {
  const rooms = await loadRooms(ROOMS);
  for (const [name, v] of Object.entries(LAYER_VIEW)) {
    const m = rooms[v.room]?.marks?.half;
    const need = [...(v.pins ?? []).map(p => p.at), v.ring, v.at].filter(Boolean);
    for (const k of need) {
      assert.ok(m?.[k], `${name}: ${k} mark`);
      assert.ok(m[k].x > 50 && m[k].x < 750 && m[k].y > 0 && m[k].y < 900, `${name}: ${k} inside the 700 px panel`);
    }
  }
});

test('the Layer explainer leads with the exploded view of Relay 1, labelled in HTML, not the line cutaway', async () => {
  const p = pages(await html()).find(x => x.startsWith(' explain layer-how'));
  assert.equal(p.includes('<svg class="dg'), false);
  assert.ok(p.includes('<figure class="lh-lead"><img src="assets/rooms/layer-exploded-relay-1-lead.jpg"'));
  for (const t of ['Wall box', 'Layer module', 'Your switch plate']) assert.ok(p.includes(`<span class="lx-tag">${t}</span>`), t);
  for (const t of ['In the box', 'The switch stays', 'App, voice and schedules']) assert.ok(text(p).includes(t), t);
  assert.equal(/layer-plate-off|layer-box-close/.test(p), false, 'the old photo sequence is gone');
});

test('the rooms manifest lists every Layer plate the book uses, generated, and no superseded box plates', async () => {
  const man = await json('catalogue/book/assets/rooms/manifest.json');
  const ids = new Set(man.map(e => e.id));
  for (const v of Object.values(LAYER_VIEW)) for (const id of [v.room, v.box]) assert.ok(ids.has(id), id);
  for (const e of man.filter(e => /^layer-/.test(e.id))) assert.equal(e.generated, true, e.id);
  for (const id of ['layer-box-close', 'layer-plate-off', 'layer-box-relay-1']) assert.equal(ids.has(id), false, id);
});
