// The dealer and installer edition: a technical book in the same Pro look as the customer book, denser, with no price
// of any kind. It reuses the customer book's components (ui.mjs, the product drawings, works-with logos, finish tiles,
// range index, contents rows and the page assembly); only the dealer page templates live here. Copy: dealer-copy.mjs.
import { readFileSync } from 'node:fs';
import { esc, asset, section, mark, roomSrc, shot, onMaterial, visible, specOf, productsOf, named, units, logos, pageRef, rangeIndex, fileUrl, factRow } from './ui.mjs';
import { ICONS as BASE_ICONS, assemble } from './templates.mjs';
import { FACT_WORDING } from './copy.mjs';
import * as X from './dealer-copy.mjs';
import * as D from './diagrams.mjs';
import { drawingFor, diagramKind, rangeProducts, worksWith, finishBlock } from './product-pages.mjs';
import { WHITE_CASING, RANGE, LAYER_VIEW } from './product-copy.mjs';
import { stripBrands } from './data.mjs';

const CSS = readFileSync(new URL('./dealer.css', import.meta.url), 'utf8');
const WHATSAPP = 'https://wa.me/917949121212?text=';
export const dealerWhatsapp = () => `${WHATSAPP}${encodeURIComponent(`Hi, I saw the Smartify technical catalogue. Ref: ${X.REF}`)}`;

// --- Small helpers --------------------------------------------------------------------------------

