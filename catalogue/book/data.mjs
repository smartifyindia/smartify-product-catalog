import { readFile } from 'node:fs/promises';

export async function readJson(path) {
  return JSON.parse(await readFile(path, 'utf8'));
}

// Data spec keys shown in the book, and the fact field each one is overridden by.
const DATA_SPECS = [
  ['channels', 'channels', 'Channels'],
  ['max_switching_capacity', 'load', 'Load'],
  ['recommended_load', 'direct', 'Direct load'],
  ['installation', 'installation', 'Installation'],
];
// Figures read from the products.json spec summary ("Key: value | Key: value"), shown on the explainer pages.
const SUMMARY_SPECS = [
  [/^Dimensions\b(?! \(Magnet\))/, 'size', 'Size'],
  [/^Detection (Range|Distance)$/, 'range', 'Range'],
  [/^Detection Angle$/, 'angle', 'Angle'],
  [/^Battery$/, 'battery', 'Battery'],
  [/^Size \(without base\)$/, 'size', 'Size'],
  [/^(Power Input|Power Supply|Input Power|Input|Power|Input Voltage|Working Voltage|Voltage)$/, 'power', 'Power'],
  [/^(Connectivity|Connection)$/, 'network', 'Network'],
  [/^Display$/, 'display', 'Display'],
  [/^IR Control Distance$/, 'ir_range', 'Infrared range'],
  [/^RF Frequency$/, 'rf', 'RF'],
  [/^Output Voltage$/, 'output', 'Output'],
  [/^Supported Device Types$/, 'dali_types', 'DALI types'],
  [/^Radar Frequency$/, 'radar', 'Radar'],
  [/^(Light Sensing Range|Light Sensitivity Range)$/, 'lux', 'Light sensing'],
  [/^Temperature Measurement Range$/, 'temp_sense', 'Reads temperature'],
  [/^Humidity Measurement Range$/, 'humidity_sense', 'Reads humidity'],
  [/^Dimensions \(Magnet\)$/, 'magnet', 'Magnet'],
];
const LABELS = { operating_temp: 'Operating temperature', box: 'Wall box', box_module: 'Box modules', side_by_side: 'Side by side', lan_devices: 'Devices', socket_count: 'Sockets', smart_or_plain: 'Smart or plain', fan: 'Fan channel', socket: 'Socket', cut_out: 'Furniture cut-out', behind_wall: 'Behind the wall', projection: 'Stands out' };
const labelFor = field => LABELS[field] ?? field.replace(/_/g, ' ').replace(/^./, c => c.toUpperCase());

function splitHeadline(product) {
  const [first = '', second = ''] = String(product.description?.consumer ?? '').split(/\n\s*\n/).map(x => x.trim());
  const m = second.match(/^.*?[.!?](?=\s|$)/s);
  return { headline: first, sentence: m ? m[0] : second };
}

// Facts that only exist to hold a --final gate; they are never printed as a spec row.
const GATE_ONLY = new Set(['photo_cleared']);

// Third-party hardware brands never appear in printed spec values.
export function stripBrands(value) {
  return String(value).replace(/\bIntel\b[\w-]*\s*/gi, '').replace(/\bNUC\b[\w-]*\s*/gi, '').replace(/\s{2,}/g, ' ').replace(/\s+([.,])/g, '$1').trim();
}

