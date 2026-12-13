// Product pages: a page per enabled product, after its range's explainer. Left: the render on a quiet band
// (hidden hardware small), finish tiles for TAC; or a scene with the real render on a light band below it (leftPanel).
// Right: what it does, a drawing of how it works, good for, you need, a spec strip and the assistants it works with. Copy lives in product-copy.mjs.
import { esc, section, shot, visible, specOf, productsOf, units, logos, roomSrc, fileUrl } from './ui.mjs';
import * as P from './product-copy.mjs';
import * as D from './diagrams.mjs';

/** The drawing for each device_type in products.json. A type missing here fails the build, so new products get a drawing. */
export const DIAGRAM_BY_TYPE = {
  'Zigbee Smart Switch': 'relay',
  'Zigbee Smart Switch (Heavy Load)': 'relay',
  'Switching Relay': 'relay',
  'Heavy-Duty Switching Relay': 'relay',
  'Phase-Cut Dimmer': 'dimmer',
  '0-10V Analog Dimmer Controller': 'analog',
  'Zigbee Smart Switch with Scene Control': 'mixed',
  'Zigbee Scene Control Switch': 'scene',
  'Zigbee Scene Control Switch (Battery)': 'scene',
  'Zigbee Rotary Control Dial': 'dial',
  'Fan Regulator (Non-Smart)': 'fan',
  'Zigbee Shutter / Curtain Control Switch': 'curtain',
  'Shutter / Curtain Motor Controller': 'curtain',
  'Modular Power Socket': 'socket',
  'Zigbee Touch Control Panel': 'touch',
  'Zigbee Touch Control Panel with Integrated Socket': 'touch',
  'Zigbee Touch Control Panel with Integrated Sockets': 'touch',
  'Zigbee Touch Control Panel with Fan Control': 'touch',
  'Zigbee Touch Control Panel with Fan and Socket': 'touch',
  'Smart Home Touch Control Panel': 'screen',
  'Motion + Ambient Light (LUX) Sensor': 'pir',
  'mmWave Motion / Presence Sensor': 'presence',
  'Door/Window Contact Sensor': 'contact',
  'Vibration Detection Sensor': 'vibration',
  'Constant Voltage LED Dimmer Controller': 'strip',
  'Constant Voltage LED Controller': 'strip',
  'Constant Current LED Controller': 'strip',
  'Zigbee Coordinator / Gateway': 'hub',
  'Smart Home Gateway / Bridge': 'hub',
  'Local Smart Automation Gateway': 'convergia',
  'VRV/VRF to Zigbee Integration Gateway': 'vrv',
  'Zigbee to DALI Protocol Gateway': 'dali',
  'Wi-Fi IR Blaster / IR Controller': 'ir',
  'Wi-Fi IR + RF Blaster / Universal Remote Controller': 'ir',
  'Wi-Fi IR Blaster with Environmental Sensor': 'ir',
};

const DRAW = {
  relay: dg => D.channelFlow(dg), dimmer: dg => D.channelFlow(dg), analog: dg => D.dimChain(dg, 'App'),
  mixed: dg => D.mixedFlow(dg), scene: dg => D.sceneFlow(dg), dial: dg => D.dialFlow(dg), fan: dg => D.fanFlow(dg),
  curtain: dg => D.curtainFlow(dg), socket: dg => D.socketFlow(dg), touch: dg => D.touchFlow(dg), screen: dg => D.screenFlow(dg),
  pir: dg => D.pirFlow(dg), presence: dg => D.presenceFlow(dg), contact: dg => D.contactFlow(dg), vibration: dg => D.vibrationFlow(dg),
  strip: dg => D.stripFlow(dg), hub: dg => D.hubFlow(dg), convergia: dg => D.convergiaFlow(dg), vrv: dg => D.vrvFlow(dg),
  dali: dg => D.daliFlow(dg), ir: dg => D.irFlow(dg),
};

