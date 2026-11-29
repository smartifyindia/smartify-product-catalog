// Line illustrations for the explainer pages: inline SVG drawn at 1:1 so labels print at 12–13 px.
// Thin #0F172A / #5B6B80 strokes, #087E8C only for the part each drawing is about (styles in styles.css, `.dg`).
import { esc } from './ui.mjs';

const svg = (w, h, body, cls = '') => `<svg class="dg ${cls}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${body}</svg>`;
const t = (x, y, s, cls = '', anchor = 'start') => `<text x="${x}" y="${y}" class="${cls}" text-anchor="${anchor}">${esc(s)}</text>`;
/** A bold name over a quieter line. */
const pair = (x, y, [name, sub], anchor = 'start') => `${t(x, y, name, 'b', anchor)}${sub ? t(x, y + 17, sub, '', anchor) : ''}`;
const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="2.5" class="pt"/>`;

/** Side cutaway of a wall: the Layer module in the box behind the switch, and the wire up to the light. */
export function cutaway(d) {
  const W = 720, H = 470;
  return svg(W, H, `
  <rect x="0" y="16" width="${W}" height="30" class="mass"/>
  ${t(14, 36, d.ceiling, 'm')}
  <rect x="236" y="46" width="70" height="${H - 46}" class="mass"/>
  ${t(271, H - 14, d.wall, 'm', 'middle')}
  <rect x="258" y="232" width="48" height="96" class="cavity"/>
  <path d="M248 ${H} V292 H266" class="wire"/>
  <path d="M283 246 V31 H540 V58" class="wire"/>
  <rect x="266" y="246" width="30" height="68" rx="4" class="hl"/>
  <path d="M272 258 h18 M272 266 h18" class="hl-line"/>
  <rect x="306" y="216" width="12" height="128" rx="2" class="ink"/>
  <rect x="318" y="262" width="8" height="38" rx="2" class="ink"/>
  <path d="M540 58 V84" class="ink"/>
  <path d="M510 112 Q540 78 570 112 Z" class="ink"/>
  <path d="M528 124 L514 168 M540 126 V174 M552 124 L566 168" class="ln dash"/>
  ${pair(586, 98, [d.load])}
  ${t(330, 66, d.light, '')}
  <path d="M340 222 a14 14 0 0 1 14 -14 M340 210 a26 26 0 0 1 26 -26 M340 198 a38 38 0 0 1 38 -38" class="ln"/>
  ${t(388, 202, d.radio, '')}
  <path d="M208 280 H262" class="lead"/>${dot(262, 280)}
  ${pair(14, 276, d.module)}
  <path d="M334 286 H372" class="lead"/>${dot(334, 286)}
  ${pair(380, 282, d.switch)}
  <path d="M168 420 H244" class="lead"/>${dot(244, 420)}
  ${pair(14, 416, d.power)}
  `);
}

/** A small real render of the product, fitted in a square at (x, y). */
export const thumb = (x, y, size, img, tile = true) => `${tile ? `<rect x="${x - 3}" y="${y - 3}" width="${size + 6}" height="${size + 6}" rx="5" class="ptile"/>` : ''}<image class="pthumb" href="${esc(img)}" x="${x + 2}" y="${y + 2}" width="${size - 4}" height="${size - 4}" preserveAspectRatio="xMidYMid meet"/>`;
/** A labelled node. With `img` (the product's own render), the render sits at the left inside the node and the label
 * moves to its right. */
const box = (x, y, w, h, [name, sub], cls = 'node', img = null) => {
  if (img) {
    const s = Math.min(42, h - 12), tx = x + s + 18;
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" class="${cls}"/>${thumb(x + 9, y + (h - s) / 2, s, img)}
  ${t(tx, y + (sub ? h / 2 - 2 : h / 2 + 4.5), name, cls === 'hl' ? 'a' : 'b')}${sub ? t(tx, y + h / 2 + 14, sub, '') : ''}`;
  }
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" class="${cls}"/>
  ${t(x + w / 2, y + (sub ? h / 2 - 2 : h / 2 + 4.5), name, cls === 'hl' ? 'a' : 'b', 'middle')}${sub ? t(x + w / 2, y + h / 2 + 14, sub, '', 'middle') : ''}`;
};
const arrow = (x1, x2, y, cls = 'wire') => `<path d="M${x1} ${y} H${x2 - 6}" class="${cls}"/><path d="M${x2 - 7} ${y - 4} L${x2} ${y} L${x2 - 7} ${y + 4}" class="${cls} tip"/>`;
const mains = (x, y, label) => `<circle cx="${x}" cy="${y}" r="17" class="ink"/><path d="M${x - 9} ${y} q4.5 -8 9 0 t9 0" class="ink"/>${t(x, y + 36, label, '', 'middle')}`;
const app = (x, y, label) => `<rect x="${x - 9}" y="${y}" width="18" height="30" rx="3.5" class="ink"/><path d="M${x - 3} ${y + 25} h6" class="ink"/>${t(x + 18, y + 19, label, '')}`;
const radio = (x, y1, y2) => `<path d="M${x} ${y1} V${y2}" class="ln dash"/>`;
const downlight = (x, y, label) => `<path d="M${x - 22} ${y - 10} h44 l-8 12 h-28 Z" class="ink"/><path d="M${x - 12} ${y + 8} l-8 18 M${x} ${y + 9} v20 M${x + 12} ${y + 8} l8 18" class="ln dash"/>${t(x, y + 46, label, '', 'middle')}`;
const strip = (x, y, w, label) => `<rect x="${x}" y="${y - 7}" width="${w}" height="14" rx="7" class="ink"/>${Array.from({ length: Math.floor((w - 16) / 18) + 1 }, (_, i) => `<circle cx="${x + 10 + i * 18}" cy="${y}" r="2.4" class="led"/>`).join('')}${t(x + w / 2, y + 30, label, '', 'middle')}`;

/** A row of the dimming explainer: power on the left, the matching controller highlighted, the light on the right. */
export function dimChain(kind, appLabel) {
  const c = kind.chain;
  const W = 820, H = 150, y = 96;
  if (kind.id === 'mains') {
    return svg(W, H, `${mains(40, y, c.from)}${arrow(60, 300, y)}${box(300, y - 30, 190, 60, c.ctl, 'hl')}${radio(395, 44, y - 30)}${app(395, 6, appLabel)}${arrow(490, 650, y)}${downlight(700, y, c.to)}`);
  }
  if (kind.id === 'analog') {
    return svg(W, H, `${mains(40, y, c.from)}${arrow(60, 300, y)}${box(300, y - 26, 160, 52, [c.driver])}${arrow(460, 650, y)}${downlight(700, y, c.to)}
    ${box(500, 4, 190, 52, c.ctl, 'hl', kind.img)}<path d="M500 30 H380 V${y - 32}" class="sig"/><path d="M376 ${y - 37} L380 ${y - 28} L384 ${y - 37}" class="sig tip"/>${t(372, 50, c.signal, 'a', 'end')}
    <path d="M690 30 H740" class="ln dash"/>${app(752, 15, appLabel)}`);
  }
  return svg(W, H, `${mains(40, y, c.from)}${arrow(60, 170, y)}${box(170, y - 30, 170, 60, c.psu)}${arrow(340, 430, y)}${box(430, y - 30, 130, 60, c.ctl, 'hl')}${radio(495, 44, y - 30)}${app(495, 6, appLabel)}${arrow(560, 610, y)}${strip(610, y, 200, c.to)}`);
}

// Marks used on the floor plan and in its key.
const MARKS = {
  motion: (x, y, r = 54, dir = 0) => `<g transform="translate(${x} ${y}) rotate(${dir})"><path d="M0 0 L${(r * Math.cos(Math.PI / 3)).toFixed(1)} ${(-r * Math.sin(Math.PI / 3)).toFixed(1)} A${r} ${r} 0 0 1 ${(r * Math.cos(Math.PI / 3)).toFixed(1)} ${(r * Math.sin(Math.PI / 3)).toFixed(1)} Z" class="zone"/><circle r="5" class="mk"/></g>`,
  presence: (x, y, r = 46) => `<circle cx="${x}" cy="${y}" r="${r}" class="zone"/><circle cx="${x}" cy="${y}" r="${(r * 0.55).toFixed(1)}" class="zone-line"/><circle cx="${x}" cy="${y}" r="5" class="mk"/>`,
  contact: (x, y, vertical = false) => (vertical
    ? `<rect x="${x - 4}" y="${y - 10}" width="8" height="14" rx="1.5" class="mk"/><rect x="${x - 4}" y="${y + 7}" width="8" height="6" rx="1" class="mk"/>`
    : `<rect x="${x - 10}" y="${y - 4}" width="14" height="8" rx="1.5" class="mk"/><rect x="${x + 7}" y="${y - 4}" width="6" height="8" rx="1" class="mk"/>`),
  vibration: (x, y) => `<circle cx="${x}" cy="${y}" r="5" class="mk"/><path d="M${x - 11} ${y - 6} q-4 6 0 12 M${x + 11} ${y - 6} q4 6 0 12" class="mk-line"/>`,
};

/** A small mark for the key next to the plan. */
export const markIcon = id => svg(30, 30, id === 'motion' ? MARKS.motion(6, 15, 22) : id === 'presence' ? MARKS.presence(15, 15, 13) : id === 'contact' ? MARKS.contact(15, 15) : MARKS.vibration(15, 15), 'key');

// Where each spot sits on the plan: the mark, then the number badge offset from it.
const PLACES = {
  corridor: { mark: () => `<g clip-path="url(#plan-corridor)">${MARKS.motion(776, 295, 120, 180)}</g>`, at: [776, 295], badge: [-36, 0] },
  sofa: { mark: () => MARKS.presence(335, 230, 74), at: [335, 230], badge: [18, -16] },
  study: { mark: () => MARKS.presence(668, 100, 52), at: [668, 100], badge: [18, -16] },
  mainDoor: { mark: () => MARKS.contact(70, 540), at: [70, 540], badge: [0, -20] },
  balcony: { mark: () => MARKS.contact(110, 80), at: [110, 80], badge: [0, 22] },
  safe: { mark: () => MARKS.vibration(755, 376), at: [755, 376], badge: [0, 34] },
};

/** An example apartment plan. `spots` is [[place, …], …] in key order, so the badge numbers match the key. */
export function floorPlan(rooms, spots) {
  const marks = spots.map(([place], i) => {
    const P = PLACES[place];
    if (!P) return '';
    const [x, y] = [P.at[0] + P.badge[0], P.at[1] + P.badge[1]];
    return `${P.mark()}<circle cx="${x}" cy="${y}" r="9" class="num"/>${t(x, y + 4, String(i + 1), 'numt', 'middle')}`;
  }).join('');
  const W = 800, H = 560;
  const X = 10, Y = 10;
  const wall = 'wall';
  const label = (x, y, s) => t(x, y, s.toUpperCase(), 'room', 'middle');
  return svg(W, H, `<defs><clipPath id="plan-corridor"><rect x="470" y="250" width="310" height="90"/></clipPath></defs>
  <g transform="translate(${X} ${Y})">
  <rect x="0" y="0" width="470" height="80" class="out"/>
  <path d="M0 80 V540 H60 M150 540 H780 V0 H470" class="${wall}"/>
  <path d="M0 80 H40 M180 80 H470 V250" class="${wall}"/>
  <path d="M40 76 H115 M105 84 H180" class="ln"/>
  <path d="M470 250 H560 M650 250 H780" class="${wall}"/>
  <path d="M470 340 V540 M560 340 V540 M470 340 H520 M560 340 H600 M700 340 H780" class="${wall}"/>
  <path d="M0 360 H140 M240 360 H300 V540" class="${wall}"/>
  <path d="M60 540 A90 90 0 0 1 150 450" class="ln dash"/><path d="M150 540 V450" class="ln"/>
  ${label(300, 44, rooms.balcony)}${label(110, 200, rooms.living)}${label(560, 214, rooms.study)}${label(580, 300, rooms.corridor)}${label(640, 386, rooms.bedroom)}${label(515, 460, rooms.bath)}${label(205, 440, rooms.foyer)}${label(385, 460, rooms.kitchen)}
  <rect x="250" y="92" width="170" height="10" rx="3" class="furn"/>
  <rect x="240" y="262" width="190" height="52" rx="10" class="furn"/><path d="M246 300 H424" class="furn"/>
  <rect x="690" y="40" width="70" height="120" rx="4" class="furn"/><circle cx="668" cy="100" r="13" class="furn"/>
  <rect x="600" y="410" width="130" height="110" rx="6" class="furn"/>
  <rect x="738" y="356" width="34" height="40" rx="3" class="furn"/>
  ${marks}
  </g>`, 'plan');
}

// --- Product-page drawings ("How it works") ----------------------------------------------------
// Each takes plain labels from product-copy.mjs. Drawn at 780 px wide; one teal highlight for the product itself.

const W = 780;
const tip = (x, y, cls = 'wire') => `<path d="M${x - 7} ${y - 4} L${x} ${y} L${x - 7} ${y + 4}" class="${cls} tip"/>`;
/** An elbow wire from (x1, y1) to (x2, y2), bending at bx, with an arrow head. */
const elbow = (x1, y1, bx, x2, y2, cls = 'wire') => `<path d="M${x1} ${y1} H${bx} V${y2} H${x2 - 6}" class="${cls}"/>${tip(x2, y2, cls)}`;
const dashed = (x1, y1, x2, y2) => `<path d="M${x1} ${y1} L${x2} ${y2}" class="sig"/>`;

// Icons, centred on (x, y), about 40 px across. `on` draws the teal "working" state.
const ICON = {
  lamp: (x, y, on) => `<path d="M${x - 16} ${y - 8} h32 l-7 11 h-18 Z" class="${on ? 'hl' : 'ink'}"/><path d="M${x} ${y - 18} v10" class="ink"/>${on ? `<path d="M${x - 9} ${y + 7} l-6 12 M${x} ${y + 8} v14 M${x + 9} ${y + 7} l6 12" class="ln dash"/>` : ''}`,
  fan: (x, y, on) => `${[0, 120, 240].map(a => `<ellipse cx="${x + 11}" cy="${y}" rx="11" ry="4" transform="rotate(${a} ${x} ${y})" class="${on ? 'hl' : 'ink'}"/>`).join('')}<circle cx="${x}" cy="${y}" r="3.5" class="ink"/>${on ? `<path d="M${x - 19} ${y - 8} a20 20 0 0 1 8 -11 M${x + 19} ${y + 8} a20 20 0 0 1 -8 11" class="ln"/>` : ''}`,
  geyser: (x, y, on) => `<rect x="${x - 12}" y="${y - 19}" width="24" height="34" rx="7" class="${on ? 'hl' : 'ink'}"/><path d="M${x - 5} ${y + 15} v7 M${x + 5} ${y + 15} v7" class="ink"/>`,
  motor: (x, y, on) => `<rect x="${x - 16}" y="${y - 11}" width="32" height="22" rx="5" class="${on ? 'hl' : 'ink'}"/>${t(x, y + 4.5, 'M', on ? 'a' : 'b', 'middle')}`,
  curtain: (x, y, open = true) => `<path d="M${x - 26} ${y - 18} h52" class="ink"/>${open
    ? `<path d="M${x - 24} ${y - 18} q4 18 0 36 h9 q-3 -18 0 -36 Z M${x + 24} ${y - 18} q-4 18 0 36 h-9 q3 -18 0 -36 Z" class="ink"/>`
    : `<path d="M${x - 24} ${y - 18} q5 18 0 36 h23 q-4 -18 0 -36 Z M${x + 24} ${y - 18} q-5 18 0 36 h-23 q4 -18 0 -36 Z" class="ink"/>`}`,
  socket: (x, y) => `<rect x="${x - 14}" y="${y - 14}" width="28" height="28" rx="5" class="ink"/><circle cx="${x}" cy="${y - 5}" r="2.2" class="pt"/><circle cx="${x - 5}" cy="${y + 5}" r="2.2" class="pt"/><circle cx="${x + 5}" cy="${y + 5}" r="2.2" class="pt"/>`,
  ac: (x, y, on) => `<rect x="${x - 24}" y="${y - 10}" width="48" height="20" rx="5" class="${on ? 'hl' : 'ink'}"/><path d="M${x - 16} ${y + 4} h32" class="ln"/>`,
  tv: (x, y, on) => `<rect x="${x - 22}" y="${y - 15}" width="44" height="27" rx="3" class="${on ? 'hl' : 'ink'}"/><path d="M${x - 8} ${y + 17} h16" class="ink"/>`,
  phone: (x, y) => `<rect x="${x - 9}" y="${y - 15}" width="18" height="30" rx="3.5" class="ink"/><path d="M${x - 3} ${y + 10} h6" class="ink"/>`,
  plate: (x, y) => `<rect x="${x - 14}" y="${y - 14}" width="28" height="28" rx="4" class="ink"/><rect x="${x - 6}" y="${y - 9}" width="12" height="18" rx="2" class="ink"/>`,
  sensor: (x, y) => `<circle cx="${x}" cy="${y}" r="11" class="ink"/><circle cx="${x}" cy="${y}" r="4" class="ink"/>`,
  module: (x, y) => `<rect x="${x - 15}" y="${y - 12}" width="30" height="24" rx="3" class="ink"/><path d="M${x - 9} ${y + 5} h18" class="ln"/>`,
  router: (x, y) => `<rect x="${x - 24}" y="${y - 9}" width="48" height="20" rx="5" class="ink"/><path d="M${x - 14} ${y - 9} v-12 M${x + 14} ${y - 9} v-12" class="ink"/>`,
  door: (x, y) => `<rect x="${x - 13}" y="${y - 20}" width="26" height="40" rx="2" class="ink"/><circle cx="${x + 7}" cy="${y + 2}" r="1.8" class="pt"/>`,
  mic: (x, y) => `<rect x="${x - 5}" y="${y - 16}" width="10" height="18" rx="5" class="ink"/><path d="M${x - 10} ${y - 3} a10 10 0 0 0 20 0 M${x} ${y + 7} v7" class="ink"/>`,
  strip: (x, y) => `<rect x="${x - 26}" y="${y - 5}" width="52" height="10" rx="5" class="ink"/>${[-16, -5, 6, 17].map(d => `<circle cx="${x + d}" cy="${y}" r="2" class="led"/>`).join('')}`,
  camera: (x, y) => `<rect x="${x - 15}" y="${y - 10}" width="30" height="20" rx="4" class="ink"/><circle cx="${x}" cy="${y}" r="6" class="ink"/>`,
  bell: (x, y) => `<path d="M${x - 11} ${y + 7} h22 l-4 -6 v-7 a7 7 0 0 0 -14 0 v7 Z" class="ink"/><path d="M${x - 3} ${y + 11} h6" class="ink"/>`,
};
export const ICONS = Object.keys(ICON);

/** A row on the right: an icon, a bold name and a quieter state line. */
const row = (x, y, o) => `${ICON[o.icon](x, y, o.on)}${t(x + 36, y - 2, o.label, 'b')}${o.state ? t(x + 36, y + 15, o.state, o.on ? 'a' : '') : ''}`;
const rowsY = (n, cy, gap) => Array.from({ length: n }, (_, i) => cy + (i - (n - 1) / 2) * gap);
const hubBox = (x, y, label = ['Core', 'the hub']) => box(x, y - 26, 118, 52, label);
const appAbove = (x, top, label) => `${ICON.phone(x, 18)}${t(x + 18, 23, label, '')}${radio(x, 36, top)}`;

/** A TAC plate with labelled buttons. `pressed` highlights a button; `scene` marks scene buttons. */
function plate(x, y, size, buttons, cols, { pressed = -1, scene = [] } = {}) {
  const rows = Math.ceil(buttons.length / cols);
  const pad = 12, gap = 6;
  const bw = (size - 2 * pad - (cols - 1) * gap) / cols, bh = (size - 2 * pad - (rows - 1) * gap) / rows;
  const cells = buttons.map((b, i) => {
    const c = i % cols, r = Math.floor(i / cols);
    const bx = x + pad + c * (bw + gap), by = y + pad + r * (bh + gap);
    const cls = i === pressed ? 'hl' : scene.includes(i) ? 'scene' : 'node';
    return `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="4" class="${cls}"/>${t(bx + bw / 2, by + bh / 2 + 4.5, b, i === pressed || scene.includes(i) ? 'a' : 'b', 'middle')}`;
  }).join('');
  return `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="10" class="plate"/>${cells}`;
}

/** A wall switch you already have (the rocker kind), for the retrofit modules. */
const rocker = (x, y, label) => `<rect x="${x - 22}" y="${y - 30}" width="44" height="60" rx="5" class="ink"/><rect x="${x - 11}" y="${y - 18}" width="22" height="36" rx="3" class="ink"/><path d="M${x - 11} ${y} h22" class="ln"/>${label ? t(x, y + 50, label, '', 'middle') : ''}`;

/**
 * Switching and dimming: a control (TAC plate, or the switch you have plus a Layer module) feeding outputs that each
 * work on their own. d = { control: {plate:[..], cols} | {rocker: n}, module: [name, sub], outputs: [{icon,label,state,on}], app, channelTag }
 */
export function channelFlow(d) {
  const n = d.outputs.length;
  const H = Math.max(220, 80 + n * 54), cy = 40 + (H - 40) / 2;
  const ys = rowsY(n, cy, 54);
  let body = '', sx, top, srcX;
  if (d.control.plate) {
    const size = d.control.size ?? 132;
    body += plate(24, cy - size / 2, size, d.control.plate, d.control.cols ?? 1, { pressed: d.control.pressed ?? -1 });
    sx = 24 + size; top = cy - size / 2; srcX = 24 + size / 2;
    body += t(srcX, cy + size / 2 + 20, d.control.caption ?? 'Relay inside the plate', '', 'middle');
  }
  if (d.module) {
    const rx = 60;
    const rk = d.control.rocker ?? 1;
    body += rocker(rx, cy, rk > 1 ? 'Your switches' : 'Your switch');
    if (rk > 1) body += `<rect x="${rx + 6}" y="${cy - 36}" width="44" height="60" rx="5" class="ink ghost"/>`;
    body += `<path d="M${rx + 22} ${cy} H250" class="wire"/>${tip(250, cy)}`;
    body += box(250, cy - 30, 170, 60, d.module, 'hl', d.img);
    sx = 420; top = cy - 30; srcX = 335;
  }
  const bx = d.module ? 470 : 250, ox = d.module ? 560 : 520;
  body += d.outputs.map((o, i) => `${elbow(sx, cy, bx, ox - 26, ys[i], o.on ? 'wire on' : 'wire')}${d.channelTag ? t(bx + 10, ys[i] - 6, `${d.channelTag} ${i + 1}`, 'm') : ''}${row(ox, ys[i], o)}`).join('');
  if (d.app) body += appAbove(srcX, top - 4, d.app);
  return svg(W, H, body);
}

/** Scene buttons: a press goes to the hub, and the hub runs the scene on several devices. */
export function sceneFlow(d) {
  const n = d.devices.length;
  const H = 230, cy = 118, size = d.size ?? 176;
  const ys = rowsY(n, cy, 58);
  const body = `${plate(20, cy - size / 2, size, d.buttons, d.cols ?? 2, { pressed: d.pressed })}
  ${t(20 + size / 2, cy + size / 2 + 20, d.caption, '', 'middle')}
  ${dashed(20 + size, cy, 300, cy)}${tip(304, cy, 'sig')}${t(20 + size + (284 - size) / 2, cy + 20, d.via, 'a', 'middle')}
  ${hubBox(304, cy)}
  ${d.devices.map((o, i) => `${elbow(422, cy, 470, 534, ys[i], 'wire on')}${row(560, ys[i], { ...o, on: true })}`).join('')}`;
  return svg(W, H, body);
}

/** TAC 6+: load buttons wired to their circuits, scene buttons sent to the hub. */
export function mixedFlow(d) {
  const H = 262, size = 168, px = 20, py = 34;
  const ys = [26, 70, 114, 158];
  const cy = py + size / 2, sy = 236;
  const body = `${plate(px, py, size, d.buttons, 2, { scene: d.sceneIdx })}
  ${d.loads.map((o, i) => `${elbow(px + size, cy - 30, 250, 494, ys[i], o.on ? 'wire on' : 'wire')}${row(520, ys[i], o)}`).join('')}
  ${t(330, 14, d.loadLabel, 'a', 'middle')}
  <path d="M${px + size / 2} ${py + size} V${sy} H300" class="sig"/>${tip(304, sy, 'sig')}${t(px + size / 2 + 10, sy - 8, d.sceneLabel, 'a')}
  ${hubBox(304, sy)}${elbow(422, sy, 450, 474, sy, 'wire on')}${ICON.lamp(500, sy - 4, true)}${ICON.curtain(556, sy)}${ICON.ac(616, sy, true)}${t(652, sy + 4, d.sceneDevices, 'b')}`;
  return svg(W, H, body);
}

/** TAC K: a dial that sends commands through the hub to lights that dim themselves. */
export function dialFlow(d) {
  const H = 230, cy = 108;
  const ys = rowsY(3, cy, 58);
  const level = [5, 3, 1];
  const bars = (x, y, k) => Array.from({ length: 5 }, (_, i) => `<rect x="${x + i * 9}" y="${y - 4 - i * 2}" width="6" height="${8 + i * 2}" rx="1" class="${i < k ? 'mk' : 'node'}"/>`).join('');
  const body = `<rect x="20" y="${cy - 70}" width="140" height="140" rx="10" class="plate"/><circle cx="90" cy="${cy}" r="40" class="hl"/><circle cx="90" cy="${cy}" r="30" class="node"/>
  <path d="M90 ${cy - 52} a52 52 0 0 1 46 26" class="sig"/>${t(20, cy + 90, d.turn, '')}${t(20, cy + 106, d.press, '')}
  ${dashed(160, cy, 300, cy)}${tip(304, cy, 'sig')}${t(232, cy + 20, d.via, 'a', 'middle')}${hubBox(304, cy)}
  ${d.lights.map((l, i) => `${elbow(422, cy, 470, 534, ys[i], 'wire on')}${ICON.lamp(560, ys[i], true)}${t(596, ys[i] - 2, l, 'b')}${bars(596, ys[i] + 16, level[i])}`).join('')}`;
  return svg(W, H, body);
}

/** Curtains: up, stop and down to an AC motor. `interlock` draws the bar that keeps up and down apart. */
export function curtainFlow(d) {
  const H = 220, cy = 112;
  let body;
  if (d.plate) {
    body = `${plate(24, cy - 70, 140, d.plate, 1, { pressed: 0 })}${t(94, cy + 92, d.caption, '', 'middle')}
    <path d="M164 ${cy} H330" class="wire on"/>${tip(334, cy, 'wire on')}`;
  } else {
    body = `${rocker(60, cy, 'Your switch')}<path d="M82 ${cy} H170" class="wire"/>${tip(174, cy)}${box(174, cy - 30, 160, 60, d.module, 'hl', d.img)}
    <path d="M334 ${cy - 14} H420" class="wire on"/>${tip(424, cy - 14, 'wire on')}<path d="M334 ${cy + 14} H420" class="wire"/>${tip(424, cy + 14)}
    ${t(378, cy - 22, d.up, 'a', 'middle')}${t(378, cy + 32, d.down, '', 'middle')}
    <path d="M392 ${cy - 8} V${cy + 8}" class="hl-line"/><path d="M386 ${cy - 8} h12 M386 ${cy + 8} h12" class="hl-line"/>
    ${t(254, cy + 58, d.interlock, 'a', 'middle')}`;
  }
  const mx = d.plate ? 360 : 450;
  body += `${ICON.motor(mx, cy, true)}${t(mx, cy + 32, d.motor, '', 'middle')}<path d="M${mx + 16} ${cy} H${mx + 90}" class="ink"/>${ICON.curtain(mx + 130, cy - 2, false)}${t(mx + 130, cy + 40, d.curtain, 'b', 'middle')}`;
  return svg(W, H, body);
}

/** TAC F: the fan channel sets the speed, not only on and off. */
export function fanFlow(d) {
  const H = 220, cy = 105;
  const ramp = Array.from({ length: 6 }, (_, i) => `<rect x="${540 + i * 16}" y="${cy + 46 - i * 5}" width="11" height="${10 + i * 5}" rx="2" class="${i < 4 ? 'mk' : 'node'}"/>`).join('');
  const body = `<rect x="24" y="${cy - 70}" width="140" height="140" rx="10" class="plate"/><circle cx="94" cy="${cy}" r="34" class="hl"/>${t(94, cy + 5, d.button, 'a', 'middle')}
  ${t(94, cy + 92, d.caption, '', 'middle')}<path d="M164 ${cy} H440" class="wire on"/>${tip(444, cy, 'wire on')}${t(300, cy - 10, d.wire, 'a', 'middle')}
  ${ICON.fan(480, cy, true)}${t(520, cy - 4, d.fan, 'b')}${ramp}${t(540, cy + 76, d.speed, '')}`;
  return svg(W, H, body);
}

/** A socket in the TAC style: power in, a plug out. */
export function socketFlow(d) {
  const H = 200, cy = 100;
  const body = `${mains(50, cy, d.mains)}<path d="M67 ${cy} H200" class="wire"/>${tip(204, cy)}
  <rect x="204" y="${cy - 60}" width="120" height="120" rx="10" class="plate"/><rect x="232" y="${cy - 32}" width="64" height="64" rx="8" class="hl"/>
  <circle cx="264" cy="${cy - 14}" r="4" class="pt"/><circle cx="252" cy="${cy + 10}" r="4" class="pt"/><circle cx="276" cy="${cy + 10}" r="4" class="pt"/>
  ${t(264, cy + 82, d.socket, 'b', 'middle')}<path d="M324 ${cy} H470" class="wire"/>${tip(474, cy)}${ICON.lamp(510, cy - 2, true)}${t(540, cy + 2, d.appliance, 'b')}`;
  return svg(W, H, body);
}

/** TOQ: a glass panel of touch keys; each key is its own circuit, plus fan keys and sockets where the model has them. */
export function touchFlow(d) {
  const lightCols = Math.ceil(d.keys / 2);
  const pw = 40 + lightCols * 30 + d.fans * 34 + (d.socket ? 60 : 0), ph = 108;
  const H = 240, cy = 120, px = 20, py = cy - ph / 2;
  let keys = '';
  for (let i = 0; i < d.keys; i++) keys += `<circle cx="${px + 34 + Math.floor(i / 2) * 30}" cy="${py + 36 + (i % 2) * 36}" r="8" class="${i === 0 ? 'hl' : 'node'}"/>`;
  for (let i = 0; i < d.fans; i++) keys += `<g transform="translate(${px + 40 + lightCols * 30 + i * 34} ${py + 54}) scale(.6)">${ICON.fan(0, 0, false)}</g>`;
  if (d.socket) keys += `<rect x="${px + pw - 56}" y="${py + 26}" width="42" height="56" rx="6" class="node"/><circle cx="${px + pw - 35}" cy="${py + 44}" r="2.2" class="pt"/><circle cx="${px + pw - 41}" cy="${py + 60}" r="2.2" class="pt"/><circle cx="${px + pw - 29}" cy="${py + 60}" r="2.2" class="pt"/>`;
  const outs = [];
  if (d.fans) outs.push({ icon: 'fan', label: d.fanLabel, state: d.fanState, on: true });
  if (d.socket) outs.push({ icon: 'socket', label: d.socketLabel, state: d.socketState });
  const sx = px + pw;
  // Light keys: a wire per key to its own light (first 4 drawn), on and off independently.
  const shown = Math.min(d.keys, 4), ly = outs.length ? 52 : cy;
  const lights = Array.from({ length: shown }, (_, i) => {
    const x = 380 + i * 56;
    return `<path d="M${sx} ${py + 30 + i * 6} H${sx + 30 + i * 8} V${ly - 34} H${x} V${ly - 22}" class="${i % 2 ? 'wire' : 'wire on'}"/>${ICON.lamp(x, ly - 4, i % 2 === 0)}`;
  }).join('');
  const lx = 370 + shown * 56;
  const lightText = `${t(lx, ly - 4, d.lightsLabel, 'b')}${t(lx, ly + 13, d.lightsState, 'a')}${d.keys > shown ? t(lx, ly + 30, d.moreLabel ?? '', '') : ''}`;
  const oys = outs.length === 1 ? [cy + 50] : [cy + 26, cy + 86];
  const body = `<rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="10" class="glass"/>${keys}${t(px + pw / 2, py + ph + 22, d.caption, '', 'middle')}
  ${lights}${lightText}
  ${outs.map((o, i) => `${elbow(sx, py + ph - 20 + i * 8, sx + 50 + i * 10, 394, oys[i], o.on ? 'wire on' : 'wire')}${row(420, oys[i], o)}`).join('')}`;
  return svg(W, H, body);
}

/** Interface screens: control on the wall, the devices reached over Zigbee, extras on the side. */
export function screenFlow(d) {
  const H = 230, cy = 118;
  const sw = d.wide ? 170 : 110, sh = d.wide ? 106 : 110, sx = 30, sy = cy - sh / 2;
  const tiles = [0, 1, 2, 3].map(i => `<rect x="${sx + 12 + (i % 2) * ((sw - 30) / 2 + 6)}" y="${sy + 14 + Math.floor(i / 2) * ((sh - 34) / 2 + 6)}" width="${(sw - 30) / 2}" height="${(sh - 34) / 2}" rx="4" class="${i === 0 ? 'hl' : 'node'}"/>`).join('');
  const ys = rowsY(d.devices.length, cy, 54);
  const body = `<rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" rx="8" class="glass"/>${tiles}${t(sx + sw / 2, sy + sh + 22, d.caption, '', 'middle')}
  ${dashed(sx + sw, cy, 300, cy)}${tip(304, cy, 'sig')}${t(250, cy - 10, d.via, 'a', 'middle')}
  ${d.devices.map((o, i) => `${elbow(304, cy, 340, 400, ys[i], 'wire on')}${row(426, ys[i], { ...o, on: true })}`).join('')}
  ${d.extras.map(([ic, label], i) => `${ICON[ic](620, 60 + i * 70, false)}${t(648, 64 + i * 70, label, 'b')}`).join('')}`;
  return svg(W, H, body);
}

/** PIR motion: a cone from the wall; movement is noticed, someone sitting still may not be; light level gates it. */
export function pirFlow(d) {
  const H = 230;
  const person = (x, foot, sit) => sit
    ? `<circle cx="${x}" cy="${foot - 62}" r="8" class="ink"/><path d="M${x} ${foot - 54} V${foot - 26} H${x + 26} V${foot}" class="ink"/><path d="M${x - 10} ${foot - 26} h46 M${x - 10} ${foot - 26} V${foot} M${x - 10} ${foot - 26} V${foot - 60}" class="ln"/>`
    : `<circle cx="${x}" cy="${foot - 74}" r="8" class="ink"/><path d="M${x} ${foot - 66} V${foot - 30} M${x} ${foot - 30} l-12 30 M${x} ${foot - 30} l12 30 M${x} ${foot - 58} l-14 18 M${x} ${foot - 58} l14 14" class="ink"/>`;
  const body = `<defs><clipPath id="pir-room"><rect x="30" y="10" width="560" height="196"/></clipPath></defs>
  <path d="M30 10 V206 H590" class="ink"/>
  <g clip-path="url(#pir-room)"><path d="M40 40 L${40 + 520 * Math.cos(-Math.PI / 12)} ${40 + 520 * Math.sin(-Math.PI / 12)} A520 520 0 0 1 ${40 + 520 * Math.cos(Math.PI * 7 / 12)} ${40 + 520 * Math.sin(Math.PI * 7 / 12)} Z" class="zone"/></g>
  <rect x="30" y="30" width="14" height="20" rx="3" class="hl"/>${t(56, 30, d.sensor, 'a')}${t(56, 46, d.cone, '')}
  ${person(250, 206, false)}<path d="M222 150 h-14 M226 162 h-18" class="ln"/>${t(250, 104, d.moving, 'b', 'middle')}
  ${person(440, 206, true)}${t(450, 120, d.still, '', 'middle')}
  <path d="M676 34 a18 18 0 1 0 18 24 a14 14 0 0 1 -18 -24 Z" class="ink"/>${t(640, 84, d.dark[0], 'b')}${t(640, 101, d.dark[1], '')}${t(640, 118, d.dark[2] ?? '', '')}`;
  return svg(W, H, body);
}

/** mmWave presence next to PIR motion: the same person sitting still, two outcomes. */
export function presenceFlow(d) {
  const H = 240;
  const panel = (x, title, radar, note) => {
    const sensor = d.ceiling ? `<rect x="${x + 160}" y="34" width="34" height="9" rx="4" class="${radar ? 'hl' : 'ink'}"/>` : `<rect x="${x + 14}" y="70" width="12" height="22" rx="3" class="${radar ? 'hl' : 'ink'}"/>`;
    const sx = d.ceiling ? x + 177 : x + 26, sy = d.ceiling ? 43 : 81;
    const waves = radar ? [26, 46, 66].map(r => d.ceiling ? `<path d="M${sx - r} ${sy + 4} a${r} ${r} 0 0 0 ${2 * r} 0" class="zone-line"/>` : `<path d="M${sx + 4} ${sy - r} a${r} ${r} 0 0 1 0 ${2 * r}" class="zone-line"/>`).join('') : '';
    return `${t(x, 18, title, 'b')}<rect x="${x}" y="30" width="350" height="164" class="room-box"/>${sensor}${waves}
    <circle cx="${x + 176}" cy="${120}" r="8" class="ink"/><path d="M${x + 176} 128 V156 H${x + 202} V194 M${x + 166} 156 h46 M${x + 166} 156 V194 M${x + 166} 156 V124" class="ink"/>
    ${radar ? `<path d="M${x + 190} 134 q5 4 0 8 M${x + 196} 131 q8 7 0 14" class="mk-line"/>` : ''}
    ${ICON.lamp(x + 300, 66, radar)}${t(x, 214, note[0], radar ? 'a' : '')}${t(x, 230, note[1] ?? '', radar ? 'a' : '')}`;
  };
  return svg(W, H, `${panel(10, d.pir.title, false, d.pir.note)}${panel(420, d.radar.title, true, d.radar.note)}`);
}

/** A door contact: magnet on the door, sensor on the frame; apart means open, and the hub acts on it. */
export function contactFlow(d) {
  const H = 220, cy = 110;
  const body = `<rect x="30" y="20" width="120" height="180" class="room-box"/><path d="M40 30 L104 44 V196 L40 190 Z" class="ink"/>
  <rect x="112" y="40" width="12" height="28" rx="2" class="hl"/><rect x="92" y="46" width="8" height="18" rx="2" class="hl"/>
  ${t(170, 50, d.sensor, 'a')}${t(170, 66, d.magnet, '')}${t(170, 82, d.apart, '')}
  ${dashed(150, cy + 30, 300, cy)}${tip(304, cy, 'sig')}${hubBox(304, cy)}
  ${d.actions.map((o, i) => `${elbow(422, cy, 470, 534, cy + (i - (d.actions.length - 1) / 2) * 58, 'wire on')}${row(560, cy + (i - (d.actions.length - 1) / 2) * 58, { ...o, on: true })}`).join('')}`;
  return svg(W, H, body);
}

/** Vibration: a knock on a safe or cabinet reaches the hub as an alert. */
export function vibrationFlow(d) {
  const H = 210, cy = 110;
  const body = `<rect x="40" y="70" width="120" height="110" rx="6" class="ink"/><circle cx="100" cy="125" r="18" class="node"/><path d="M100 107 v10" class="ln"/>
  <rect x="80" y="56" width="40" height="14" rx="3" class="hl"/><path d="M68 50 q-8 -12 0 -24 M132 50 q8 -12 0 -24 M56 54 q-12 -18 0 -36 M144 54 q12 -18 0 -36" class="mk-line"/>
  ${t(100, 200, d.caption, '', 'middle')}${dashed(160, cy, 300, cy)}${tip(304, cy, 'sig')}${t(232, cy - 10, d.via, 'a', 'middle')}${hubBox(304, cy)}
  ${elbow(422, cy, 470, 534, cy, 'wire on')}${row(560, cy, { icon: 'phone', label: d.alert[0], state: d.alert[1], on: true })}`;
  return svg(W, H, body);
}

/** LED strip controllers: power supply (where there is one), the Lume controller, then its output channels. */
export function stripFlow(d) {
  const H = 230, cy = 112;
  let x = 20, body = '';
  if (d.psu) {
    body += `${mains(40, cy, d.mains)}<path d="M57 ${cy} H96" class="wire"/>${tip(100, cy)}${box(100, cy - 30, 150, 60, d.psu)}<path d="M250 ${cy} H286" class="wire"/>${tip(290, cy)}`;
    x = 290;
  } else {
    body += d.app ? appAbove(95, cy - 32, d.app) : '';
    x = 20;
  }
  body += box(x, cy - 32, d.img ? 166 : 150, 64, d.ctl, 'hl', d.img);
  const outs = d.outputs, n = outs.length;
  const ys = rowsY(n, cy, n > 3 ? 26 : 40);
  const ox = x + (d.img ? 166 : 150), ex = ox + 120;
  body += outs.map((o, i) => `<path d="M${ox} ${cy + (i - (n - 1) / 2) * 8} C${ox + 50} ${cy + (i - (n - 1) / 2) * 8} ${ox + 50} ${ys[i]} ${ex} ${ys[i]}" class="wire on"/>${t(ex - 8, ys[i] - 5, o, 'a', 'end')}`).join('');
  if (d.fixture) body += `${ICON.lamp(ex + 50, cy, true)}${t(ex + 80, cy - 2, d.to, 'b')}${t(ex + 80, cy + 15, d.toSub ?? '', '')}`;
  else body += `<path d="M${ex} ${ys[0] - 10} V${ys[n - 1] + 10}" class="ink"/>${strip(ex + 20, cy, 190, d.to)}${d.toSub ? t(ex + 115, cy + 48, d.toSub, 'a', 'middle') : ''}`;
  return svg(W, H, body);
}

/** Hubs: the router cable on the left, Zigbee devices on the right, and what else the hub bridges to. */
export function hubFlow(d) {
  const H = 230, cy = 120;
  const ys = rowsY(d.devices.length, cy, 52);
  let body = `${ICON.router(60, cy)}${t(60, cy + 34, d.router, '', 'middle')}<path d="M84 ${cy} H200" class="wire"/>${tip(204, cy)}${t(144, cy - 10, d.cable, '', 'middle')}
  ${box(204, cy - 32, d.img ? 176 : 150, 64, d.hub, 'hl', d.img)}
  ${d.devices.map((o, i) => `${dashed(d.img ? 380 : 354, cy, 520, ys[i])}${row(546, ys[i], o)}`).join('')}${t(440, cy - 46, d.via, 'a', 'middle')}`;
  if (d.bridge) body += `<path d="M279 ${cy - 32} V40" class="wire on"/><rect x="214" y="10" width="130" height="30" rx="6" class="scene"/>${t(279, 30, d.bridge, 'a', 'middle')}`;
  return svg(W, H, body);
}

/** Convergia: one local gateway, with every system it brings in around it. */
export function convergiaFlow(d) {
  const H = 240, cx = 390, cy = 120;
  const n = d.systems.length;
  const spokes = d.systems.map((s, i) => {
    const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
    const x = cx + Math.cos(a) * 280, y = cy + Math.sin(a) * 92;
    return `<path d="M${cx + Math.cos(a) * 80} ${cy + Math.sin(a) * 30} L${x - Math.cos(a) * 30} ${y - Math.sin(a) * 12}" class="wire"/>${t(x, y + 4, s, 'b', 'middle')}`;
  }).join('');
  return svg(W, H, `${spokes}${box(cx - 80, cy - 30, 160, 60, d.hub, 'hl', d.img)}`);
}

/** Core VRV: wired to the central AC's communication port, and to the hub over Zigbee. */
export function vrvFlow(d) {
  const H = 220, cy = 110;
  const body = `${hubBox(20, cy, d.hubLabel)}${dashed(138, cy, 240, cy)}${tip(244, cy, 'sig')}${t(190, cy - 10, d.via, 'a', 'middle')}
  ${box(244, cy - 32, 150, 64, d.gateway, 'hl', d.img)}<path d="M394 ${cy} H480" class="wire"/>${tip(484, cy)}${t(438, cy - 10, d.port, '', 'middle')}
  <rect x="484" y="${cy - 36}" width="90" height="72" rx="6" class="ink"/><circle cx="529" cy="${cy}" r="22" class="node"/>${t(529, cy + 56, d.outdoor, 'b', 'middle')}
  ${[0, 1, 2].map(i => `<path d="M574 ${cy} H610 V${50 + i * 60} H640" class="wire"/>${ICON.ac(670, 50 + i * 60, true)}`).join('')}${t(704, 114, d.indoor, 'b')}`;
  return svg(W, H, body);
}

/** Core DALI: on a DIN rail, talking to DALI drivers over the 2-wire bus. */
export function daliFlow(d) {
  const H = 230, cy = 112;
  const body = `${hubBox(20, cy, d.hubLabel)}${dashed(138, cy, 220, cy)}${tip(224, cy, 'sig')}${t(180, cy - 10, d.via, 'a', 'middle')}
  ${box(224, cy - 32, 150, 64, d.gateway, 'hl', d.img)}
  <path d="M374 ${cy - 4} H720 M374 ${cy + 4} H720" class="ink"/>${t(548, cy - 14, d.bus, 'a', 'middle')}
  ${[0, 1, 2].map(i => `<path d="M${440 + i * 110} ${cy + 4} V${cy + 34}" class="ink"/><rect x="${410 + i * 110}" y="${cy + 34}" width="60" height="26" rx="4" class="node"/>${t(440 + i * 110, cy + 51, d.driver, '', 'middle')}${ICON.lamp(440 + i * 110, cy + 90, true)}`).join('')}
  ${t(374, 30, d.count, 'b')}`;
  return svg(W, H, body);
}

/** Reach: infrared needs a line of sight; RF (Reach IR+) does not; IR Pro adds a reading of the room. */
export function irFlow(d) {
  const H = 230, cy = 120;
  const ys = rowsY(d.devices.length, cy, d.devices.length > 2 ? 48 : 70);
  const beam = (y, rf) => (rf
    ? `<path d="M168 ${cy} C 300 ${cy} 380 ${y + 22} 470 ${y + 8} T 520 ${y}" class="sig"/>`
    : `<path d="M168 ${cy} L520 ${y}" class="ln dash"/>`);
  const core = d.img ? `<circle cx="120" cy="${cy}" r="34" fill="#fff"/>${thumb(96, cy - 24, 48, d.img, false)}`
    : d.screen ? `<rect x="98" y="${cy - 16}" width="44" height="32" rx="3" class="node"/>${t(120, cy + 5, d.screen, 'a', 'middle')}` : `<circle cx="120" cy="${cy}" r="10" class="node"/>`;
  const body = `<circle cx="120" cy="${cy}" r="40" class="hl"/>${core}
  ${t(120, cy + 62, d.name, 'b', 'middle')}${t(120, cy + 78, d.wifi, '', 'middle')}
  ${d.devices.map((o, i) => `${beam(ys[i], o.rf)}${row(546, ys[i], { ...o, on: true })}`).join('')}
  ${t(300, 30, d.ir, 'a')}${d.rf ? t(300, 214, d.rf, 'a') : ''}`;
  return svg(W, H, body);
}

/** The Lume page: a small drawing of a controller's output channels running to its strip or fixture. */
export function outputsMini({ outs, to }) {
  const n = outs.length, gap = 17, H = 20 + n * gap + 18;
  const cy = 10 + (n * gap) / 2;
  const ys = rowsY(n, cy, gap);
  const lines = outs.map((o, i) => `<path d="M42 ${cy} C70 ${cy} 70 ${ys[i]} 110 ${ys[i]} H170" class="wire on"/>${t(174, ys[i] + 4, o, 'a')}`).join('');
  return svg(230, H, `<rect x="4" y="${cy - 14}" width="38" height="28" rx="5" class="hl"/>${lines}${t(4, H - 4, `To: ${to}`, '')}`);
}

// --- Book-wide drawing: the open stack ---------------------------------

/** A small mark before a name on the right of the stack drawing: a logo image when there is one, else a phone or a dot. */
const mark = (x, y, src, phone) => (src ? `<image href="${esc(src)}" x="${x - 9}" y="${y - 9}" width="18" height="18" opacity=".8"/>`
  : phone ? ICON.phone(x, y) : `<circle cx="${x}" cy="${y}" r="4" class="ink"/>`);

/**
 * The open stack: Smartify devices talk Zigbee to Core; Core reaches the app, Alexa and Google Home; Core Matter adds
 * Apple Home and Matter apps; Reach uses Wi-Fi. `logos` maps an output name to a logo URL.
 */
export function stackFlow(d, logos = {}) {
  const Wd = 800, n = d.devices.length, gap = 62, top = 44;
  const cy = top + (n * gap - 12) / 2;
  const devs = d.devices.map(([name, sub, pending], i) => {
    const y = top + i * gap;
    return `${box(20, y, 172, 50, [name, sub], pending ? 'ghost-node' : 'node')}${dashed(192, y + 25, 318, cy)}`;
  }).join('');
  const out = (name, y, cls) => `<path d="M480 ${cy} H540 V${y} H${592 - 6}" class="${cls}"/>${tip(592, y, cls)}${mark(612, y, logos[name], name === d.outs[0])}${t(632, y + 4.5, name, 'b')}`;
  const ysA = d.outs.map((_, i) => cy - 96 + i * 44);
  const ysB = d.matterOuts.map((_, i) => cy + 70 + i * 40);
  const ry = cy + n * gap / 2 + 96;
  return svg(Wd, ry + 60, `
  ${t(20, 22, d.devicesLabel, 'm')}
  ${devs}${t(255, 32, d.via, 'a', 'middle')}
  ${box(318, cy - 36, 162, 72, d.hub, 'hl')}
  ${ysA.map((y, i) => out(d.outs[i], y, 'wire')).join('')}
  ${t(632, ysB[0] - 26, d.matterLabel, 'a')}
  ${ysB.map((y, i) => out(d.matterOuts[i], y, 'wire on')).join('')}
  <path d="M20 ${ry - 44} H${Wd}" class="ghost"/>
  ${box(20, ry - 25, 172, 50, d.reach)}
  <path d="M192 ${ry} H${336 - 6}" class="wire"/>${tip(336, ry)}${t(262, ry - 10, d.wifi, 'b', 'middle')}
  ${ICON.router(370, ry)}${t(370, ry + 34, d.router, '', 'middle')}
  <path d="M400 ${ry} H${592 - 6}" class="wire"/>${tip(592, ry)}${t(612, ry + 4.5, d.reachTo, 'b')}`);
}

// --- Dealer edition: how the mesh covers a home ------------------------------------------------------

/**
 * Two floors in plan: a Core on each, mains devices (solid) relaying the signal room to room, battery sensors (hollow)
 * linking to the nearest mains device, a faint reach circle around each, and a note on the walls. `d` holds the labels.
 */
export function meshPlan(d) {
  const FW = 400, FH = 320, gap = 50, top = 34;
  const floor = (ox, name, core, mains, sensors, links) => {
    const at = ([x, y]) => [ox + x, top + y];
    const walls = `<rect x="${ox}" y="${top}" width="${FW}" height="${FH}" class="wall"/>
      <path d="M${ox + 170} ${top} V${top + 120} M${ox + 170} ${top + 170} V${top + FH} M${ox} ${top + 150} H${ox + 120} M${ox + 170} ${top + 160} H${ox + FW}" class="wall" style="stroke-width:3"/>`;
    // Each device's reach, clipped to the floor.
    const clip = `mp-${ox}`;
    const reach = `<clipPath id="${clip}"><rect x="${ox}" y="${top}" width="${FW}" height="${FH}"/></clipPath><g clip-path="url(#${clip})">${[core, ...mains].map(p => { const [x, y] = at(p); return `<circle cx="${x}" cy="${y}" r="66" class="zone"/>`; }).join('')}</g>`;
    const hops = links.map(([a, b]) => { const [x1, y1] = at(a), [x2, y2] = at(b); return `<path d="M${x1} ${y1} L${x2} ${y2}" class="wire on"/>`; }).join('');
    const sens = sensors.map(([p, to]) => { const [x, y] = at(p), [x2, y2] = at(to); return `<path d="M${x} ${y} L${x2} ${y2}" class="sig"/><circle cx="${x}" cy="${y}" r="6.5" class="node"/>`; }).join('');
    const ms = mains.map(p => { const [x, y] = at(p); return `<circle cx="${x}" cy="${y}" r="7.5" class="pt"/>`; }).join('');
    const [cx, cy] = at(core);
    return `${reach}${walls}${hops}${sens}${ms}<rect x="${cx - 14}" y="${cy - 14}" width="28" height="28" rx="6" fill="#fff"/><rect x="${cx - 14}" y="${cy - 14}" width="28" height="28" rx="6" class="hl"/>${t(cx, cy + 4.5, 'C', 'a', 'middle')}${t(ox, top - 12, name, 'room')}`;
  };
  const g = floor(0, d.floors[0], [80, 210], [[250, 230], [320, 90], [90, 70], [230, 60]], [[[30, 270], [80, 210]], [[350, 280], [250, 230]], [[140, 30], [90, 70]]],
    [[[80, 210], [250, 230]], [[250, 230], [320, 90]], [[80, 210], [90, 70]], [[90, 70], [230, 60]], [[230, 60], [320, 90]]]);
  const f = floor(FW + gap, d.floors[1], [270, 220], [[110, 240], [80, 80], [300, 70]], [[[30, 180], [110, 240]], [[200, 30], [80, 80]], [[350, 140], [300, 70]]],
    [[[270, 220], [110, 240]], [[110, 240], [80, 80]], [[270, 220], [300, 70]]]);
  const W = FW * 2 + gap, ly = top + FH + 78;
  const legend = `<rect x="0" y="${ly - 11}" width="22" height="22" rx="5" class="hl"/>${t(11, ly + 4.5, 'C', 'a', 'middle')}${t(32, ly + 4.5, d.core, 'b')}
    <circle cx="160" cy="${ly}" r="7.5" class="pt"/>${t(176, ly + 4.5, d.repeater, '')}
    <circle cx="370" cy="${ly}" r="6.5" class="node"/>${t(385, ly + 4.5, d.sensor, '')}
    <path d="M520 ${ly} H556" class="wire on"/>${t(564, ly + 4.5, d.hop, '')}
    <path d="M${FW + 140} ${top + 160} h-60" class="lead"/>`;
  // The wall note sits under the plan, with a leader up to an inner wall.
  const wallNote = `<path d="M120 ${top + 150} V${top + FH + 24}" class="lead"/><circle cx="120" cy="${top + 150}" r="2.5" class="pt"/>${t(130, top + FH + 32, d.wall, 'a')}`;
  return svg(W, ly + 20, `${g}${f}${legend.replace(/<path d="M[\d.]+ [\d.]+ h-60" class="lead"\/>/, '')}${wallNote}`, 'meshplan');
}