function specRows(product, facts) {
  const rows = [];
  const loadFact = facts.find(f => f.field === 'load');
  for (const [key, field, label] of DATA_SPECS) {
    const value = product.specs?.[key];
    if (!value) continue;
    if (field === 'direct') {
      // The direct-load figure follows the load: pending with it, covered by a confirmed load fact, and only when it is a figure.
      if (!/\d\s*(A|W)\b/.test(value) || loadFact?.status === 'confirmed' || value === product.specs?.max_switching_capacity) continue;
      if (loadFact?.status === 'pending') { rows.push({ field, row: { label, value: 'Confirming', status: 'pending' } }); continue; }
    }
    // A 0–10 V controller's "capacity" is the signal it sends, not a load it carries.
    if (field === 'load' && /control signal/i.test(value)) { rows.push({ field: 'output', row: { label: 'Output', value: stripBrands(value), status: 'data' } }); continue; }
    rows.push({ field, row: { label, value: stripBrands(value), status: 'data' } });
  }
  for (const part of String(product.specs?.summary ?? '').split('|')) {
    const at = part.indexOf(':');
    if (at === -1) continue;
    const key = part.slice(0, at).trim();
    const value = part.slice(at + 1).trim();
    const hit = SUMMARY_SPECS.find(([re]) => re.test(key));
    if (hit && value && !rows.some(r => r.field === hit[1])) rows.push({ field: hit[1], row: { label: hit[2], value: stripBrands(value), status: 'data' } });
  }
  for (const f of facts.filter(f => !GATE_ONLY.has(f.field))) {
    const row = { label: labelFor(f.field), value: stripBrands(f.value ?? ''), status: f.status === 'pending' ? 'pending' : 'confirmed' };
    const at = rows.findIndex(r => r.field === f.field);
    if (at === -1) rows.push({ field: f.field, row });
    else rows[at] = { field: f.field, row };
  }
  return rows.map(r => r.row);
}

// Enabled in products.json but deliberately not in the books: no photo yet, and RF compatibility with our Zigbee motor
// is unconfirmed (owner decision pending). Remove a name here when its product page is ready.
export const BOOK_EXCLUDED = new Set(['AOK Curtain Remote (2 Channel)', 'AOK Curtain Remote (6 Channel)']);
export const inBook = p => p.enabled !== false && !BOOK_EXCLUDED.has(p.name);

export function loadBook({ products, families, finishes = {}, facts = [] }) {
  const enabled = products.filter(inBook);
  const byName = new Map(enabled.map(p => [p.name, p]));
  const familyOf = new Map();
  const outFamilies = families.map(f => {
    const groups = f.groups.map(g => {
      const skus = g.products.map(n => byName.get(n)).filter(Boolean).map(p => p.sku);
      for (const sku of skus) familyOf.set(sku, f.id);
      return { kind: g.kind, skus };
    }).filter(g => g.skus.length);
    const hero = byName.get(f.hero) ?? byName.get(groups[0] && f.groups[0].products[0]);
    return { id: f.id, name: f.name, line: f.line, opener: { heroSku: hero?.sku ?? null }, groups, ...(f.useCase ? { useCase: f.useCase } : {}) };
  });
  const familyById = new Map(outFamilies.map(f => [f.id, f]));
  const useFor = (p, family) => family?.useCase?.products?.[p.name] ?? family?.useCase?.useFor ?? null;

  const bookWide = facts.filter(f => f.sku === '*');
  const out = new Map();
  for (const p of enabled) {
    const family = familyOf.get(p.sku);
    const srp = p.pricing?.srp_inr;
    out.set(p.sku, {
      sku: p.sku, slug: p.slug, name: p.name, family,
      ...splitHeadline(p),
      specs: specRows(p, facts.filter(f => f.sku === p.sku)),
      finishes: finishes[family]?.finishes ?? [],
      price: srp > 0 ? srp : null,
      worksWith: [],
      useFor: useFor(p, familyById.get(family)),
      deviceType: p.device_type ?? '',
      protocol: [p.protocol, p.specs?.compatibility].filter(Boolean).join(' · '),
      assistants: p.assistants ?? [],
      photo: null,
      finishRenders: [],
    });
  }
  return {
    families: outFamilies,
    products: out,
    facts: Object.fromEntries(bookWide.map(f => [f.field, { value: f.value, status: f.status }])),
    pending: facts.filter(f => f.status === 'pending' && (f.sku === '*' || out.has(f.sku))).map(f => ({ sku: f.sku, field: f.field })),
  };
}