export function diagramKind(prod) {
  const kind = DIAGRAM_BY_TYPE[prod.deviceType];
  if (!kind) throw new Error(`No drawing for device type "${prod.deviceType}" (${prod.name})`);
  return kind;
}

const HIDDEN = new Set(['layer', 'lume', 'core']);
// The product's own render, small, in its node of the "How it works" drawing (where the drawing has a node that is the
// product: Layer, Lume, Core and Reach). Other drawings draw the device itself (plates, panels, screens, sensors).
const thumbSrc = prod => (prod.thumb ?? prod.photo ? fileUrl(prod.thumb ?? prod.photo) : null);
// Spec rows in print order; anything else the product has follows.
const SPEC_ORDER = ['Channels', 'Load', 'Direct load', 'Fan channel', 'Socket', 'Sockets', 'Smart or plain', 'Range', 'Angle', 'Infrared range', 'RF', 'Display', 'Output',
  'DALI devices', 'Devices', 'Power', 'Battery', 'Network', 'Size', 'Furniture cut-out', 'Behind the wall', 'Stands out', 'Magnet', 'Plate', 'Wall box', 'Box modules', 'Installation', 'Neutral', 'Operating temperature'];
const SPEC_MAX = 9;
// Already said under "You need".
const IN_NEEDS = new Set(['Wall box', 'Box modules', 'Neutral', 'Side by side']);

function specStrip(prod, o, max = SPEC_MAX) {
  const rows = visible(prod.specs, o.draft).filter(r => !IN_NEEDS.has(r.label));
  const rank = r => { const i = SPEC_ORDER.indexOf(r.label); return i === -1 ? SPEC_ORDER.length : i; };
  // A short warranty row ("5 years") from the book-wide fact, always kept in the strip.
  const years = o.facts?.warranty?.status === 'confirmed' ? o.facts.warranty.value.match(/^\d+ years?\b/)?.[0] : null;
  const warranty = years ? [{ label: P.HEAD.warranty, value: years, status: 'confirmed' }] : [];
  const picked = [...[...rows].sort((a, b) => rank(a) - rank(b)).slice(0, max - warranty.length), ...warranty];
  return `<dl class="pp-specs">${picked.map(r => `<div><dt>${esc(r.label)}</dt><dd${r.status === 'pending' ? ' class="pending"' : ''}>${esc(r.status === 'pending' ? r.value : units(r.value))}</dd></div>`).join('')}</dl>`;
}

/** "You need" from the copy, plus the box and neutral wire from the facts (pending reads Confirming; dropped in final builds). */
function needs(prod, copy, o) {
  const out = copy.need.map(n => ({ text: n }));
  // Battery and wireless products need no wall box or neutral wire.
  if (copy.wireless) return out;
  const fromSpec = (label, say) => {
    const r = visible([specOf(prod, label)], o.draft)[0];
    if (r) out.push(r.status === 'pending' ? { text: `${say(null)}: Confirming`, pending: true } : { text: say(r.value) });
  };
  fromSpec('Wall box', v => (v ? `A wall box: ${v}` : 'Wall box'));
  fromSpec('Box modules', v => (v ? `A ${v} modular box` : 'Modular box size'));
  fromSpec('Side by side', v => (v ? `Plates side by side: ${v}` : 'Side by side'));
  fromSpec('Neutral', v => (v === 'Needed' ? 'Neutral wire needed' : v ? `Neutral wire: ${v}` : 'Neutral wire'));
  return out;
}

