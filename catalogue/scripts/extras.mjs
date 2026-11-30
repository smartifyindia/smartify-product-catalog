// Single-document pages such as /dorset: the catalogue viewer pointed at one PDF, with its own link preview.
import { SITE, escapeHtml, fillTemplate } from './links.mjs';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const RESERVED = new Set(['p', 'files', 'images', 'previews', 'vendor', 'index', 'release', 'pages', '404', 'brochure', 'technical', 'editions']);

export function validateExtra(extra) {
  if (!SLUG.test(extra.slug) || RESERVED.has(extra.slug)) throw new Error(`Invalid page address: ${extra.slug}`);
  if (!extra.title?.trim() || !extra.blurb?.trim() || !Number.isInteger(extra.pages) || extra.pages < 1 || !/^\d{4}-\d{2}-\d{2}$/.test(extra.updated)) throw new Error(`Page /${extra.slug} needs a title, blurb, page count and date`);
  if (extra.source !== `files/${extra.filename}` || !/^[A-Za-z0-9-]+\.pdf$/.test(extra.filename) || !/^[a-f0-9]{64}$/.test(extra.sha256) || !Number.isSafeInteger(extra.bytes) || extra.bytes < 1) throw new Error(`Invalid PDF record for /${extra.slug}`);
}

// A collaboration page shows both marks, the partner's first, so it never reads as Smartify's own product.
function lockup(extra) {
  const smartify = '<a class="brand" href="https://smartify.in/"><img src="/images/smartify-logo.png" alt="Smartify"></a>';
  if (!extra.partner) return smartify;
  if (!/^\/images\/[a-z0-9-]+\.png$/.test(extra.partner.logo)) throw new Error(`Invalid partner logo for /${extra.slug}`);
  return `<div class="lockup"><img src="${extra.partner.logo}" alt="${escapeHtml(extra.partner.name)}"><span aria-hidden="true">×</span>${smartify}</div>`;
}

function withHeader(html, extra) {
  const marker = '<div class="app">';
  if (!html.includes(marker)) throw new Error('Viewer template has no app wrapper');
  const message = encodeURIComponent(`Hi, I saw the ${extra.title}. Ref: ${extra.slug.toUpperCase()}`);
  const header = `<header class="brandbar">${lockup(extra)}<a class="button primary" href="https://wa.me/917949121212?text=${message}" rel="noopener">Enquire</a></header>`;
  return html.replace(marker, () => `${marker}\n    ${header}`);
}

const SAVE_DIALOG = /<dialog id="save"[\s\S]*?<\/dialog>/;

export function extraPage(template, extra) {
  const url = `/files/${extra.sha256}/${extra.filename}`;
  const size = (extra.bytes / 1e6).toFixed(1);
  const date = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${extra.updated}T00:00:00Z`));
  const dialog = `<dialog id="save" class="panel small" aria-labelledby="save-title">
    <div class="panel-head"><h2 id="save-title">Download</h2><button type="button" class="button" data-close>Close</button></div>
    <div class="save-body">
      <a class="save-option primary" href="${url}?download=1" download="${extra.filename}">
        <strong>Download PDF <span>${size} MB</span></strong>
        <small>${escapeHtml(extra.title)}, ${extra.pages} pages.</small>
      </a>
      <p class="save-links"><a href="${url}" target="_blank" rel="noopener">Open the PDF in your browser</a> <span aria-hidden="true">&middot;</span> <a href="https://smartify.in/">Visit smartify.in</a></p>
      <p class="save-meta">${extra.pages} pages. Updated ${date}.</p>
      <p class="save-tip"><strong>Sharing with someone?</strong> Send them the link to this page, <span class="select-all">catalog.smartify.in/${extra.slug}</span>.</p>
    </div>
  </dialog>`;
  if (!SAVE_DIALOG.test(template)) throw new Error('Viewer template has no download dialog');
  const marker = 'data-pages="{{PAGES}}"';
  if (!template.includes(marker)) throw new Error('Viewer template has no page count');
  const shaped = template
    .replace(SAVE_DIALOG, () => dialog)
    .replace(marker, `${marker} data-base="/${extra.slug}" data-name="${escapeHtml(extra.title)}" data-size="595x842"`)
    .replace('aria-label="Catalogue" ', `aria-label="${escapeHtml(extra.title)}" `);
  // A branded page gets a slim Smartify header with an enquiry button above another brand's document.
  const framed = extra.branded ? withHeader(shaped, extra) : shaped;
  return fillTemplate(framed, {
    TITLE: `${extra.title} | Smartify`,
    DESCRIPTION: `${extra.title}: ${extra.blurb}. ${extra.pages} pages.`,
    OG_TITLE: `${extra.title} | Smartify`,
    OG_DESCRIPTION: `${extra.blurb}. ${extra.pages} pages.`,
    CANONICAL: `${SITE}/${extra.slug}`,
    OG_IMAGE: `${SITE}/previews/${extra.slug}.jpg`,
    OG_IMAGE_ALT: `${extra.title} cover`,
    COVER: `/previews/${extra.slug}.jpg`,
    MOBILE_URL: url,
    PAGES: String(extra.pages),
    LINKS: '[]',
  });
}
