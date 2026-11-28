// Small building blocks shared by every page template. All data text goes through esc().

export const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const asset = (o, rel) => `${String(o.assetBase ?? 'assets').replace(/\/$/, '')}/${rel}`;
export const fileUrl = path => `file://${encodeURI(path)}`;
export const unique = xs => [...new Set(xs.filter(Boolean))];

/** One page. `label` names the section in the folio; the page number is filled in by bookHtml. */
export const section = (cls, body, label = '') => `<section class="page ${cls}">
${body}
${label === null ? '' : `<div class="folio"><span>${esc(label)}</span><span class="pn"></span></div>`}
</section>`;

export const mark = o => `<img class="mark" src="${esc(asset(o, 'mark.png'))}" alt="Smartify">`;

/** A room plate: the full 1600x900 image, or the 800x900 single-page crop when `half` is asked for and exists. */
export function roomSrc(room, o, half = false) {
  const rel = half ? room?.half ?? room?.image : room?.image;
  if (!rel) return null;
  return rel.startsWith('/') ? fileUrl(rel) : asset(o, rel);
}

/** The product render in a sized box, or a quiet frame with the name when there is no photo. */
export function shot(p, cls = '') {
  if (p?.photo) return `<div class="shot ${cls}"><img src="${esc(fileUrl(p.photo))}" alt="${esc(p.name)}"></div>`;
  return `<div class="shot ${cls}"><div class="ph">${esc(p?.name ?? '')}</div></div>`;
}

/** Warm materials for white hardware: a pale render on the grey band or white paper washes out. */
export const MATERIALS = { stone: 'stone-warm', oak: 'oak-texture' };

/** A material texture: the manifest plate when the rooms have it, else its file under rooms/. */
export const materialSrc = (o, material = 'stone') => roomSrc(o.rooms?.[MATERIALS[material]], o) ?? asset(o, `rooms/${MATERIALS[material]}.jpg`);

/** The render on a warm material tile with a soft shadow, so a white casing reads. */
export const onMaterial = (p, o, material = 'stone', cls = '') =>
  `<div class="mat mat-${material}${cls ? ` ${cls}` : ''}"><img class="tex" src="${esc(materialSrc(o, material))}" alt="">${shot(p)}</div>`;

/** Rows a build may print: pending rows read "Confirming" in drafts and are left out otherwise. */
export const visible = (rows, draft) => (rows ?? []).filter(r => r && (r.status !== 'pending' || draft))
  .map(r => (r.status === 'pending' ? { ...r, value: 'Confirming' } : r));

const dd = r => `<dd${r.status === 'pending' ? ' class="pending"' : ''}>${esc(r.value)}</dd>`;
export const specRow = r => `<div><dt>${esc(r.label)}</dt>${dd(r)}</div>`;
export const specList = (rows, cls = 'specs') => (rows.length ? `<dl class="${cls}">${rows.map(specRow).join('')}</dl>` : '');

/** A book-wide fact as a printable row, or null when the fact file does not have it. */
export const factRow = (facts, field, label) => facts?.[field]
  ? { label, value: facts[field].value, status: facts[field].status === 'pending' ? 'pending' : 'confirmed' }
  : null;

/** The first of `labels` the product has, as a row (pending rows included; pass through visible()). */
export const specOf = (p, ...labels) => labels.map(l => p?.specs?.find(r => r.label === l)).find(Boolean) ?? null;

export const productsOf = (skus, products) => skus.map(s => (products instanceof Map ? products.get(s) : products.find(p => p.sku === s))).filter(Boolean);

export const named = (book, names) => names.map(n => [...book.products.values()].find(p => p.name === n)).filter(Boolean);

/** Printed units: "10A" reads "10 A", "0-10V" reads "0–10 V", "8m" reads "8 m". */
export const units = v => String(v).replace(/(\d)-(\d)/g, '$1–$2').replace(/(\d)(A|W|V|m|mA)\b/g, '$1 $2');

export const LOGOS = [['amazonalexa', 'Alexa'], ['googlehome', 'Google Home'], ['apple', 'Apple Home'], ['zigbee', 'Zigbee']];
export const logos = (o, ids = LOGOS.map(([id]) => id)) => `<div class="logos">${LOGOS.filter(([id]) => ids.includes(id)).map(([id, name]) => `<span><img src="${esc(asset(o, `logos/${id}.svg`))}" alt="">${esc(name)}</span>`).join('')}</div>`;

/** A page reference, filled in with the product's page number once the book is assembled. */
export const pageRef = sku => `<span class="pref" data-ref="${esc(sku)}"></span>`;

/** A range index: small thumbnails with the name, a short line and the page number. Never a product card. */
export const rangeIndex = (items, o, cols = 3, label = 'In this range') => `<div class="pindex"><div class="label">${esc(label)}</div><div class="pgrid c${cols}">${items.filter(([x]) => x)
  .map(([x, line]) => `<div class="pi">${shot(x, 'pi-shot')}<div class="pt"><b>${esc(x.name)}</b>${line ? `<span>${esc(line)}</span>` : ''}</div>${pageRef(x.sku)}</div>`).join('')}</div></div>`;
