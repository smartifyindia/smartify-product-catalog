// Page templates for the customer catalogue, a magazine in the Smartify Pro look. Every page function returns
// one `<section class="page ...">` string. Prose lives in copy.mjs; product text comes from the book model.
import { readFileSync } from 'node:fs';
import { esc, asset, section, mark, roomSrc, shot, onMaterial, visible, specRow, specList, factRow, specOf, productsOf, named, unique, units, logos, pageRef, rangeIndex } from './ui.mjs';
import * as C from './copy.mjs';
import * as D from './diagrams.mjs';
import { productPages, rangeProducts, leader } from './product-pages.mjs';
import { WHITE_CASING } from './product-copy.mjs';

export { esc } from './ui.mjs';

const STYLES = readFileSync(new URL('./styles.css', import.meta.url), 'utf8');
const FONTS = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap';
const WHATSAPP = 'https://wa.me/917949121212?text=';

/** A book-wide fact row, in the copy rule's wording when the fact still reads as expected. */
const fact = (facts, field, label) => {
  const row = factRow(facts, field, label);
  const [was, now] = C.FACT_WORDING[field] ?? [];
  return row && row.status !== 'pending' && row.value === was ? { ...row, value: now } : row;
};
const sentence = v => (/[.!?]$/.test(v) ? v : `${v}.`);
const p = text => (text ? `<p>${esc(text)}</p>` : '');
/** Escaped text with hyphenated words ("add-on", "5-year") kept on one line. */
const keep = text => esc(text).replace(/[\w.]+(?:-[\w.]+)+/g, w => `<span class="nw">${w}</span>`);

/** A full-bleed photo page, with a small tag or a card in the corner. */
export function photoPage(room, o = {}, { tag, title, body, folio = null } = {}) {
  const src = roomSrc(room, o);
  if (!src) return '';
  const caption = title
    ? `<div class="photo-card card"><h3>${esc(title)}</h3>${p(body)}</div>`
    : tag ? `<div class="photo-tag">${esc(tag)}</div>` : '';
  return section('photo', `<img class="bleed" src="${esc(src)}" alt="">\n  ${caption}`, folio);
}

/** A small render; a white casing goes on a stone tile so it does not wash out on white paper. */
const thumb = (x, o, cls) => (WHITE_CASING.has(x.name) ? onMaterial(x, o, 'stone', cls) : shot(x, cls));

/** Hidden hardware: small renders in a quiet grid, never a hero. */
function quietGrid(items, o, label, cols = 4, material = null) {
  const art = prod => (material ? onMaterial(prod, o, material, 'qc-mat') : shot(prod));
  const cells = items.map(([prod, line]) => (prod ? `<figure class="qc">${art(prod)}<figcaption><b>${esc(prod.name)}</b><span>${esc(line ?? '')}</span>${pageRef(prod.sku)}</figcaption></figure>` : ''));
  return `<div class="quiet"><div class="label">${esc(label)}</div><div class="qgrid c${cols}">${cells.join('')}</div></div>`;
}

// --- Opening ---------------------------------------------------------------

export function cover(o = {}) {
  const src = roomSrc(o.rooms?.cover, o);
  return section('cover', `${src ? `<img class="bleed" src="${esc(src)}" alt="">` : ''}
  ${mark(o)}
  <div class="title"><h1>${C.COVER.title.map(esc).join('<br>')}</h1><div class="label">${esc(C.COVER.label)}</div></div>`, null);
}

/** Page 2: a full-bleed room with a short, quiet block of type. No brand name, no products. */
export function promise(facts = {}, o = {}) {
  const P = C.PROMISE;
  const src = roomSrc(o.rooms?.[P.photo], o);
  return section('open', `${src ? `<img class="bleed" src="${esc(src)}" alt="">` : ''}
  <div class="quiet-type"><h2>${esc(P.title)}</h2><p class="lede">${esc(P.lede)}</p></div>`, null);
}

/** The proof figures as a quiet line: since, homes, cities and rating, from facts.json (the warranty has its own line above). */
function proofLine(facts, o) {
  const proof = visible(['founded', 'homes', 'cities', 'google_rating'].map(f => factRow(facts, f, f)), o.draft).map(r => r.value);
  return proof.length ? `<div class="proof">${proof.map((x, i) => (i === 0 ? `<b>${esc(x)}</b>` : esc(x))).join(' &nbsp;·&nbsp; ')}</div>` : '';
}

/** Which page each chapter starts on: the first page matching the chapter, or the photo page just before it. */
export const CHAPTER_START = {
  scenes: ' scene-strip', tac: ' range-open', toq: ' range toq', interface: ' range-wide', layer: ' explain layer-how',
  lume: ' explain dimming', reach: ' light', aware: ' explain sensors', how: ' explain stack', core: ' range core',
  privacy: ' photo privacy', specs: ' specs-page', prices: ' prices', back: ' back',
};
export function chapterPages(pages, starts = CHAPTER_START) {
  const cls = pages.map(h => h.slice(h.indexOf('class="page') + 11));
  const out = {};
  for (const [id, start] of Object.entries(starts)) {
    const i = cls.findIndex(c => c.startsWith(start));
    if (i < 0) continue;
    out[id] = (cls[i - 1]?.startsWith(' photo"') ? i : i + 1);
  }
  return out;
}

