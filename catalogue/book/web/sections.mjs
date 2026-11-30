// The book's pages as web sections: a stable anchor and a section name for each, and the brochure's A/B marks.
// Pure string work on the assembled book HTML, so the anchors are testable without Chrome or the photos.
import { chapterPages, CHAPTER_START } from '../templates.mjs';
import { DEALER_STARTS } from '../dealer.mjs';
import { CONTENTS } from '../copy.mjs';
import * as X from '../dealer-copy.mjs';

/** Public link names, the same rule as catalogue/pages.json: lower-case, "+" becomes "-plus". */
export const slug = name => name.toLowerCase().replace(/\+/g, '-plus').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Chapter id -> anchor, where it differs. Names reuse catalogue/pages.json.
const CHAPTER_ANCHOR = {
  customer: { how: 'how-it-works', lume: 'dimming', privacy: 'privacy', specs: 'specifications', prices: 'master-price-list', back: 'get-started' },
  technical: { choosing: 'choosing-a-module', electrician: 'before-the-electrician-leaves', boxes: 'back-boxes', setup: 'setting-up', specs: 'specifications', partner: 'partner-programme', portal: 'business-portal', support: 'warranty-and-support', back: 'get-started' },
};
// Pages with their own anchor, by the start of their class list.
const PAGE_ANCHOR = {
  customer: [['cover', 'top'], ['open', 'about-smartify'], ['contents', 'contents'], ['split summary', 'compatibility'], ['explain strips', 'lume'], ['explain sensor-plan', 'sensor-plan'], ['explain layer-pick', 'which-module'], ['prices', 'master-price-list'], ['photo warranty', 'warranty-and-support']],
  technical: [['d-cover', 'top'], ['contents d-contents', 'contents'], ['d-system d-mesh', 'mesh'], ['d-table d-cores', 'choosing-a-core'], ['d-conv2', 'convergia-details'], ['d-partner d-services', 'demo-kits']],
};

export const splitPages = html => html.slice(html.indexOf('<body>') + 6, html.lastIndexOf('</body>')).trim().split(/\n(?=<section class="page)/);

/**
 * Add `id` and `data-name` to every page. `names` maps a product's sku to its name.
 * Returns the pages and the chapter id -> anchor map the contents rows link to.
 */
export function annotate(pages, kind, names) {
  const starts = kind === 'technical' ? DEALER_STARTS : CHAPTER_START;
  const chapters = (kind === 'technical' ? X.CONTENTS : CONTENTS).chapters;
  const at = chapterPages(pages, starts);
  const anchors = {};
  const used = new Set();
  const out = [...pages];
  const startOf = new Map();
  for (const [id] of chapters) if (at[id]) startOf.set(at[id] - 1, id);
  let chapter = 'Smartify';
  out.forEach((html, i) => {
    const cls = html.match(/^<section class="page ([^"]*)"/)[1];
    const sku = html.match(/^<section[^>]*data-product="([^"]+)"/)?.[1];
    const ch = startOf.get(i);
    if (ch) chapter = chapters.find(c => c[0] === ch)[1];
    const own = PAGE_ANCHOR[kind].find(([prefix]) => cls === prefix || cls.startsWith(`${prefix} `))?.[1];
    const fromChapter = ch ? CHAPTER_ANCHOR[kind][ch] ?? ch : null;
    let id = sku ? slug(names.get(sku)) : own ?? fromChapter;
    if (id && used.has(id)) id = null;
    if (id) used.add(id);
    // A chapter that starts on a page with its own anchor (a product, say) is reached by that anchor.
    if (ch) anchors[ch] = id === fromChapter || !used.has(fromChapter) ? fromChapter : id ?? fromChapter;
    // The closing page exists once per version: both sit behind one anchor.
    const variant = cls.match(/\bonly-([ab])\b/)?.[1];
    let shared = '';
    if (variant && cls.startsWith('back ')) {
      if (ch) shared = '<span class="wx-anchor" id="get-started"></span>\n';
      id = `get-started-${variant}`;
    }
    const extra = shared || (ch && !variant && anchors[ch] !== id ? `<span class="wx-anchor" id="${anchors[ch]}"></span>\n` : '');
    if (extra) used.add(anchors[ch]);
    id ??= `p${i + 1}`;
    const name = sku ? names.get(sku) : chapter;
    out[i] = `${extra}${html.replace('<section ', `<section id="${id}" data-name="${name.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}" `)}`;
  });
  return { pages: out, anchors };
}

/** Mark a page or contents row as belonging to one variant only. */
export const only = (html, v) => html.replace(/class="((?:page|ix)\b[^"]*)"/, `class="$1 only-${v}"`);

/**
 * One brochure holding both variants: A's pages, with the price list and A's closing page marked A-only and B's closing
 * page marked B-only. The contents page keeps both versions of the rows whose page or presence differs.
 */
export function mergeVariants(a, b) {
  const isPrice = h => /^<section class="page prices"/.test(h);
  const rows = h => h.match(/<li class="ix" data-ch="[^"]+">[\s\S]*?<\/li>/g) ?? [];
  // The two books are composed in different temp folders, so image paths are left out of the comparison.
  const same = (x, y) => x?.replace(/src="[^"]*"/g, '') === y?.replace(/src="[^"]*"/g, '');
  const bContents = rows(b.find(h => h.startsWith('<section class="page contents"')));
  const merged = a.slice(0, -1).map(h => {
    if (isPrice(h)) return only(h, 'a');
    if (!h.startsWith('<section class="page contents"')) return h;
    return rows(h).reduce((s, row) => {
      const id = row.match(/data-ch="([^"]+)"/)[1];
      const other = bContents.find(r => r.includes(`data-ch="${id}"`));
      return same(row, other) ? s : s.replace(row, only(row, 'a') + (other ? only(other, 'b') : ''));
    }, h);
  });
  return [...merged, only(a.at(-1), 'a'), only(b.at(-1), 'b')];
}