/** Assistant logos the product data confirms; Zigbee when the protocol says so. */
export function worksWith(prod, o) {
  if (prod.specs.some(r => r.label === 'Smart or plain' && r.status === 'pending')) {
    return o.draft ? `<div class="pp-ww"><div class="label">${esc(P.HEAD.worksWith)}</div><span class="pending">Confirming</span></div>` : '';
  }
  const a = prod.assistants.join(' ');
  const zigbee = /Zigbee/i.test(prod.protocol);
  let ids, note = '';
  if (prod.family === 'core') {
    // Hubs: only what the facts confirm. Apple Home works through Core Matter.
    const apple = prod.name === 'Core Matter' && o.facts?.matter?.status === 'confirmed';
    ids = [apple && 'apple', zigbee && 'zigbee'].filter(Boolean);
    if (apple) note = P.APPLE_THROUGH;
  } else {
    // Apple Home reaches Zigbee devices through Core Matter; it is not claimed for Wi-Fi (Reach) or unconfirmed protocols (Lume).
    const apple = zigbee && /Apple|HomeKit|Siri/.test(a);
    ids = [/Alexa/.test(a) && 'amazonalexa', /Google/.test(a) && 'googlehome', apple && 'apple', zigbee && 'zigbee'].filter(Boolean);
    if (apple) note = P.APPLE_NOTE;
  }
  if (!ids.length) return '';
  return `<div class="pp-ww"><div class="label">${esc(P.HEAD.worksWith)}</div>${logos(o, ids)}${note ? `<span class="caption">${esc(note)}</span>` : ''}</div>`;
}