/** The contents page: chapter, a plain line and the page number, filled in by bookHtml. Entries with no page are dropped. */
export function contents(book, o = {}) {
  const T = C.CONTENTS;
  const thumbs = Object.fromEntries(Object.entries(T.thumbs).map(([id, name]) => [id, named(book, [name])[0]]));
  const art = id => (thumbs[id] ? thumb(thumbs[id], o, 'ix-shot') : T.icons[id] ? `<span class="ix-icon">${icon(T.icons[id])}</span>` : '');
  const rows = T.chapters.map(([id, h, line]) => `<li class="ix" data-ch="${id}"><span class="ix-art">${art(id)}</span><span class="ix-t"><b>${esc(h)}</b><span>${esc(line)}</span></span><span class="cref" data-ch="${id}"></span></li>`).join('');
  return section('contents', `<div class="label">${esc(T.label)}</div><h2>${esc(T.title)}</h2>
  <ol class="ixl">${rows}</ol>`, T.label);
}

export const ICONS = {
  wall: '<rect x="5" y="3" width="14" height="18" rx="1.5"/><rect x="9" y="7" width="6" height="10" rx=".8"/>',
  phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18.5h2"/>',
  voice: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  home: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><rect x="10" y="14" width="4" height="6"/>',
  shield: '<path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6Z"/><path d="m9 12 2 2 4-4"/>',
  scenes: '<circle cx="9" cy="10" r="4"/><path d="M9 3v1.5M9 15.5V17M2 10h1.5M14.5 10H16M4 5l1 1M13 14l1 1M4 15l1-1M13 6l1-1"/><path d="M18 13a4 4 0 1 0 3 6.5A4.5 4.5 0 0 1 18 13Z"/>',
  network: '<circle cx="12" cy="12" r="2.5"/><circle cx="4.5" cy="5" r="1.8"/><circle cx="19.5" cy="5" r="1.8"/><circle cx="4.5" cy="19" r="1.8"/><circle cx="19.5" cy="19" r="1.8"/><path d="m6 6.4 4.2 4M18 6.4l-4.2 4M6 17.6l4.2-4M18 17.6l-4.2-4"/>',
  table: '<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M3 9h18M3 14h18M9 4v16"/>',
  rupee: '<path d="M7 5h10M7 9h10M7 5h3.5a4 4 0 0 1 0 8H7l7 6"/>',
  chat: '<path d="M4 5h16v11H9l-5 4Z"/><path d="M8 9.5h8M8 12.5h5"/>',
  sensor: '<circle cx="12" cy="12" r="3"/><path d="M6.3 6.3a8 8 0 0 0 0 11.4M17.7 6.3a8 8 0 0 1 0 11.4M3.5 3.5a12 12 0 0 0 0 17M20.5 3.5a12 12 0 0 1 0 17"/>',
};
export const icon = id => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[id]}</svg>`;

/** Book-wide facts as plain sentences: the warranty with its add-on line, and the local-only setup. */
const warrantyLine = facts => {
  const w = facts?.warranty?.status === 'confirmed' ? facts.warranty.value : null;
  const ext = fact(facts, 'warranty_extendable', 'ext');
  return w ? `Warranty: ${w}.${ext && ext.status !== 'pending' ? ` ${sentence(ext.value)}` : ''}` : '';
};
const localLine = facts => (facts?.local_only?.status === 'confirmed' ? sentence(facts.local_only.value) : '');

/** A short summary after the promise: a room photo on the left, a few plain lines on the right. No diagram, no table. */
export function summary(facts = {}, o = {}) {
  const S = C.SUMMARY;
  const src = roomSrc(o.rooms?.[S.photo], o, true);
  const lines = [
    [`${logos(o, ['amazonalexa', 'googlehome', 'apple'])}`, S.works],
    [`<img class="glyph" src="${esc(asset(o, 'logos/zigbee.svg'))}" alt="">`, S.open],
    [icon('home'), localLine(facts)],
    [icon('shield'), warrantyLine(facts)],
  ].filter(([, t]) => t);
  return section('split summary', `${src ? `<img class="half" src="${esc(src)}" alt="">` : ''}
  <div class="side"><div class="label">${esc(S.label)}</div><h2>${esc(S.title)}</h2>
    <ul class="glance">${lines.map(([art, t]) => `<li><div class="art">${art}</div><p>${keep(t)}</p></li>`).join('')}</ul>
    ${proofLine(facts, o)}</div>`, S.label);
}

// --- Scenes ----------------------------------------------------------------

function happens(rows) {
  return `<ul class="happens card">${rows.map(([k, v]) => `<li><span>${esc(k)}</span>${esc(v)}</li>`).join('')}</ul>`;
}

function usedIn(scene, book, o) {
  const rows = scene.used.map(([n, line]) => [named(book, [n])[0], line]).filter(([x]) => x);
  if (!rows.length) return '';
  return `<div class="used"><div class="label">In this scene</div><div class="row">${rows.map(([x, line]) => `<div class="card">${thumb(x, o, 'tiny')}<div><div class="n">${esc(x.name)}</div><div class="d">${esc(line)}</div></div></div>`).join('')}</div></div>`;
}

/** Good morning: a strip photo across the top, the scene below. */
export function sceneStrip(scene, book, o = {}) {
  const strip = roomSrc(o.rooms?.[scene.strip], o);
  return section('scene-strip', `${strip ? `<img class="strip" src="${esc(strip)}" alt="">` : ''}
  <div class="body"><div><div class="label">Scene</div><h2>${esc(scene.title)}</h2><p class="trigger">${esc(scene.trigger)}</p></div>${happens(scene.happens)}</div>
  ${usedIn(scene, book, o)}`, 'Scenes');
}

/** A scene on one page: the room on the left half, what happens on the right. */
export function sceneHalf(scene, book, o = {}) {
  const src = roomSrc(o.rooms?.[scene.photo], o, true);
  return section('scene-half', `${src ? `<img class="half" src="${esc(src)}" alt="">` : ''}
  <div class="side"><div class="label">Scene</div><h2>${esc(scene.title)}</h2><p class="trigger">${esc(scene.trigger)}</p>${happens(scene.happens)}${usedIn(scene, book, o)}</div>`, 'Scenes');
}

export function triggers(o = {}) {
  const T = C.TRIGGERS;
  const src = roomSrc(o.rooms?.[T.photo], o, true);
  return section('split triggers', `${src ? `<img class="half" src="${esc(src)}" alt="">` : ''}
  <div class="side"><div class="label">${esc(T.label)}</div><h2>${esc(T.title)}</h2>${p(T.body)}
    <ul class="glance">${T.ways.map(([id, h, t]) => `<li><div class="art">${icon(id)}</div><div><h3>${esc(h)}</h3>${p(t)}</div></li>`).join('')}</ul></div>`, 'Scenes');
}

// --- Ranges ----------------------------------------------------------------

export function tacOpener(book, o = {}) {
  const tiles = C.TAC.finishTiles.map(([id, name, on]) => {
    const src = roomSrc(o.rooms?.[id], o);
    return src ? `<figure><img src="${esc(src)}" alt=""><figcaption>${esc(name)}<small>${esc(on)}</small></figcaption></figure>` : '';
  }).join('');
  const note = o.finishes?.tac?.status === 'pending' && o.draft ? '<p class="finish-note">More finishes: <span class="pending">Confirming</span></p>' : '';
  const detail = asset(o, 'details/tac-engraved.jpg');
  return section('range-open', `<div class="label">${esc(C.TAC.label)}</div>
  <h2 class="name">TAC</h2>
  <p class="lede">${esc(C.TAC.lede)}</p>
  <div class="cols">${C.TAC.cols.map(p).join('')}</div>
  <div class="lineup">${tiles}${note}</div>
  ${detail ? `<figure class="detail card"><img src="${esc(detail)}" alt=""><figcaption class="caption">${esc(C.TAC.detail)}</figcaption></figure>` : ''}
  ${rangeIndex(rangeProducts(book, 'tac').map(x => [x, C.TAC.index[x.name]]), o, 2, C.TAC.indexLabel)}`, 'TAC');
}

/** A range page: text on the left, the products on the right. */
function rangePage(cls, { label, name, lede, cols, extra = '', right, folio }) {
  return section(`range ${cls}`, `<div class="text"><div class="label">${esc(label)}</div><h2 class="name">${esc(name)}</h2><p class="lede">${esc(lede)}</p><div class="cols">${cols.map(p).join('')}</div>${extra}</div>
  <div class="right">${right}</div>`, folio);
}

const familyProducts = (book, id) => {
  const f = book.families.find(x => x.id === id);
  return f ? productsOf(f.groups.flatMap(g => g.skus), book.products) : [];
};
const useFor = x => x?.useFor ?? '';

function channelsLine(x) {
  const ch = specOf(x, 'Channels');
  const box = specOf(x, 'Box modules');
  return [ch && ch.status !== 'pending' && `${ch.value} ${/^1\b/.test(ch.value) ? 'channel' : 'channels'}`, box && box.status !== 'pending' && `${box.value} box`].filter(Boolean).join(' · ');
}

export function toqRange(book, o = {}) {
  const finishNote = o.finishes?.toq?.status === 'pending' && o.draft ? ' Combinations: <span class="pending">Confirming</span>' : '';
  return rangePage('toq', {
    label: C.TOQ.label, name: 'TOQ', lede: C.TOQ.lede, cols: C.TOQ.cols, folio: 'TOQ',
    extra: `<p class="finish-note">${esc(C.TOQ.finishes)}${finishNote}</p>`,
    right: rangeIndex(rangeProducts(book, 'toq').map(x => [x, channelsLine(x)]), o, 3, C.TOQ.indexLabel),
  });
}

export function interfaceRange(book, o = {}) {
  const items = rangeProducts(book, 'interface').map(x => [x, C.INTERFACE.index[x.name]]);
  return section('range-wide', `<div class="label">${esc(C.INTERFACE.label)}</div><h2 class="name">Interface</h2><p class="lede">${esc(C.INTERFACE.lede)}</p>
  <div class="cols">${C.INTERFACE.cols.map(p).join('')}</div>
  <div class="idx-wide">${rangeIndex(items, o, 3, C.INTERFACE.indexLabel)}</div>`, 'Interface');
}

/** Neutral wire for a group: pending if any product is still pending, else the shared value. */
function neutralRow(items) {
  const rows = items.map(x => specOf(x, 'Neutral')).filter(Boolean);
  if (!rows.length) return null;
  if (rows.some(r => r.status === 'pending')) return { label: 'Neutral wire', value: 'Confirming', status: 'pending' };
  const values = unique(rows.map(r => r.value));
  return values.length === 1 ? { label: 'Neutral wire', value: values[0], status: 'confirmed' } : null;
}

// --- Explainers: retrofit, dimming and strips, sensors ------------------------

/** A product's spec value for print, or null when a final build must leave it out. */
const specValue = (prod, label, o) => {
  const row = visible([specOf(prod, label)], o.draft)[0];
  return row ? { value: row.status === 'pending' ? row.value : units(row.value), pending: row.status === 'pending' } : null;
};
const cell = v => (v ? `<span${v.pending ? ' class="pending"' : ''}>${esc(v.value)}</span>` : '');
const named1 = (book, n) => named(book, [n])[0];

// The exploded view on the Layer explainer: shown this wide (styles.css .lh-lead), from a 1200 px image.
const LEAD_W = 820;

/** Keep your switches: the steps, and an exploded view of the switch (box, Layer module, plate) labelled in HTML. */
export function layerHow(book, o = {}) {
  const L = C.LAYER;
  const ex = o.rooms?.[L.exploded];
  const marks = ex?.marks?.lead;
  const text = `<div class="text"><div class="label">${esc(L.label)}</div><h2>${esc(L.title)}</h2><p class="lede">${esc(L.lede)}</p>
    <ol class="steps-v">${L.steps.map(([h, t]) => `<li><h3>${esc(h)}</h3>${p(t)}</li>`).join('')}</ol>
    <p class="note">${esc(L.note)}</p></div>`;
  if (!ex?.lead || !marks) return section('explain layer-how drawn', `${text}
  <figure class="drawing">${D.cutaway(L.diagram)}</figure>`, 'Layer');
  const k = LEAD_W / 1200;
  const lift = { box: 46, module: 92, plate: 74 };
  const labels = Object.entries(L.labels).filter(([id]) => marks[id])
    .map(([id, say]) => leader(marks[id].x * k, marks[id].y * k, esc(say), 'up', lift[id] ?? 60)).join('');
  return section('explain layer-how', `${text}
  <figure class="lh-lead"><img src="${esc(asset(o, ex.lead))}" alt="Layer Relay 1 between the wall box and the switch plate">${labels}</figure>`, 'Layer');
}

export function layerPick(book, o = {}) {
  const P = C.LAYER.pick;
  const picked = P.rows.map(([job, name, note]) => ({ job, note, x: named1(book, name) })).filter(r => r.x)
    .map(r => ({ ...r, handles: specValue(r.x, 'Load', o) ?? specValue(r.x, 'Output', o) }));
  // Without drafts' "Confirming", a mostly empty "Handles" column would read as a hole: it is left out.
  const handles = o.draft || picked.filter(r => r.handles).length * 2 > picked.length;
  const head = handles ? P.head.map(h => `<th>${esc(h)}</th>`) : P.head.filter((_, i) => i !== 2).map((h, i) => `<th style="width:${['270px', '310px', '210px', 'auto'][i]}">${esc(h)}</th>`);
  const rows = picked.map(({ job, note, x, handles: h }) => `<tr><td class="job">${esc(job)}</td><td class="mod"><div class="modc">${onMaterial(x, o, 'oak', 'thumb')}<b>${esc(x.name)}</b>${pageRef(x.sku)}</div></td>${handles ? `<td>${cell(h)}</td>` : ''}<td>${cell(specValue(x, 'Size', o))}</td><td class="note">${esc(note)}</td></tr>`).join('');
  const layer = familyProducts(book, 'layer');
  const depth = visible([factRow(book.facts, 'layer_box_depth', P.check.depth)], o.draft);
  const neutral = visible([neutralRow(layer)], o.draft)[0];
  const checks = [
    `<div><h3>${esc(P.check.dimmable[0])}</h3>${p(P.check.dimmable[1])}</div>`,
    `<div><h3>${esc(P.check.room[0])}</h3>${p(P.check.room[1])}${specList(depth, 'mini')}</div>`,
    neutral ? `<div><h3>${esc(P.check.neutral)}</h3><p class="${neutral.status === 'pending' ? 'pending' : ''}">${esc(neutral.value)}</p></div>` : '',
  ].filter(Boolean);
  return section('explain layer-pick', `<div class="label">${esc(P.label)}</div><h2>${esc(P.title)}</h2>${p(P.body)}
  <table class="pick"><thead><tr>${head.join('')}</tr></thead><tbody>${rows}</tbody></table>
  <div class="check"><div class="label">${esc(P.check.label)}</div><div class="c${checks.length}">${checks.join('')}</div></div>`, 'Layer');
}

export function dimming(book, o = {}) {
  const M = C.DIMMING;
  const rows = M.kinds.map(k => `<div class="kind"><div class="kt"><h3>${esc(k.title)}</h3><p class="what">${esc(k.what)}</p><p class="ctl">${esc(k.controller)}</p></div>${D.dimChain(k, M.app)}</div>`).join('');
  return section('explain dimming', `<div class="head2"><div><div class="label">${esc(M.label)}</div><h2>${esc(M.title)}</h2></div><p class="lede">${esc(M.lede)}</p></div>
  <div class="kinds">${rows}</div>
  <p class="caption foot">${esc(M.appNote)}</p>`, 'Dimming');
}

export function lumeStrips(book, o = {}) {
  const L = C.LUME;
  const cells = L.items.map(([name, kind, line]) => {
    const x = named1(book, name);
    if (!x) return '';
    const rows = [['Channels', specValue(x, 'Channels', o)], ['Output per channel', specValue(x, 'Load', o)], ['Max strip length', specValue(x, 'Max strip length', o)]]
      .filter(([, v]) => v).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd${v.pending ? ' class="pending"' : ''}>${esc(v.value)}</dd></div>`).join('');
    return `<figure class="lc">${onMaterial(x, o, 'stone', 'lc-mat')}<figcaption><b>${esc(x.name)}</b>${pageRef(x.sku)}<span class="for">${esc(kind)}</span>${p(line)}<div class="outs">${D.outputsMini(L.outputs[name])}</div><dl class="mini">${rows}</dl></figcaption></figure>`;
  }).join('');
  return section('explain strips', `<div class="text"><div class="label">${esc(L.label)}</div><h2>${esc(L.title)}</h2><p class="lede">${esc(L.lede)}</p></div>
  <div class="quiet lume"><div class="label">${esc(L.gridLabel)}</div><div class="lcells">${cells}</div></div>
  <div class="ask"><div class="label">${esc(L.ask.label)}</div>${L.ask.items.map(([q, a]) => `<div class="qa"><h3>${esc(q)}</h3>${p(a)}</div>`).join('')}<p class="caption">${esc(L.dali)}</p></div>`, 'Lume');
}