/** Lucide-style line icons: the customer book's set plus the dealer ones. */
const ICONS = {
  ...BASE_ICONS,
  wifi: '<path d="M2 8.8a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0"/><circle cx="12" cy="19.5" r=".6"/>',
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1"/><rect x="13.5" y="3.5" width="7" height="7" rx="1"/><rect x="3.5" y="13.5" width="7" height="7" rx="1"/><rect x="13.5" y="13.5" width="7" height="7" rx="1"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7Z"/>',
  fan: '<circle cx="12" cy="12" r="2"/><path d="M12 10c0-4 1-7 4-7s2.5 4.5-2.5 7.2M14 12c4 0 7 1 7 4s-4.5 2.5-7.2-2.5M12 14c0 4-1 7-4 7s-2.5-4.5 2.5-7.2M10 12c-4 0-7-1-7-4s4.5-2.5 7.2 2.5"/>',
  plug: '<path d="M9 2v5M15 2v5M6 7h12v4a6 6 0 0 1-12 0Z"/><path d="M12 17v5"/>',
  box: '<path d="M21 8 12 3 3 8v8l9 5 9-5Z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
  din: '<path d="M3 6h18M3 18h18"/><rect x="6" y="8" width="5" height="8" rx="1"/><rect x="13" y="8" width="5" height="8" rx="1"/>',
  battery: '<rect x="2" y="7" width="17" height="10" rx="2"/><path d="M22 11v2M6 10v4M10 10v4"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  radio: '<circle cx="12" cy="12" r="2"/><path d="M16.2 7.8a6 6 0 0 1 0 8.4M7.8 16.2a6 6 0 0 1 0-8.4M19 5a10 10 0 0 1 0 14M5 19A10 10 0 0 1 5 5"/>',
  cpu: '<rect x="5" y="5" width="14" height="14" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
  plugs: '<path d="M7 3v4M11 3v4M5 7h8v3a4 4 0 0 1-8 0Z"/><path d="M9 14v3a4 4 0 0 0 4 4h2a4 4 0 0 0 4-4V9"/><circle cx="19" cy="7" r="2"/>',
  wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9Z"/>',
  store: '<path d="M3 9 4.5 4h15L21 9"/><path d="M3 9h18v1.5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0Z"/><path d="M5 13v7h14v-7M10 20v-4h4v4"/>',
  flash: '<path d="M2 12h4l3-7 4 14 3-7h6"/>',
  heater: '<rect x="7" y="3" width="10" height="16" rx="4"/><path d="M10 19v2M14 19v2M10 8h4"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5"/>',
  tools: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9Z"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6"/>',
  chart: '<path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 5-6"/>',
  badge: '<circle cx="12" cy="9" r="6"/><path d="M8.5 14 7 22l5-3 5 3-1.5-8"/>',
  warn: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17h.01"/>',
  ceiling: '<path d="M3 4h18M12 4v4"/><circle cx="12" cy="13" r="5"/><circle cx="12" cy="13" r="1.5"/>',
  usb: '<path d="M12 3v14"/><circle cx="12" cy="19" r="2"/><path d="m12 13-4-3V7M12 11l4-3V6"/><rect x="7" y="5" width="2" height="2"/><circle cx="16" cy="5" r="1"/>',
  thermo: '<path d="M14 14.8V4a2 2 0 0 0-4 0v10.8a4 4 0 1 0 4 0Z"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5Z"/><path d="m3 13 9 5 9-5"/>',
};
const icon = id => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[id] ?? ICONS.grid}</svg>`;

/** "Confirming" for a dealer-only open item: printed in drafts, left out of final builds (which refuse while any is open). */
const pend = (key, o) => {
  if (!X.PENDING[key]) throw new Error(`Unknown dealer pending item ${key}`);
  return o.draft ? '<span class="pending">Confirming</span>' : '';
};
const pendRow = (label, key) => ({ label, value: 'Confirming', status: 'pending', key });
const p = text => (text ? `<p>${esc(text)}</p>` : '');
const sentence = v => (/[.!?]$/.test(v) ? v : `${v}.`);
/** Product data for print: third-party hardware names out, and the few phrases DATA_WORDING rewords. */
const data = v => X.DATA_WORDING.reduce((s, [re, to]) => s.replace(re, to), stripBrands(String(v ?? '')));
/** A confirmed book-wide fact, in the copy rule's wording when it still reads as expected; null when pending or missing. */
const factText = (facts, field) => {
  const f = facts?.[field];
  if (!f || f.status !== 'confirmed') return null;
  const [was, now] = FACT_WORDING[field] ?? [];
  return f.value === was ? now : f.value;
};
const cell = row => (row ? `<span${row.status === 'pending' ? ' class="pending"' : ''}>${esc(row.status === 'pending' ? 'Confirming' : units(row.value))}</span>` : '');
const famProducts = (book, id) => rangeProducts(book, id);
const thumbArt = (x, o, cls = '') => (WHITE_CASING.has(x.name) ? onMaterial(x, o, 'stone', cls) : shot(x, cls));
const WALL = new Set(['tac', 'toq', 'interface', 'layer']);

// --- Full specifications from products.json and facts.json --------------------------------------------

/** Data labels (the spec summary and the Key Specifications list) folded into the book's labels. A label whose fact field
 * the product has is left to the fact row (confirmed, or Confirming). */
const CANON = [
  [/^(Protocol|Protocols|Communication Protocol|Wireless Protocol|Wireless Connection|Communication|Wireless)$/, 'Protocol'],
  [/^(Network|Connectivity|Connection)$/, 'Network'],
  [/^(Relay|Max Load|Max Switching|Max Power|Current|Max Current|Load|Fan Load|Motor|Rating)$/, 'Load', 'load'],
  [/^Direct Load$/, 'Direct load', 'load'],
  [/^Fan Channels$/, 'Fan channel', 'fan'],
  [/^Socket$/, 'Socket', 'socket'],
  [/^Sockets$/, 'Sockets', 'socket_count'],
  [/^Type$/, 'Smart or plain', 'smart_or_plain'],
  [/^(Dimensions(?! \(Magnet\)).*|Product Size|Size \(without base\))$/, 'Dimensions', 'size'],
  [/^Size \(with base\)$/, 'With base'],
  [/^Dimensions \(Magnet\)$/, 'Magnet'],
  [/^Bottom Shell Depth$/, 'Shell depth'],
  [/^(Installation|Installation Type|Mounting)$/, 'Installation'],
  [/^(Working Temperature|Operating Temperature|Operation Temperature)$/, 'Operating temperature', 'operating_temp'],
  [/^(Working Humidity|Operating Humidity)$/, 'Humidity'],
  [/^(Wireless Range|Operating Range|Transmission Distance)$/, 'Range per hop', null, 'range_per_hop'],
  [/^(Capacity|Max Connected Devices|Max DALI Devices)$/, 'Devices', 'lan_devices'],
  [/^(Colours|Finish)$/, null],
  [/^(Compatible with|Compatibility)$/, 'Compatible with'],
  [/^(Power|Input|Input Voltage|Power Input|Power Supply|Working Voltage|Voltage|Input Power)$/, 'Power', 'power'],
  [/^Battery$/, 'Battery', 'battery'],
  [/^Output( Voltage)?$/, 'Output'],
  [/^IR Control Distance$/, 'Infrared range'],
  [/^RF Frequency$/, 'RF'],
  [/^Radar Frequency$/, 'Radar'],
  [/^(Detection Range|Detection Distance)$/, 'Range'],
  [/^Detection Angle$/, 'Angle'],
  [/^(Light Sensing Range|Light Sensitivity Range)$/, 'Light sensing'],
  [/^Temperature Measurement Range$/, 'Reads temperature'],
  [/^Humidity Measurement Range$/, 'Reads humidity'],
  [/^Supported Device Types$/, 'DALI types'],
  [/^Compatible Brands$/, 'VRV/VRF brands'],
];
const ACRONYM = /^(IP|IR|RF|LED|USB|AV|DALI|HVAC|RH|LUX|AC|DC|KNX|CCT|RGB|LAN|PS|RTC|\(Tc\)|\(W)/;
const sentenceCase = label => label.split(' ').map((w, i) => (i === 0 || ACRONYM.test(w) ? w : w.toLowerCase())).join(' ');
// The base rows from data.mjs, renamed for the dealer table.
const RENAME = { Size: 'Dimensions', 'Wall box': 'Back box', 'Box modules': 'Back box' };
const ORDER = ['Protocol', 'Network', 'Buttons', 'Channels', 'Load', 'Direct load', 'Fan channel', 'Socket', 'Sockets', 'USB', 'Smart or plain', 'Output',
  'Devices', 'DALI types', 'Range', 'Angle', 'Light sensing', 'Infrared range', 'RF', 'Radar', 'Display', 'Reads temperature', 'Reads humidity',
  'Power', 'Battery', 'Back box', 'Dimensions', 'With base', 'Plate', 'Shell depth', 'Magnet', 'Installation', 'Neutral', 'Operating temperature', 'Humidity'];
const LAST = ['Range per hop', 'Compatible with', 'VRV/VRF brands'];

function dataPairs(raw) {
  const ks = (String(raw?.description?.technical ?? '').split('Key Specifications')[1] ?? '').split('\n')
    .map(l => l.match(/^- ([^:]+):\s*(.+)$/)).filter(Boolean).map(m => [m[1].trim(), m[2].trim()]);
  const summary = String(raw?.specs?.summary ?? '').split('|').map(x => x.trim()).filter(x => x.includes(':'))
    .map(x => [x.slice(0, x.indexOf(':')).trim(), x.slice(x.indexOf(':') + 1).trim()]);
  return [...ks, ...summary];
}

/** Back box for a wall product: the box fact (TAC), the module count (TOQ), the Layer depth, or none for battery and DIN. */
function backBox(prod, raw, book) {
  const inst = String(raw?.specs?.installation ?? '');
  const wall = specOf(prod, 'Wall box'), mods = specOf(prod, 'Box modules');
  if (wall) return wall.status === 'pending' ? pendRow(X.PRODUCT.backBox) : { label: X.PRODUCT.backBox, value: wall.value, status: wall.status };
  if (mods) return mods.status === 'pending' ? pendRow(X.PRODUCT.backBox) : { label: X.PRODUCT.backBox, value: `${mods.value} modular box`, status: mods.status };
  if (/wireless/i.test(inst)) return { label: X.PRODUCT.backBox, value: X.PRODUCT.noBox, status: 'data' };
  if (/^DIN rail/i.test(inst)) return { label: X.PRODUCT.backBox, value: X.PRODUCT.din, status: 'data' };
  if (prod.family === 'layer') {
    const depth = book.facts?.layer_box_depth;
    return depth?.status === 'confirmed' ? { label: X.PRODUCT.backBox, value: depth.value, status: 'confirmed' } : pendRow(X.PRODUCT.backBox);
  }
  return pendRow(X.PRODUCT.backBox, 'box_missing');
}

/**
 * Every spec row for a product: the book's rows (facts win), then every other data row from the spec summary and the
 * Key Specifications, folded by CANON so a figure that a fact overrides never prints from the data. Wall products get
 * fixed Back box and Dimensions rows; every product ends with the warranty.
 */
export function fullSpecs(prod, raw, book, o) {
  const rows = [];
  const has = label => rows.some(r => r.label === label);
  const factFields = new Set(o.factFields?.get(prod.sku) ?? []);
  // Lume's network is still being confirmed (lume_protocol); its data line names no protocol.
  if (prod.family === 'lume' && book.facts?.lume_protocol?.status !== 'confirmed') rows.push(pendRow('Protocol', 'lume'));
  else if (raw?.protocol) rows.push({ label: 'Protocol', value: raw.protocol, status: 'data' });
  for (const r of prod.specs) {
    const label = RENAME[r.label] ?? r.label;
    if (label === 'Back box' || has(label)) continue;
    rows.push({ ...r, label, value: r.status === 'pending' ? r.value : data(r.value) });
  }
  for (const [key, value] of dataPairs(raw)) {
    const hit = CANON.find(([re]) => re.test(key));
    if (hit && hit[1] === null) continue;
    const [, label = sentenceCase(key), field, open] = hit ?? [];
    if (open) { if (!has(label)) rows.push(pendRow(label, open)); continue; }
    if (field === 'lan_devices' && factFields.has(field)) continue;
    if (field && factFields.has(field)) continue;
    if (has(label)) {
      // The Key Specifications protocol line is the fuller one (Convergia, Core Matter): keep it in place of the short one.
      const at = rows.findIndex(r => r.label === label);
      if (label === 'Protocol' && rows[at].status === 'data' && value.length > rows[at].value.length && !/^Zigbee$/.test(value)) rows[at] = { ...rows[at], value: data(value) };
      continue;
    }
    rows.push({ label, value: data(value), status: 'data' });
  }
  if (WALL.has(prod.family)) {
    rows.push(backBox(prod, raw, book));
    if (!has('Dimensions')) rows.push(pendRow('Dimensions', 'dims_missing'));
  }
  const rank = r => { const i = ORDER.indexOf(r.label); const j = LAST.indexOf(r.label); return i !== -1 ? i : j !== -1 ? 1000 + j : 500; };
  const sorted = rows.filter(r => r.value !== '').sort((a, b) => rank(a) - rank(b));
  const years = book.facts?.warranty?.status === 'confirmed' ? book.facts.warranty.value.match(/^\d+ years?\b/)?.[0] : null;
  if (years) sorted.push({ label: X.PRODUCT.warranty, value: `${years}${factText(book.facts, 'warranty_extendable') ? ', extendable with an add-on' : ''}`, status: 'confirmed' });
  return sorted;
}

const dl = (rows, o, cls = 'dspec') => `<dl class="${cls}">${visible(rows, o.draft).map(r => `<div><dt>${esc(r.label)}</dt><dd${r.status === 'pending' ? ' class="pending"' : ''}>${esc(r.status === 'pending' ? r.value : units(r.value))}</dd></div>`).join('')}</dl>`;

// --- Product page -----------------------------------------------------------------------------------

/** 3–5 feature icons, all read from the spec rows. */
function features(prod, rows) {
  const get = l => rows.find(r => r.label === l && r.status !== 'pending');
  const out = [];
  const proto = get('Protocol')?.value ?? '';
  if (/Wi-?Fi/i.test(proto) && !/Zigbee/i.test(proto)) out.push(['wifi', 'Wi-Fi 2.4 GHz']);
  else if (/Zigbee/i.test(proto)) out.push(['network', /Wi-?Fi/i.test(proto) ? 'Wi-Fi and Zigbee' : 'Zigbee 3.0']);
  const ch = get('Channels')?.value;
  if (ch && /^0\b/.test(ch)) out.push(['grid', 'No relay']);
  else if (ch && /^\d+$/.test(ch)) out.push(['grid', `${ch} ${ch === '1' ? 'channel' : 'channels'}`]);
  else if (ch && /^\d/.test(ch)) out.push(['grid', ch.replace(/\s*\(independent\)/, '').replace(/^(\d+)$/, '$1 channels')]);
  const load = get('Load');
  if (load && /\d/.test(load.value)) out.push(['bolt', units(load.value.split(',')[0])]);
  const fan = get('Fan channel');
  if (fan) out.push(['fan', units(fan.value)]);
  const sock = get('Socket');
  if (sock) out.push(['plug', `${units(sock.value)} socket`]);
  const det = get('Detection');
  if (det) out.push(['eye', det.value]);
  const ir = get('Infrared range');
  if (ir) out.push(['radio', `Infrared ${units(ir.value)}`]);
  const dev = get('Devices');
  if (dev && /\d/.test(dev.value)) out.push(['cpu', dev.value]);
  const box = get('Back box');
  const inst = get('Installation')?.value ?? '';
  if (box && /86 mm/.test(box.value)) out.push(['box', '86 box']);
  else if (box && /modular/.test(box.value)) out.push(['box', box.value.replace(' box', '')]);
  else if (/battery/i.test(get('Power')?.value ?? '') || get('Battery') || /wireless/i.test(inst)) out.push(['battery', 'Battery']);
  else if (/DIN/i.test(inst)) out.push(['din', /flush/i.test(inst) ? 'Box or DIN rail' : 'DIN rail']);
  else if (/ceiling/i.test(inst)) out.push(['ceiling', 'Ceiling mount']);
  else if (/USB/.test(get('Power')?.value ?? '')) out.push(['usb', 'USB power']);
  return out.slice(0, 5);
}

/** The first sentence of the technical description, from the data; without its rating while the load is being confirmed. */
const techLine = (prod, raw) => {
  const first = String(raw?.description?.technical ?? '').split(/\n\s*\n/)[0].trim();
  const line = data(first.match(/^.*?[.](?=\s|$)/s)?.[0] ?? first);
  return specOf(prod, 'Load')?.status === 'pending' ? line.replace(/\s*(up to|of)?\s*\d+\s*(A|W)\b/g, '') : line;
};
/** The "⚠" lines of the technical description. */
const warnings = raw => String(raw?.description?.technical ?? '').split('\n').filter(l => l.includes('⚠')).map(l => data(l.replace('⚠', '').trim()));
/** Warning sentences, without any that carry a rating while the product's load is still being confirmed. */
const notes = (prod, raw) => {
  const open = specOf(prod, 'Load')?.status === 'pending';
  return warnings(raw).flatMap(w => (open ? w.split(/(?<=\.)\s+/).filter(x => !/\d\s*(A|W)\b/.test(x)) : [w])).filter(Boolean);
};

/** What the product needs, from its dependencies; a Zigbee coordinator reads as a Core gateway. */
function needsList(prod, raw, o) {
  const deps = String(raw?.dependencies ?? '').split(/\.\s+/).map(s => s.replace(/\.$/, '').trim()).filter(Boolean)
    .map(s => (/^Zigbee coordinator or hub$/i.test(s) ? X.PRODUCT.core : data(s)));
  const items = deps.map(text => ({ text }));
  const neutral = visible([specOf(prod, 'Neutral')], o.draft)[0];
  if (neutral) items.push({ text: `Neutral: ${neutral.value}`, pending: neutral.status === 'pending' });
  return `<ul class="dneeds">${items.map(i => `<li${i.pending ? ' class="pending"' : ''}>${esc(i.text)}</li>`).join('')}</ul>`;
}

export function dealerProductPage(prod, raw, book, o) {
  const rows = fullSpecs(prod, raw, book, o);
  const kind = diagramKind(prod);
  const feats = features(prod, rows).map(([id, t]) => `<li>${icon(id)}<span>${esc(t)}</span></li>`).join('');
  const warn = notes(prod, raw).map(w => `<li>${icon('warn')}<span>${esc(w)}</span></li>`).join('');
  // Layer: the exploded view (box, module, plate) from the customer pages, where there is one; else the render.
  const exploded = LAYER_VIEW[prod.name]?.box && roomSrc(o.rooms?.[LAYER_VIEW[prod.name].box], o);
  const art = exploded ? `<img class="dp-exploded" src="${esc(exploded)}" alt="${esc(prod.name)} between the wall box and the switch plate">`
    : WHITE_CASING.has(prod.name) ? onMaterial(prod, o, 'stone', 'dp-mat') : shot(prod, 'dp-shot');
  const shown = visible(rows, o.draft);
  const fin = finishBlock(prod, o);
  const half = Math.ceil(shown.length / 2);
  return section(`d-prod fam-${prod.family}${fin ? '' : ' nofin'}" data-product="${esc(prod.sku)}" data-diagram="${kind}`, `<div class="dp-left">
    <div class="dp-stage">${art}</div>
    ${fin}
    ${worksWith(prod, o)}
  </div>
  <div class="dp-right">
    <div class="label">${esc(RANGE[prod.family] ?? prod.family)}</div>
    <h2>${esc(prod.name)}</h2>
    <p class="dp-line">${esc(techLine(prod, raw))}</p>
    <ul class="dp-feat">${feats}</ul>
    <div class="dp-how"><div class="label sub">${esc(X.PRODUCT.how)}</div><figure class="dp-dg">${drawingFor(prod)}</figure></div>
    <div class="dp-cols">
      <div class="dp-specs"><div class="label sub">${esc(X.PRODUCT.specs)}</div><div class="dp-two">${dl(shown.slice(0, half), o)}${dl(shown.slice(half), o)}</div></div>
      <div class="dp-side">
        ${warn ? `<div class="label sub">${esc(X.PRODUCT.notes)}</div><ul class="dwarn">${warn}</ul>` : ''}
        <div class="label sub">${esc(X.PRODUCT.needs)}</div>${needsList(prod, raw, o)}
      </div>
    </div>
  </div>`, prod.name);
}

// --- Opening pages ------------------------------------------------------------------------------------

function editionDate(o) {
  return o.editionDate ?? new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });
}

export function dealerCover(book, o) {
  const hero = named(book, [X.COVER.hero])[0];
  return section('d-cover', `${mark(o)}
  <div class="dc-text"><div class="label">${esc(X.COVER.label)}</div><h1>${X.COVER.title.map(esc).join('<br>')}</h1><p class="lede">${esc(X.COVER.sub)}</p>
  <p class="dc-ed">Edition of ${esc(editionDate(o))}</p></div>
  <div class="dc-band">${hero ? shot(hero, 'dc-shot') : ''}</div>`, null);
}

export function dealerContents(book, o) {
  const T = X.CONTENTS;
  const art = id => {
    const x = T.thumbs[id] && named(book, [T.thumbs[id]])[0];
    if (x) return thumbArt(x, o, 'ix-shot');
    return T.icons[id] ? `<span class="ix-icon">${icon(T.icons[id])}</span>` : '';
  };
  const rows = T.chapters.map(([id, h, line]) => `<li class="ix" data-ch="${id}"><span class="ix-art">${art(id)}</span><span class="ix-t"><b>${esc(h)}</b><span>${esc(line)}</span></span><span class="cref" data-ch="${id}"></span></li>`).join('');
  return section('contents d-contents', `<div class="label">${esc(T.label)}</div><h2>${esc(T.title)}</h2>
  <ol class="ixl">${rows}</ol>`, T.label);
}

// --- The system ---------------------------------------------------------------------------------------

const imgOf = (book, names) => Object.fromEntries(names.map(n => [n, named(book, [n])[0]]).filter(([, x]) => x?.thumb || x?.photo).map(([n, x]) => [n, fileUrl(x.thumb ?? x.photo)]));

export function systemPage(book, o) {
  const S = X.SYSTEM, R = S.rules;
  const matterDevices = factText(book.facts, 'core_matter_devices');
  const local = factText(book.facts, 'local_only');
  const offline = book.facts?.offline;
  const rows = [
    [R.coverage, esc(factText(book.facts, 'hub_coverage') ?? '') || pend('core_lan_devices', o)],
    [R.devices, `${matterDevices ? `Core Matter: ${esc(matterDevices)}. ` : ''}Core LAN: ${pend('core_lan_devices', o) || ''}`],
    [R.mesh, esc(R.meshText)],
    [R.walls, esc(R.wallsText)],
    [R.hop, pend('range_per_hop', o)],
    [R.channel, esc(R.channelText)],
    [R.local, esc(local ?? '')],
    [R.offline, offline?.status === 'confirmed' ? esc(sentence(offline.value)) : pend('offline', o)],
    [S.lumeNote, book.facts?.lume_protocol?.status === 'confirmed' ? esc(book.facts.lume_protocol.value) : pend('lume', o)],
  ].filter(([, v]) => v && !/^Core LAN: $/.test(v));
  const img = imgOf(book, ['TAC 6+', 'TOQ 10T', 'Layer Relay 1', 'Aware Wave Pro', 'Core Matter', 'Core LAN', 'Convergia', 'Reach IR Pro', 'Interface 10', 'Core VRV', 'Core DALI']);
  return section('d-system', `<div class="ds-text"><div class="label">${esc(S.label)}</div><h2>${esc(S.title)}</h2><p class="lede">${esc(S.lede)}</p>
    <dl class="drules">${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join('')}</dl></div>
  <figure class="ds-map">${D.systemMap({ l: S.dg, img })}</figure>`, S.label);
}

export function coresPage(book, o) {
  const C2 = X.CORES;
  const rows = famProducts(book, 'core').map(x => {
    const raw = o.raw.get(x.sku);
    const r = visible(fullSpecs(x, raw, book, o), o.draft);
    const get = l => r.find(y => y.label === l);
    const connects = [get('Protocol'), get('Network')].filter(Boolean).map(y => y.value).join('; ');
    return `<tr><td class="nm"><div class="modc">${thumbArt(x, o, 'thumb')}<b>${esc(x.name)}</b>${pageRef(x.sku)}</div></td><td>${esc(C2.rows[x.name] ?? '')}</td><td>${esc(data(connects))}</td>
      <td>${cell(get('Devices'))}</td><td>${cell(get('Power'))}</td><td>${esc(data(raw?.specs?.installation ?? ''))}</td><td>${cell(get('Dimensions'))}</td></tr>`;
  }).join('');
  return section('d-table d-cores', `<div class="label">${esc(C2.label)}</div><h2>${esc(C2.title)}</h2><p class="lede">${esc(C2.lede)}</p>
  <table class="dt"><colgroup><col style="width:210px"><col style="width:260px"><col style="width:270px"><col style="width:150px"><col style="width:150px"><col><col style="width:150px"></colgroup>
  <thead><tr>${C2.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>
  <p class="dnote">${esc(C2.note)}</p>`, C2.label);
}

export function protocolsPage(book, o) {
  const P2 = X.PROTOCOLS;
  const matter = book.facts?.matter?.status === 'confirmed';
  const selfHost = factText(book.facts, 'self_hosting');
  const lumeOpen = book.facts?.lume_protocol?.status !== 'confirmed';
  const tick = (ok, text) => (ok ? `<span class="yes">${esc(text)}</span>` : `<span class="no">${esc(P2.none)}</span>`);
  const rows = X.ORDER.map(id => {
    const f = book.families.find(x => x.id === id);
    const items = famProducts(book, id);
    if (!f || !items.length) return '';
    const raws = items.map(x => o.raw.get(x.sku));
    const protos = [...new Set(raws.map(r => r?.protocol).filter(Boolean))];
    const zigbee = protos.some(x => /Zigbee/.test(x));
    const lume = id === 'lume' && lumeOpen;
    const net = lume ? pend('lume', o) : esc(protos.map(data).join(' · '));
    const as = raws.flatMap(r => r?.assistants ?? []).join(' ');
    const viaCore = zigbee && matter ? `<span class="yes">${esc(P2.via)}</span>` : lume ? pend('lume', o) : `<span class="no">${esc(P2.none)}</span>`;
    const ha = zigbee && selfHost ? `<span class="yes">${esc(P2.selfHosted)}</span>` : lume ? pend('lume', o) : pend('third_party', o) || `<span class="no">${esc(P2.none)}</span>`;
    return `<tr><td class="nm">${esc(f.name)}<small>${esc(f.line)}</small></td><td>${net}</td><td>${viaCore}</td><td>${tick(/Alexa/.test(as), P2.data)}</td><td>${tick(/Google/.test(as), P2.data)}</td><td>${viaCore}</td><td>${ha}</td></tr>`;
  }).join('');
  const mixing = book.facts?.mixing_brands?.status === 'confirmed' ? sentence(book.facts.mixing_brands.value) : '';
  const logoRow = `<div class="dlogos">${[['zigbee', 'Zigbee 3.0'], ['amazonalexa', 'Alexa'], ['googlehome', 'Google Home'], ['apple', 'Apple Home'], ['homeassistant', 'Home Assistant']]
    .map(([id, n]) => `<span><img src="${esc(asset(o, `logos/${id}.svg`))}" alt="">${esc(n)}</span>`).join('')}<span class="matter">Matter</span></div>`;
  return section('d-table d-protocols', `<div class="label">${esc(P2.label)}</div><h2>${esc(P2.title)}</h2><p class="lede">${esc(P2.lede)}</p>
  ${logoRow}
  <table class="dt"><colgroup><col style="width:230px"><col><col style="width:170px"><col style="width:120px"><col style="width:130px"><col style="width:170px"><col style="width:160px"></colgroup>
  <thead><tr>${P2.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>
  <dl class="drules wide"><div><dt>${esc(P2.mixing)}</dt><dd>${esc(mixing)}</dd></div><div><dt>${esc(P2.thirdParty)}</dt><dd>${pend('third_party', o)}</dd></div></dl>`, P2.label);
}

export function integrationsPage(book, o) {
  const I = X.INTEGRATIONS;
  const rows = I.rows.map(r => {
    const covers = r.fact ? (factText(book.facts, r.fact) ? `${esc(r.covers)}. ${esc(sentence(factText(book.facts, r.fact)))}` : esc(r.covers)) : esc(r.covers);
    const notes = r.pending ? pend(r.pending, o) : esc([r.notes, r.extra].filter(Boolean).join(' '));
    if (r.pending && !o.draft) return '';
    return `<tr><td class="nm">${esc(r.name)}</td><td>${esc(r.through)}</td><td>${covers}</td><td>${notes}</td></tr>`;
  }).join('');
  return section('d-table d-integrations', `<div class="label">${esc(I.label)}</div><h2>${esc(I.title)}</h2><p class="lede">${esc(I.lede)}</p>
  <table class="dt"><colgroup><col style="width:280px"><col style="width:230px"><col><col style="width:380px"></colgroup>
  <thead><tr>${I.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>`, I.label);
}

export function choosingPage(book, o) {
  const C3 = X.CHOOSING;
  const rows = C3.rows.map(r => {
    const items = named(book, r.products);
    if (!items.length) return '';
    let rating = '';
    if (r.rating) {
      const x = named(book, [r.rating[0]])[0];
      const row = x && visible([fullSpecs(x, o.raw.get(x.sku), book, o).find(y => y.label === r.rating[1])], o.draft)[0];
      rating = row ? `${cell(row)}<small>${esc(x.name)}</small>` : '';
    }
    const note = `${esc(r.note)}${r.pending ? ` ${pend(r.pending, o)}` : ''}`;
    return `<tr><td class="job">${esc(r.load)}</td><td class="mods">${items.map(x => `<span class="mod"><b>${esc(x.name)}</b>${pageRef(x.sku)}</span>`).join('')}</td><td>${rating}</td><td class="note">${note}</td></tr>`;
  }).join('');
  return section('d-table d-choosing', `<div class="label">${esc(C3.label)}</div><h2>${esc(C3.title)}</h2>
  <table class="dt pick"><colgroup><col style="width:250px"><col><col style="width:230px"><col style="width:420px"></colgroup>
  <thead><tr>${C3.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>`, C3.label);
}

export function electricianPage(book, o) {
  const E = X.ELECTRICIAN;
  // The neutral per model is a product fact: Confirming while any wall product's neutral is still pending.
  const neutralOpen = [...book.products.values()].some(x => specOf(x, 'Neutral')?.status === 'pending');
  const sub = it => (it.pending && neutralOpen && o.draft ? `<p class="sub">${esc(it.pendingLabel)}: <span class="pending">Confirming</span></p>` : '');
  const cards = E.items.map(it => `<div class="dcheck">${icon(it.icon)}<div><h3>${esc(it.title)}</h3>${p(it.body)}${sub(it)}</div></div>`).join('');
  return section('d-electrician', `<div class="head2"><div><div class="label">${esc(E.label)}</div><h2>${esc(E.title)}</h2></div><p class="lede">${esc(E.lede)}</p></div>
  <div class="dchecks">${cards}</div>`, E.label);
}

export function boxesPage(book, o) {
  const B = X.BOXES;
  const blocks = B.families.map(id => {
    const f = book.families.find(x => x.id === id);
    const rows = famProducts(book, id).map(x => {
      const r = fullSpecs(x, o.raw.get(x.sku), book, o);
      const get = l => visible([r.find(y => y.label === l)], o.draft)[0];
      return `<tr><td class="nm">${esc(x.name)}</td><td>${cell(get(X.PRODUCT.backBox))}</td><td>${cell(get('Dimensions'))}</td><td>${cell(get('Neutral'))}</td></tr>`;
    }).join('');
    return { n: famProducts(book, id).length, html: `<tr class="fam"><td colspan="4">${esc(f?.name ?? id)}</td></tr>${rows}` };
  });
  // Two columns: TAC and Interface on the left, TOQ and Layer on the right.
  const col = parts => `<table class="dt dense"><colgroup><col style="width:150px"><col><col style="width:200px"><col style="width:100px"></colgroup><thead><tr>${B.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${parts.map(b => b.html).join('')}</tbody></table>`;
  return section('d-table d-boxes', `<div class="label">${esc(B.label)}</div><h2>${esc(B.title)}</h2><p class="lede">${esc(B.lede)}</p>
  <div class="dcols2">${col([blocks[0], blocks[2]])}${col([blocks[1], blocks[3]])}</div>`, B.label);
}

export function setupPage(book, o) {
  const S = X.SETUP;
  const who = [...S.facts.map(([k, f]) => [k, factText(book.facts, f)]).filter(([, v]) => v).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(sentence(v))}</dd></div>`),
    ...S.open.map(([k, key]) => (o.draft ? `<div><dt>${esc(k)}</dt><dd>${pend(key, o)}</dd></div>` : ''))].join('');
  const local = factText(book.facts, 'local_only');
  return section('d-setup', `<div class="text"><div class="label">${esc(S.label)}</div><h2>${esc(S.title)}</h2><p class="lede">${esc(S.lede)}</p>
    <ol class="steps-v">${S.steps.map(([h, t]) => `<li><h3>${esc(h)}</h3>${p(t)}</li>`).join('')}</ol></div>
  <div class="side">${local ? `<div class="card dcard"><div class="label sub">Local-only setup</div>${p(sentence(local))}</div>` : ''}
    ${who ? `<div class="card dcard"><div class="label sub">${esc(S.who)}</div><dl class="drules">${who}</dl></div>` : ''}
    <div class="card dcard"><div class="label sub">Apple Home</div>${p(factText(book.facts, 'matter') ?? '')}</div></div>`, S.label);
}

// --- Ranges -------------------------------------------------------------------------------------------

export function rangeOpener(book, id, o) {
  const f = book.families.find(x => x.id === id);
  const R = X.RANGES[id];
  const items = famProducts(book, id).map(x => [x, data(o.raw.get(x.sku)?.device_type ?? '')]);
  const src = roomSrc(o.rooms?.[R.photo], o, true);
  return section(`d-open fam-${id}`, `${src ? `<img class="do-photo" src="${esc(src)}" alt="">` : '<div class="do-photo"></div>'}
  <div class="do-text"><div class="label">${esc(RANGE[id] ?? f.name)}</div><h2 class="name">${esc(f.name)}</h2><p class="lede">${esc(R.lede)}</p>
  ${rangeIndex(items, o, items.length > 6 ? 3 : 2, X.INDEX_LABEL)}</div>`, f.name);
}

// --- Appendix -----------------------------------------------------------------------------------------

const APPX_ROWS = 20;
export function appendix(book, o) {
  const A = X.APPENDIX;
  const pick = (r, ...labels) => labels.map(l => r.find(y => y.label === l)).find(Boolean);
  const lines = X.ORDER.flatMap(id => {
    const f = book.families.find(x => x.id === id);
    const items = famProducts(book, id);
    if (!items.length) return [];
    return [{ fam: f.name }, ...items.map(x => {
      const r = visible(fullSpecs(x, o.raw.get(x.sku), book, o), o.draft);
      const cols = [pick(r, 'Protocol'), pick(r, 'Channels', 'Buttons'), pick(r, 'Load', 'Output', 'Devices'), pick(r, 'Power', 'Battery'), pick(r, X.PRODUCT.backBox), pick(r, 'Dimensions'), pick(r, 'Installation')];
      return { html: `<tr><td class="nm">${esc(x.name)}</td>${cols.map(c => `<td>${cell(c)}</td>`).join('')}</tr>` };
    })];
  });
  // Balanced pages of at most APPX_ROWS rows; a range heading never ends a page.
  const per = Math.ceil(lines.length / Math.ceil(lines.length / APPX_ROWS));
  const pages = [];
  let chunk = [];
  for (const l of lines) {
    if (chunk.length >= per || (l.fam && chunk.length >= per - 1)) { pages.push(chunk); chunk = []; }
    chunk.push(l);
  }
  if (chunk.length) pages.push(chunk);
  return pages.map((rows, i) => section('d-table d-appendix', `<div class="label">${esc(A.label)}</div><h2>${esc(i ? A.more : A.title)}</h2>
  <table class="dt dense"><colgroup><col style="width:150px"><col style="width:170px"><col style="width:140px"><col style="width:220px"><col style="width:180px"><col style="width:190px"><col style="width:180px"><col></colgroup>
  <thead><tr>${A.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead>
  <tbody>${rows.map(l => (l.fam ? `<tr class="fam"><td colspan="8">${esc(l.fam)}</td></tr>` : l.html)).join('')}</tbody></table>`, A.label));
}

// --- Partner programme, support and back ------------------------------------------------------------

export function partnerOrder(book, o) {
  const P3 = X.PARTNER.order;
  const signup = book.facts?.partner_signup?.status === 'confirmed';
  return section('d-partner d-order', `<div class="text"><div class="label">${esc(X.PARTNER.label)}</div><h2>${esc(P3.title)}</h2><p class="lede">${esc(P3.lede)}</p>
    ${signup ? `<ol class="steps-v">${P3.steps.map(([h, t]) => `<li><h3>${esc(h)}</h3>${p(t)}</li>`).join('')}</ol>` : ''}</div>
  <div class="dpo-band"><div class="dpo-site">${esc(P3.site)}</div><p>${esc(signup ? sentence(book.facts.partner_signup.value) : '')}</p></div>`, X.PARTNER.label);
}

/** The partner services fact as list items: "a, b, c and d" reads as four rows, each starting with a capital. */
const serviceItems = v => v.replace(/\.$/, '').split(/,\s*|\s+and\s+/).filter(Boolean).map(x => x[0].toUpperCase() + x.slice(1));

export function partnerServices(book, o) {
  const S = X.PARTNER.services;
  const kits = factText(book.facts, 'demo_kits');
  const centre = factText(book.facts, 'experience_centre');
  const services = factText(book.facts, 'partner_services');
  const kitArt = named(book, S.kitItems).map(x => thumbArt(x, o, 'kit')).join('');
  return section('d-partner d-services', `<div class="label">${esc(X.PARTNER.label)}</div><h2>${esc(S.title)}</h2>
  <div class="dsv">
    ${kits ? `<div class="card dcard"><div class="dkits">${kitArt}</div><h3>${esc(S.kits)}</h3>${p(sentence(kits))}</div>` : ''}
    ${centre ? `<div class="card dcard">${icon('store')}<h3>${esc(S.centre)}</h3>${p(sentence(centre))}</div>` : ''}
    ${services ? `<div class="card dcard"><h3>${esc(S.help)}</h3><ul class="dsvc">${serviceItems(services).map((t, i) => `<li>${icon(S.list[i]?.[0] ?? 'tools')}<span>${esc(t)}${/estimate/i.test(t) ? `<small>${esc(S.estimates)}</small>` : ''}</span></li>`).join('')}</ul></div>` : ''}
  </div>`, X.PARTNER.label);
}

export function supportPage(book, o) {
  const S = X.SUPPORT;
  const w = book.facts?.warranty?.status === 'confirmed' ? book.facts.warranty.value : null;
  const ext = factText(book.facts, 'warranty_extendable');
  const open = S.rows.map(([k, key]) => (o.draft ? `<div><dt>${esc(k)}</dt><dd>${pend(key, o)}</dd></div>` : '')).join('');
  return section('d-support', `<div class="text"><div class="label">${esc(S.label)}</div><h2>${esc(S.title)}</h2>
    ${w ? `<p class="lede">${esc(sentence(w))}${ext ? ` ${esc(sentence(ext))}` : ''}</p>` : ''}
    <dl class="drules"><div><dt>${esc(S.contact)}</dt><dd>${esc(S.contactText)}<br>${esc(X.BACK.phone)} · <a href="${esc(dealerWhatsapp())}">WhatsApp</a> · business.smartify.in</dd></div>${open}</dl></div>
  ${(src => (src ? `<img class="dsup-photo" src="${esc(src)}" alt="">` : ''))(roomSrc(o.rooms?.oak, o, true))}`, S.label);
}

export function dealerBack(o) {
  const B = X.BACK;
  return section('d-back back', `${mark(o)}
  <div class="side"><div class="label">${esc(B.label)}</div><h1>${esc(B.title)}</h1><p class="lede">${esc(B.lede)}</p>
    <div class="cta"><a class="btn" href="https://business.smartify.in">${esc(B.portal)}</a><a class="site" href="${esc(dealerWhatsapp())}">${esc(B.button)}</a><span>${esc(B.phone)}</span><a class="site" href="https://smartify.in">smartify.in</a></div>
    <p class="note">Ref: ${esc(X.REF)}.</p></div>
  ${(src => (src ? `<img class="half" src="${esc(src)}" alt="">` : ''))(roomSrc(o.rooms?.['toq-wall'], o, true))}`, null);
}

// --- The book ----------------------------------------------------------------------------------------

const DEALER_STARTS = {
  system: ' d-system', protocols: ' d-table d-protocols', integrations: ' d-table d-integrations', choosing: ' d-table d-choosing', electrician: ' d-electrician',
  boxes: ' d-table d-boxes', setup: ' d-setup', ...Object.fromEntries(X.ORDER.map(id => [id, ` d-open fam-${id}`])),
  specs: ' d-table d-appendix', partner: ' d-partner', support: ' d-support', back: ' d-back',
};

/** The open dealer-only items a --final build refuses on. */
export const dealerPending = () => Object.keys(X.PENDING).map(k => `dealer:${k}`);

/** The dealer book. `products` is products.json (technical description, dependencies, spec summary); `facts` is facts.json
 * (which product rows a fact overrides). */
export function dealerHtml(book, { products = [], facts: factRows = [], draft = false, assetBase = 'assets', rooms = {}, finishes = {}, editionDate: ed } = {}) {
  const raw = new Map(products.map(x => [x.sku, x]));
  const factFields = new Map();
  for (const f of factRows) if (f.sku !== '*') factFields.set(f.sku, [...(factFields.get(f.sku) ?? []), f.field]);
  const o = { draft, assetBase, rooms, finishes, editionDate: ed, families: book.families, facts: book.facts, raw, factFields };
  const pages = [
    dealerCover(book, o), dealerContents(book, o),
    systemPage(book, o), coresPage(book, o), protocolsPage(book, o), integrationsPage(book, o),
    choosingPage(book, o), electricianPage(book, o), boxesPage(book, o), setupPage(book, o),
    ...X.ORDER.flatMap(id => (famProducts(book, id).length ? [rangeOpener(book, id, o), ...famProducts(book, id).map(x => dealerProductPage(x, raw.get(x.sku), book, o))] : [])),
    ...appendix(book, o),
    partnerOrder(book, o), partnerServices(book, o), supportPage(book, o), dealerBack(o),
  ].filter(Boolean);
  return assemble(pages, DEALER_STARTS, `Smartify ${X.EDITION}`, CSS);
}
