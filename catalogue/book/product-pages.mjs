// Product pages: a page per enabled product, after its range's explainer. Left: the render on a quiet band
// (hidden hardware small), finish tiles for TAC; white hardware in place or on a warm material (leftPanel).
// Right: what it does, a drawing of how it works, good for, you need, a spec strip and the assistants it works with. Copy lives in product-copy.mjs.
import { esc, section, shot, visible, specOf, productsOf, units, logos, roomSrc, onMaterial } from './ui.mjs';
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
  'Zigbee Fan Control Switch': 'fan',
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
// Spec rows in print order; anything else the product has follows.
const SPEC_ORDER = ['Channels', 'Load', 'Direct load', 'Fan channel', 'Socket', 'Sockets', 'Smart or plain', 'Range', 'Angle', 'Infrared range', 'RF', 'Display', 'Output',
  'DALI devices', 'Devices', 'Power', 'Battery', 'Network', 'Size', 'Magnet', 'Plate', 'Wall box', 'Box modules', 'Installation', 'Neutral', 'Operating temperature'];
const SPEC_MAX = 9;
// Already said under "You need".
const IN_NEEDS = new Set(['Wall box', 'Box modules', 'Neutral']);

function specStrip(prod, o) {
  const rows = visible(prod.specs, o.draft).filter(r => !IN_NEEDS.has(r.label));
  const rank = r => { const i = SPEC_ORDER.indexOf(r.label); return i === -1 ? SPEC_ORDER.length : i; };
  // A short warranty row ("5 years") from the book-wide fact, always kept in the strip.
  const years = o.facts?.warranty?.status === 'confirmed' ? o.facts.warranty.value.match(/^\d+ years?\b/)?.[0] : null;
  const warranty = years ? [{ label: P.HEAD.warranty, value: years, status: 'confirmed' }] : [];
  const picked = [...[...rows].sort((a, b) => rank(a) - rank(b)).slice(0, SPEC_MAX - warranty.length), ...warranty];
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
  fromSpec('Neutral', v => (v ? `Neutral wire: ${v}` : 'Neutral wire'));
  return out;
}

/** Assistant logos the product data confirms; Zigbee when the protocol says so. */
function worksWith(prod, o) {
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

function finishBlock(prod, o) {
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

// The 800 px half crop is centred in the 700 px left panel (styles.css .pp-left), so 50 px fall off each side.
const PANEL_CROP = (800 - 700) / 2;

/**
 * The left panel. White hardware washes out on the grey band, so: sensors stand in their room with a close-up inset;
 * Lume leads with the light it makes and shows the controller small on stone; other white casings sit on a warm
 * material. Everything else keeps the band. Returns the extra page class and the panel's inner HTML.
 */
function leftPanel(prod, o) {
  const placed = P.PLACEMENT[prod.name];
  const room = placed && o.rooms?.[placed.room];
  if (room?.half && room.detail) {
    // A thin ring round the device in the photo, so a small sensor is easy to find.
    const d = room.device;
    const ring = d ? `<span class="pp-ring" style="left:${d.x - PANEL_CROP - d.d / 2}px;top:${d.y - d.d / 2}px;width:${d.d}px;height:${d.d}px"></span>` : '';
    return [' placed', `<img class="pp-photo" src="${esc(roomSrc(room, o, true))}" alt="">${ring}
    <figure class="pp-inset card"><img src="${esc(roomSrc({ image: room.detail }, o))}" alt="${esc(prod.name)}"><figcaption>${esc(placed.caption)}</figcaption></figure>`];
  }
  const out = P.OUTCOME[prod.name];
  const plate = out && roomSrc(o.rooms?.[out.room], o, true);
  if (plate) {
    return [' outcome', `<img class="pp-photo" src="${esc(plate)}" alt="">
    <div class="pp-tag">${esc(out.tag)}</div>
    <figure class="pp-device card">${onMaterial(prod, o, 'stone')}<figcaption>${esc(P.OUT_OF_SIGHT)}</figcaption></figure>`];
  }
  const material = P.MATERIAL[prod.name];
  if (material) return [` on-mat mat-${material}`, `${onMaterial(prod, o, material, 'pp-mat')}`];
  return ['', `<div class="pp-stage">${shot(prod, 'pp-shot')}</div>`];
}

export function productPage(prod, o = {}) {
  const copy = P.PRODUCTS[prod.name];
  if (!copy) throw new Error(`No product-page copy for ${prod.name}`);
  const kind = diagramKind(prod);
  const list = items => `<ul>${items.map(i => `<li${i.pending ? ' class="pending"' : ''}>${esc(i.text ?? i)}</li>`).join('')}</ul>`;
  const small = HIDDEN.has(prod.family) ? ' small' : '';
  const [look, panel] = leftPanel(prod, o);
  return section(`product fam-${prod.family}${small}${look}" data-product="${esc(prod.sku)}" data-diagram="${kind}`, `<div class="pp-left">
    ${panel}
    ${finishBlock(prod, o)}
  </div>
  <div class="pp-right">
    <div class="label">${esc(P.RANGE[prod.family] ?? prod.family)}</div>
    <h2 class="pp-name">${esc(prod.name)}</h2>
    <p class="pp-does">${esc(copy.does)}</p>
    <div class="pp-how"><div class="label sub">${esc(P.HEAD.how)}</div><figure class="pp-dg">${DRAW[kind](copy.dg)}</figure><p class="pp-note">${esc(copy.how)}</p></div>
    <div class="pp-lists"><div><h3>${esc(P.HEAD.goodFor)}</h3>${list(copy.goodFor)}</div><div><h3>${esc(P.HEAD.need)}</h3>${list(needs(prod, copy, o))}</div></div>
    <div class="pp-foot">${specStrip(prod, o)}${worksWith(prod, o)}</div>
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