export function reachPage(book, o = {}) {
  const R = C.REACH;
  const reach = rangeProducts(book, 'reach').map(x => [x, useFor(x)]);
  const half = roomSrc(o.rooms?.[R.photo], o, true);
  return section('light', `<div class="side"><div class="label">${esc(R.label)}</div><h2 class="name">${esc(R.title)}</h2><p class="lede">${esc(R.lede)}</p>
    ${quietGrid(reach, o, R.reachLabel, 3)}
    <p class="caption">${esc(R.reachNote)}</p></div>
  ${half ? `<img class="half" src="${esc(half)}" alt=""><div class="photo-tag">${esc(R.photoTag)}</div>` : ''}`, 'Reach');
}

export function sensors(book, o = {}) {
  const A = C.AWARE;
  const cards = A.types.map(ty => {
    const prods = ty.products.map(n => named1(book, n)).filter(Boolean);
    if (!prods.length) return '';
    const first = prods[0];
    const range = specValue(first, 'Range', o);
    const angle = specValue(first, 'Angle', o);
    const battery = specValue(first, 'Battery', o);
    const mount = specValue(first, 'Installation', o);
    const rows = [
      ty.id === 'motion' && range && ['Range', { value: [range.value, angle?.value].filter(Boolean).join(', '), pending: range.pending }],
      ty.power && ['Power', { value: [ty.power, battery?.value].filter(Boolean).join(', ') }],
      ty.id !== 'presence' && mount && ['Mounts', mount],
      ['Good for', { value: ty.where }],
      ty.limit && ['Limit', { value: ty.limit }],
    ].filter(Boolean).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd${v.pending ? ' class="pending"' : ''}>${esc(v.value)}</dd></div>`).join('');
    const variants = (ty.variants ?? []).map(([n, line]) => {
      const x = named1(book, n);
      const r = x && specValue(x, 'Range', o);
      return x ? `<li><b>${esc(n)}</b> ${esc(line)}${r ? ` Range ${esc(r.value)}.` : ''}</li>` : '';
    }).join('');
    const uses = (ty.uses ?? []).map(u => `<li>${esc(u)}</li>`).join('');
    // Each sensor where it goes (the close-up of its room plate); on stone when there is no plate.
    const art = x => onMaterial(x, o, 'stone', 'det');
    return `<div class="sense"><div class="sh n${prods.length}">${prods.map(art).join('')}</div>
      <div class="how">${esc(ty.how)}</div><h3>${esc(ty.kind)}</h3><div class="names">${prods.map(x => `${esc(x.name)} ${pageRef(x.sku)}`).join(' · ')}</div>${p(ty.body)}
      ${variants ? `<ul class="vars">${variants}</ul>` : ''}${uses ? `<ul class="vars">${uses}</ul>` : ''}<dl class="mini">${rows}</dl></div>`;
  }).join('');
  return section('explain sensors', `<div class="head2"><div><div class="label">${esc(A.label)}</div><h2>${esc(A.title)}</h2></div><div><p class="lede">${esc(A.lede)}</p><p class="hubnote">${esc(A.hub)}</p></div></div>
  <div class="senses">${cards}</div>`, 'Aware');
}

export function sensorPlan(book, o = {}) {
  const P = C.AWARE.plan;
  const spots = P.spots.filter(([, , , name]) => named1(book, name));
  const key = spots.map(([, mark, where, name, line], i) => `<li><span class="num">${i + 1}</span>${D.markIcon(mark)}<div><b>${esc(where)}</b><span class="nm">${esc(name)}</span>${p(line)}</div></li>`).join('');
  return section('explain sensor-plan', `<figure class="plan-fig">${D.floorPlan(P.rooms, spots)}</figure>
  <div class="side"><div class="label">${esc(P.label)}</div><h2>${esc(P.title)}</h2>${p(P.lede)}<ol class="key">${key}</ol></div>`, 'Aware');
}

export function coreRange(book, o = {}) {
  const items = rangeProducts(book, 'core').map(x => [x, useFor(x) === 'Connecting every Smartify device' ? '' : useFor(x)]);
  const rows = visible([
    fact(book.facts, 'protocol', 'Network'), fact(book.facts, 'hub_coverage', 'Coverage'),
    fact(book.facts, 'core_matter_devices', 'Core Matter'), fact(book.facts, 'matter', 'Apple Home'),
  ].filter(Boolean), o.draft);
  const lines = { 'Core Matter': 'Wired hub. Apple Home works through it', 'Core LAN': 'Wired hub', Convergia: 'A pre-configured hub appliance' };
  return rangePage('core', {
    label: C.CORE.label, name: C.CORE.title, lede: C.CORE.lede, cols: C.CORE.cols, folio: 'Core',
    extra: `<div class="ww"><div class="label">Works with</div>${logos(o)}</div>`,
    right: `${specList(rows)}${quietGrid(items.map(([x, l]) => [x, lines[x.name] ?? l]), o, C.CORE.gridLabel, 3, 'stone')}`,
  });
}

// --- Open stack, open standards compared, privacy and warranty ---------------------------------

const LOGO_FOR = { Alexa: 'amazonalexa', 'Google Home': 'googlehome', 'Apple Home': 'apple' };

/** What each part does and how it connects. Lume joins the Zigbee column only once its protocol is confirmed as Zigbee. */
export function openStack(book, o = {}) {
  const S = C.STACK;
  const lume = visible([factRow(book.facts, 'lume_protocol', 'Lume')], o.draft)[0];
  const lumeRow = !lume ? [] : lume.status === 'pending' ? [[S.dg.lume[0], 'Network: Confirming', true]] : /zigbee/i.test(lume.value) ? [S.dg.lume] : [];
  const logoSrc = Object.fromEntries(Object.entries(LOGO_FOR).map(([name, id]) => [name, asset(o, `logos/${id}.svg`)]));
  return section('explain stack', `<div class="text"><div class="label">${esc(S.label)}</div><h2>${esc(S.title)}</h2><p class="lede">${esc(S.lede)}</p>
    <dl class="parts-v">${S.parts.map(([h, t]) => `<div><dt>${esc(h)}</dt><dd>${esc(t)}</dd></div>`).join('')}</dl></div>
  <figure class="drawing">${D.stackFlow({ ...S.dg, devices: [...S.dg.devices, ...lumeRow] }, logoSrc)}</figure>`, C.HOW.label);
}

/** Zigbee and Matter next to Wi-Fi cloud panels, from the explainer script. Offline behaviour comes from the facts. */
export function compare(book, o = {}) {
  const M = C.COMPARE;
  const local = factRow(book.facts, 'local_only', 'local');
  const offline = visible([factRow(book.facts, 'offline', M.offline)], o.draft)[0];
  const internet = [
    local && local.status !== 'pending' ? p(sentence(local.value)) : '',
    offline ? `<p class="sub">${esc(M.offline)}: <span${offline.status === 'pending' ? ' class="pending"' : ''}>${esc(offline.status === 'pending' ? offline.value : sentence(offline.value))}</span></p>` : '',
  ].join('');
  const rows = [
    [M.rows.network[0], p(M.rows.network[1]), M.rows.network[2]],
    [M.rows.internet[0], internet, M.rows.internet[1]],
    [M.rows.brands[0], p(M.rows.brands[1]), M.rows.brands[2]],
  ].map(([k, us, them]) => `<tr><th>${esc(k)}</th><td class="us">${us}</td><td>${p(them)}</td></tr>`).join('')
    + `<tr class="note"><th></th><td></td><td><p class="caption">${esc(M.note)}</p></td></tr>`;
  return section('explain compare', `<div class="head2"><div><div class="label">${esc(M.label)}</div><h2>${esc(M.title)}</h2></div><p class="lede">${esc(M.lede)}</p></div>
  <table class="cmp"><colgroup><col style="width:190px"><col><col></colgroup><thead><tr><th></th><th class="us">${esc(M.head[0])}</th><th>${esc(M.head[1])}</th></tr></thead><tbody>${rows}</tbody></table>
  <div class="choice"><div class="label">${esc(M.choice.label)}</div>${logos(o, ['amazonalexa', 'googlehome', 'apple'])}<p>${esc(M.choice.body)}</p></div>`, C.HOW.label);
}

/** Unconfirmed facts named in one quiet line ("Being confirmed: a, b and c."), shown in drafts only. */
function pendingLine(facts, names, o) {
  const open = Object.entries(names).filter(([f]) => facts?.[f]?.status === 'pending').map(([, say]) => say);
  if (!open.length || !o.draft) return '';
  const list = open.length > 1 ? `${open.slice(0, -1).join(', ')} and ${open.at(-1)}` : open[0];
  return `<p class="being pending">${esc(C.BEING_CONFIRMED)}: ${esc(list)}.</p>`;
}

/** A full-bleed room photo with an overlay card: the photo-led layout for privacy and warranty. */
const photoCard = (cls, src, body, folio) => section(`photo ${cls}`, `${src ? `<img class="bleed" src="${esc(src)}" alt="">` : ''}
  <div class="overlay card">${body}</div>`, folio);

/** Privacy and the local-only setup, on a calm room photo. Which hubs, offline behaviour and remote access wait in one quiet line. */
export function privacy(book, o = {}) {
  const R = C.PRIVACY;
  const local = localLine(book.facts);
  // Self-hosting and your own apps: only what the facts confirm, worded through FACT_WORDING; quiet, with small marks.
  const own = R.own.facts.map(f => fact(book.facts, f, f)).filter(r => r && r.status !== 'pending').map(r => r.value);
  const marks = `<div class="own-logos">${R.own.logos.map(([id, name]) => `<span><img src="${esc(asset(o, `logos/${id}.svg`))}" alt="">${esc(name)}</span>`).join('')}</div>`;
  const ownBlock = own.length ? `<div class="own"><div class="own-h">${esc(R.own.label)}</div><p>${own.map(esc).join(' ')}</p>${marks}</div>` : '';
  return photoCard('privacy', roomSrc(o.rooms?.[R.photo], o), `<div class="label">${esc(R.label)}</div><h2>${esc(R.title)}</h2>
    <p class="lede">${esc(R.lede)}</p>${local ? `<p>${keep(local)}</p>` : ''}${ownBlock ? '' : `<p>${esc(R.body)}</p>`}${ownBlock}${pendingLine(book.facts, R.pending, o)}`, R.label);
}

/** "5" and "on every Smartify product" from the warranty fact, or null when it does not start with a length in years. */
export const warrantyYears = facts => (facts?.warranty?.status === 'confirmed' ? facts.warranty.value.match(/^(\d+) years?\b\s*(.*)$/) : null);

/** The warranty, said once, on the gold TAC on oak. */
export function warrantyPage(facts = {}, o = {}) {
  const W = C.WARRANTY;
  const m = warrantyYears(facts);
  if (!m) return '';
  const ext = fact(facts, 'warranty_extendable', 'ext');
  return photoCard('warranty', roomSrc(o.rooms?.[W.photo], o), `<div class="label">${esc(W.label)}</div><h2>${keep(W.title(m[1], m[2]))}</h2>
    ${ext && ext.status !== 'pending' ? `<p class="lede">${keep(sentence(ext.value))}</p>` : ''}<p>${esc(W.who)}</p>`, W.label);
}

// --- Closing ---------------------------------------------------------------

const SPEC_COLUMNS = [['Channels', ['Channels']], ['Load', ['Load', 'Output']], ['Size', ['Plate', 'Size', 'Box modules', 'Wall box']], ['Neutral', ['Neutral']], ['Installation', ['Installation']]];
const SPEC_ROWS_PER_PAGE = 18;

/** Compact spec strips: every product, a hairline row each, grouped by family. */
export function specStrips(products, o = {}) {
  const items = products instanceof Map ? [...products.values()] : products;
  const famName = id => o.families?.find(f => f.id === id)?.name ?? id ?? '';
  const per = Math.ceil(items.length / Math.max(1, Math.ceil(items.length / SPEC_ROWS_PER_PAGE)));
  const pages = [];
  // A column with nothing to print at all (every value pending, outside drafts) is left out.
  const widths = [190, 300, 210, 110, null];
  const columns = SPEC_COLUMNS.map(([head, labels], i) => ({ head, labels, width: widths[i] }))
    .filter(c => o.draft || items.some(x => visible(x.specs, false).some(r => c.labels.includes(r.label))));
  for (let i = 0; i < items.length; i += per) {
    const chunk = items.slice(i, i + per);
    const body = chunk.map((x, j) => {
      const rows = visible(x.specs, o.draft);
      const cells = columns.map(({ labels }) => {
        let r = labels.map(l => rows.find(y => y.label === l)).find(Boolean);
        // TOQ has both a panel size and a module count: the table shows the box first, then the glass.
        const box = r?.label === 'Size' && rows.find(y => y.label === 'Box modules');
        if (box) r = { ...r, value: `${box.value} box, ${r.value}` };
        return `<td${r?.status === 'pending' ? ' class="pending"' : ''}>${esc(r?.value ?? '')}</td>`;
      });
      const first = j === 0 || chunk[j - 1].family !== x.family;
      return `<tr${first && j ? ' class="fam-start"' : ''}><td class="fam">${first ? esc(famName(x.family)) : ''}</td><td class="nm">${esc(x.name)}</td>${cells.join('')}</tr>`;
    });
    pages.push(section('specs-page', `<div class="label">Reference</div><h2>${i === 0 ? 'Specifications' : 'Specifications, continued'}</h2>
  <table><colgroup><col style="width:110px"><col style="width:170px">${columns.map(c => (c.width ? `<col style="width:${c.width}px">` : '<col>')).join('')}</colgroup>
  <thead><tr><th>Range</th><th>Product</th>${columns.map(c => `<th>${c.head}</th>`).join('')}</tr></thead>
  <tbody>${body.join('')}</tbody></table>`, 'Specifications'));
  }
  return pages;
}

export const formatPrice = n => (n > 0 ? `₹${Math.round(n).toLocaleString('en-IN')}` : null);
const PRICE_COLUMNS = 4;
const PRICE_ROWS_PER_COLUMN = 22;

function editionLine(o) {
  const date = o.editionDate ?? new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });
  return `Prices in rupees, including GST. Edition of ${esc(date)}.${o.validUntil ? ` Valid until ${esc(o.validUntil)}.` : ''}`;
}

/** Variant A only: every product by family with its GST-inclusive price, in quiet columns. */
export function priceList(families, products, o = {}) {
  const blocks = families.map(f => {
    const items = productsOf(f.groups.flatMap(g => g.skus), products);
    const rows = items.map(x => {
      const price = formatPrice(x.price);
      return `<div class="pl"><span class="nm">${esc(x.name)}</span><span class="pr${price ? '' : ' na'}">${price ?? 'On request'}</span></div>`;
    });
    return { size: items.length + 2, html: `<div class="fam"><div class="label">${esc(f.name)}</div>${rows.join('')}</div>` };
  }).filter(b => b.size > 2);
  const columns = [];
  let col = null;
  for (const b of blocks) {
    if (!col || (col.size + b.size > PRICE_ROWS_PER_COLUMN && col.size > 0)) columns.push(col = { size: 0, html: [] });
    col.size += b.size;
    col.html.push(b.html);
  }
  const pages = [];
  for (let i = 0; i < columns.length; i += PRICE_COLUMNS) {
    const cols = columns.slice(i, i + PRICE_COLUMNS).map(c => `<div>${c.html.join('')}</div>`);
    pages.push(section('prices', `<div class="label">${esc(C.EDITION)}</div><h2>${i === 0 ? 'Price list' : 'Price list, continued'}</h2>
  <p class="ed">${editionLine(o)}</p>
  <div class="cols">${cols.join('')}</div>`, 'Price list'));
  }
  return pages;
}

export const whatsappLink = variant => `${WHATSAPP}${encodeURIComponent(`Hi, I saw the Smartify catalogue. Ref: CAT-${String(variant).toUpperCase()}`)}`;

export function back(variant, o = {}) {
  const src = roomSrc(o.rooms?.['toq-wall'], o, true);
  return section('back', `${mark(o)}
  <div class="side"><div class="label">${esc(C.BACK.label)}</div><h1>${esc(C.BACK.title)}</h1><p class="lede">${esc(C.BACK.lede)}</p>
    <div class="cta"><a class="btn" href="${esc(whatsappLink(variant))}">${esc(C.BACK.button)}</a><span>${esc(C.BACK.phone)}</span><a class="site" href="https://smartify.in">smartify.in</a></div>
    <p class="note">${esc(C.BACK.note)} Ref: CAT-${esc(String(variant).toUpperCase())}.</p></div>
  ${src ? `<img class="half" src="${esc(src)}" alt="">` : ''}`, null);
}

// ---------------------------------------------------------------------------

const SCENE = Object.fromEntries(C.SCENES.map(s => [s.id, s]));

/** The full customer book. The price list (variant A only) is always the last pages before the back page. */
export function bookHtml(book, { variant = 'b', draft = false, assetBase = 'assets', rooms = book.rooms ?? {}, finishes = {}, editionDate, validUntil } = {}) {
  const o = { draft, assetBase, rooms, finishes, editionDate, validUntil, families: book.families, facts: book.facts };
  const photo = (id, opts) => photoPage(rooms[id], o, opts);
  const pages = [
    cover(o), promise(book.facts, o), photo('living', { title: C.LIVING.title, body: C.LIVING.body }), contents(book, o), summary(book.facts, o),
    photo(SCENE.morning.photo, { tag: SCENE.morning.tag }), sceneStrip(SCENE.morning, book, o),
    sceneHalf(SCENE.leaving, book, o), sceneHalf(SCENE.movie, book, o),
    sceneHalf(SCENE.night, book, o), triggers(o),
    photo('oak', { tag: C.TAC.photoTag }), tacOpener(book, o), ...productPages(book, 'tac', o),
    photo('toq-wall', { tag: C.TOQ.photoTag }), toqRange(book, o), ...productPages(book, 'toq', o),
    photo('dining', { tag: C.INTERFACE.photoTag }), interfaceRange(book, o), ...productPages(book, 'interface', o),
    photo('switchboard', { title: C.LAYER.photoTitle, body: C.LAYER.photoBody }), layerHow(book, o), layerPick(book, o), ...productPages(book, 'layer', o),
    photo('cove-light', { title: C.DIMMING.photoTitle, body: C.DIMMING.photoBody }), dimming(book, o), lumeStrips(book, o), ...productPages(book, 'lume', o),
    reachPage(book, o), ...productPages(book, 'reach', o),
    photo('hallway', { title: C.AWARE.photoTitle, body: C.AWARE.photoBody }), sensors(book, o), sensorPlan(book, o), ...productPages(book, 'aware', o),
    // How it works: each detail page follows a photo page.
    photo(C.HOW.stackPhoto[0], { tag: C.HOW.stackPhoto[1] }), openStack(book, o),
    photo(C.HOW.comparePhoto[0], { tag: C.HOW.comparePhoto[1] }), compare(book, o),
    photo('router-shelf', { tag: C.CORE.photoTag }), coreRange(book, o), ...productPages(book, 'core', o),
    privacy(book, o), warrantyPage(book.facts, o),
    ...specStrips(book.families.flatMap(f => productsOf(f.groups.flatMap(g => g.skus), book.products)), o),
    ...(variant === 'a' ? priceList(book.families, book.products, o) : []),
    back(variant, o),
  ].filter(Boolean);

  return assemble(pages, CHAPTER_START, `Smartify ${C.EDITION}`);
}

/** Fill the contents page numbers, product page refs and folios, and wrap the pages in the document. */
export function assemble(pages, starts, title, css = '') {
  const chapters = chapterPages(pages, starts);
  const filled = pages.map(html => html
    .replace(/<li class="ix" data-ch="([^"]+)">[\s\S]*?<\/li>/g, (li, id) => (chapters[id] ? li.replace(`<span class="cref" data-ch="${id}"></span>`, `<span class="cref">${chapters[id]}</span>`) : '')));
  pages.splice(0, pages.length, ...filled);
  const pageOf = new Map(pages.flatMap((html, i) => [...html.matchAll(/data-product="([^"]+)"/g)].map(m => [m[1], i + 1])));
  const numbered = pages.map((html, i) => html.replace('<span class="pn"></span>', `<span class="pn">${i + 1}</span>`)
    .replace(/<span class="pref" data-ref="([^"]+)"><\/span>/g, (_, sku) => (pageOf.has(sku) ? `<span class="pref">p. ${pageOf.get(sku)}</span>` : '')));
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${esc(title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="${FONTS}" rel="stylesheet">
<style>
${STYLES}${css}
</style>
</head>
<body>
${numbered.join('\n')}
</body>
</html>
`;
}