export function finishBlock(prod, o) {
  if (prod.family === 'tac') {
    const tiles = prod.finishRenders.map(f => `<figure class="ft"><div class="shot"><img src="${esc(`file://${encodeURI(f.photo)}`)}" alt=""></div><figcaption>${esc(f.name)}</figcaption></figure>`).join('');
    const combos = o.finishes?.tac?.status === 'pending' && o.draft ? ` ${esc(P.FINISH_LINE.combos)}: <span class="pending">Confirming</span>` : '';
    if (!tiles) return o.draft ? `<div class="pp-fin"><p class="finish-note">${esc(P.HEAD.finishes)}: <span class="pending">Confirming</span></p></div>` : '';
    return `<div class="pp-fin"><div class="tiles">${tiles}</div><p class="finish-note">${esc(P.FINISH_LINE.tac)}${combos}</p></div>`;
  }
  if (prod.family === 'toq') {
    const combos = o.finishes?.toq?.status === 'pending' && o.draft ? ` ${esc(P.FINISH_LINE.combos)}: <span class="pending">Confirming</span>` : '';
    return `<div class="pp-fin"><p class="finish-note">${esc(P.FINISH_LINE.toq)}${combos}</p></div>`;
  }
  return '';
}

// The left panel's scene box (styles.css .pp-scene): the top of the panel; the band with the real render fills the rest.
export const SCENE_BOX = { w: 700, h: 560 };
// An 800x900 half plate shown 700 px wide in the scene box: scaled by K, lifted by `oy` (default: centred).
const K = SCENE_BOX.w / 800;
const HALF_H = 900 * K;
const centred = (HALF_H - SCENE_BOX.h) / 2;

/** The light band under a scene: our real render (or the exploded view for Layer), the name and one line. */
function band(prod, caption, { art, white = false } = {}) {
  return `<div class="pp-band${white ? ' white' : ''}"><div class="pb-art">${art ?? shot(prod, 'pb-shot')}</div><div class="pb-cap"><b>${esc(prod.name)}</b><span>${caption}</span></div></div>`;
}
/** An 800x900 half plate in the scene box, lifted by oy. */
const halfScene = (src, oy) => `<div class="pp-scene"><img class="pp-half" src="${esc(src)}" alt="" style="top:${-Math.round(oy)}px"></div>`;

/**
 * The left panel: a scene at the top and the real render on a light band below it.
 * Products in a room (SCENE) show a generated scene with a look-alike drawn in; Lume leads with the light it makes;
 * Layer with the module's job and live controls. Everything else keeps the render on the band. Returns the extra page
 * class and the panel's inner HTML.
 */
function leftPanel(prod, o) {
  const layer = layerPanel(prod, o);
  if (layer) return layer;
  const sc = P.SCENE[prod.name];
  const room = sc && o.rooms?.[sc.room];
  if (room) {
    return [' scene', `<div class="pp-scene"><img class="pp-photo" src="${esc(roomSrc(room, o))}" alt=""></div>
    ${band(prod, esc(sc.caption), { white: sc.dark })}`];
  }
  const out = P.OUTCOME[prod.name];
  const plate = out && roomSrc(o.rooms?.[out.room], o, true);
  if (plate) {
    return [' scene outcome', `${halfScene(plate, out.oy ?? centred)}
    <div class="pp-tag">${esc(out.tag)}</div>
    ${band(prod, esc(P.OUT_OF_SIGHT))}`];
  }
  return ['', `<div class="pp-stage">${shot(prod, 'pp-shot')}</div>`];
}

// --- Layer: the module's job in a room, with live app controls drawn over the photo (HTML, never baked in) ---------

const px = v => `${Math.round(v)}px`;
/** A hairline leader from a point (x, y) to a small white label; dir is where the label sits. */
export const leader = (x, y, body, dir = 'up', len = 56) => `<div class="lx ${dir}" style="left:${px(x)};top:${px(y)};--len:${px(len)}"><i></i><span class="lx-tag">${body}</span></div>`;
/** An app-style slider: the label and value, a slim track with the knob, and 0 and 100 at the ends. */
export const slider = ({ label, value }) => `<div class="sl"><div class="sl-row"><span>${esc(label)}</span><b>${esc(value)}%</b></div><div class="sl-track"><i style="width:${value}%"></i><u style="left:${value}%"></u></div><div class="sl-ends"><span>0</span><span>100</span></div></div>`;
const state = (s, on) => `<em class="${on ? 'on' : 'off'}">${esc(s)}</em>`;

function layerOverlay(v, marks, oy) {
  const at = name => marks?.[name] && { x: marks[name].x * K, y: marks[name].y * K - oy };
  const out = [];
  for (const p of v.pins ?? []) {
    const a = at(p.at);
    const dir = { left: 'down-left', right: 'down-right', up: 'up' }[p.side] ?? 'down-right';
    if (a) out.push(leader(a.x, a.y, `<b>${esc(p.label)}</b>${state(p.state, p.on)}`, dir, dir === 'up' ? 90 : 110));
  }
  if (v.ring && marks?.[v.ring]) {
    const r = marks[v.ring];
    const { x, y } = at(v.ring);
    const w = r.w * K, h = r.h * K;
    const pad = 12;
    out.push(`<span class="lx-ring" style="left:${px(x - pad)};top:${px(y - pad)};width:${px(w + 2 * pad)};height:${px(h + 2 * pad)}"></span>`);
    out.push(`<div class="lx-card lx-sched" style="left:${px(x + w + pad + 26)};top:${px(y + h * 0.42)}"><span class="lx-ic"></span><div><b>${esc(v.chip.title)}</b><span>${esc(v.chip.value)}</span></div>${state('On', true)}</div>`);
  }
  if (v.sliders) {
    const where = { wall: 'left:404px;top:250px', top: 'left:404px;top:40px' }[v.place] ?? 'left:404px;top:250px';
    out.push(`<div class="lx-card lx-sliders" style="${where}">${v.sliders.map(slider).join('')}</div>`);
  }
  if (v.buttons) {
    const a = at(v.at);
    const left = 40, top = a ? a.y - 52 : 300, width = 236;
    out.push(`<div class="lx-card lx-shutter" style="left:${px(left)};top:${px(top)};width:${px(width)}"><div class="sl-row"><span>${esc(v.level.replace(/\s*\d+%$/, ''))}</span><b>${esc(v.level.match(/\d+%$/)?.[0] ?? '')}</b></div><div class="seg">${v.buttons.map(b => `<span>${esc(b)}</span>`).join('')}</div></div>`);
    if (a) out.push(`<span class="lx-hair" style="left:${px(left + width)};top:${px(a.y)};width:${px(a.x - left - width)}"></span><span class="lx-dot" style="left:${px(a.x)};top:${px(a.y)}"></span>`);
  }
  return out.join('');
}

/** Layer: the outcome photo with its live controls, and on the band the module in the exploded view (or, for a DIN
 * module, its render) with where it goes. */
function layerPanel(prod, o) {
  const v = P.LAYER_VIEW[prod.name];
  const room = v && o.rooms?.[v.room];
  const src = room && roomSrc(room, o, true);
  if (!src) return null;
  const box = v.box && o.rooms?.[v.box];
  if (v.box && !box) return null;
  const marks = room.marks?.half;
  const oy = v.oy ?? centred;
  const inst = specOf(prod, 'Installation')?.value ?? '';
  const [head, tail] = v.inset ?? [P.BEHIND, v.din && /DIN/i.test(inst) ? P.IN_BOX_DIN : P.IN_BOX];
  const art = box ? `<img class="pb-exploded" src="${esc(roomSrc(box, o))}" alt="${esc(prod.name)} between the wall box and the switch plate">` : undefined;
  // The live controls are examples of what the app shows, not specs (book-templates' figure check skips .pp-live).
  return [' scene layer-view', `${halfScene(src, oy)}
    <div class="pp-live">${layerOverlay(v, marks, oy)}</div><!--/live-->
    ${band(prod, `<em>${esc(head)}:</em> ${esc(tail)}`, { art })}`];
}

export function productPage(prod, o = {}) {
  const copy = P.PRODUCTS[prod.name];
  if (!copy) throw new Error(`No product-page copy for ${prod.name}`);
  const kind = diagramKind(prod);
  const list = items => `<ul>${items.map(i => `<li${i.pending ? ' class="pending"' : ''}>${esc(i.text ?? i)}</li>`).join('')}</ul>`;
  const small = HIDDEN.has(prod.family) ? ' small' : '';
  const [look, panel] = leftPanel(prod, o);
  // A long "You need" list takes its room from the drawing and a shorter spec strip.
  const need = needs(prod, copy, o);
  const dense = need.length >= 6 ? ' dense' : '';
  return section(`product fam-${prod.family}${small}${dense}${look}" data-product="${esc(prod.sku)}" data-diagram="${kind}`, `<div class="pp-left">
    ${panel}
    ${finishBlock(prod, o)}
  </div>
  <div class="pp-right">
    <div class="label">${esc(P.RANGE[prod.family] ?? prod.family)}</div>
    <h2 class="pp-name">${esc(prod.name)}</h2>
    <p class="pp-does">${esc(copy.does)}</p>
    <div class="pp-how"><div class="label sub">${esc(P.HEAD.how)}</div><figure class="pp-dg">${DRAW[kind]({ ...copy.dg, img: thumbSrc(prod) })}</figure><p class="pp-note">${esc(copy.how)}</p></div>
    <div class="pp-lists"><div><h3>${esc(P.HEAD.goodFor)}</h3>${list(copy.goodFor)}</div><div><h3>${esc(P.HEAD.need)}</h3>${list(need)}</div></div>
    <div class="pp-foot">${specStrip(prod, o, dense ? 6 : SPEC_MAX)}${worksWith(prod, o)}</div>
  </div>`, prod.name);
}

/** A range's products in page order: product-copy ORDER first, then anything else in the family, in families.json order. */
export function rangeProducts(book, familyId) {
  const f = book.families.find(x => x.id === familyId);
  if (!f) return [];
  const all = productsOf(f.groups.flatMap(g => g.skus), book.products);
  const order = P.ORDER[familyId] ?? [];
  const rank = x => { const i = order.indexOf(x.name); return i === -1 ? order.length : i; };
  return [...all].sort((a, b) => rank(a) - rank(b));
}

export const productPages = (book, familyId, o) => rangeProducts(book, familyId).map(x => productPage(x, o));

/** The product's "How it works" drawing (the same drawing as its customer page), for other editions. */
export function drawingFor(prod) {
  const copy = P.PRODUCTS[prod.name];
  if (!copy) throw new Error(`No product-page copy for ${prod.name}`);
  return DRAW[diagramKind(prod)]({ ...copy.dg, img: thumbSrc(prod) });
}
