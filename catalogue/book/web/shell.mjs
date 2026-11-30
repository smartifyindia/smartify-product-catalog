// The web page around the book's sections: head and link preview, the slim header, the contents list and the bottom bar.
import { esc } from '../ui.mjs';

export const SITE = 'https://catalog.smartify.in';
const SIGN_UP = 'https://business.smartify.in/sign-up/';

const CHAT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4Z"/><path d="M8 9.5h8M8 12.5h5"/></svg>';
const DOWN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg>';
const LIST = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
const CLOSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';

/**
 * `v` is { downloads: [{ only, url, bytes }], chats: [{ only, url }] }; `only` ('a' | 'b' | null) shows a link in one
 * brochure variant. Asset URLs are absolute, so /brochure and /brochure/ both work.
 */
export function shell({ edition, title, description, home, body, menu, assets, og, ogAlt, downloads, chats, signUp = false, first }) {
  const mark = o => (o ? ` only-${o}` : '');
  const download = downloads.map(d => `<a class="wx-btn wx-line wx-pdf${mark(d.only)}" href="${esc(d.url)}?download=1" aria-label="Download PDF, ${(d.bytes / 1e6).toFixed(0)} MB">${DOWN}<span><em>Download </em>PDF</span></a>`).join('');
  const chat = chats.map(c => `<a class="wx-btn wx-fill wx-chat${mark(c.only)}" href="${esc(c.url)}" rel="noopener">${CHAT}<span>${signUp ? 'WhatsApp' : 'Message us on WhatsApp'}</span></a>`).join('');
  const url = `${SITE}/${edition}`;
  return `<!doctype html>
<html lang="en" data-edition="${edition}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#ffffff">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Smartify">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}${og}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(ogAlt)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${assets.mark}">
<link rel="preload" href="${assets.font}" as="font" type="font/woff2" crossorigin>
${first ? `<link rel="preload" as="image" href="${first.src}" imagesrcset="${first.srcset}" imagesizes="${first.sizes}" fetchpriority="high">\n` : ''}<link rel="stylesheet" href="${assets.chrome}">
<link rel="stylesheet" href="${assets.mobile}" media="screen and (max-width: 899.98px)">
<link rel="stylesheet" href="${assets.desktop}" media="screen and (min-width: 900px)">
<script src="${assets.js}"></script>
</head>
<body>
<header class="wx-head">
  <a class="wx-home" href="#top" aria-label="Back to the start"><img src="${assets.mark}" alt="Smartify" width="28" height="28"></a>
  <span class="wx-where" data-home="${esc(home)}">${esc(home)}</span>
  ${download}
  <a class="wx-btn wx-line wx-open" href="#contents">${LIST}<span>Contents</span></a>
  <span class="wx-progress" aria-hidden="true"><i></i></span>
</header>
<main>
${body}
</main>
<nav class="wx-bar" aria-label="Contact">
  ${signUp ? `<a class="wx-btn wx-line wx-signup" href="${SIGN_UP}">Sign up</a>` : ''}${chat}
</nav>
<dialog id="wx-menu" class="wx-menu" aria-label="Contents">
  <div class="wx-menu-head"><span>Contents</span><button type="button" class="wx-btn wx-line wx-close">${CLOSE}<span>Close</span></button></div>
  ${menu}
</dialog>
</body>
</html>
`;
}
