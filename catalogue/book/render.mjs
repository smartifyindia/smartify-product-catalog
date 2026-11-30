import { chromium } from 'playwright-core';
import { mkdtemp, writeFile, cp, rm, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';

// Scroll overflow of a few px is rounding. Display headings get a larger allowance for glyph padding (see below).
const TOLERANCE = 4;
const SHADOW_PAD = 170;

/**
 * Chrome rasterises a CSS drop-shadow filter at about 300 dpi inside the PDF, which makes the file huge.
 * Capture each filtered render once, at the page's device scale, and swap in that image with the filter off.
 */
async function bakeShadows(page) {
  await page.addStyleTag({ content: 'html,body{background:transparent!important} body.baking *{visibility:hidden!important} body.baking .baking-target{visibility:visible!important}' });
  const count = await page.evaluate(() => document.querySelectorAll('.shot img').length);
  const done = new Map();
  for (let i = 0; i < count; i++) {
    const info = await page.evaluate(([n, pad]) => {
      const img = document.querySelectorAll('.shot img')[n];
      const r = img.getBoundingClientRect();
      const sx = scrollX, sy = scrollY;
      // Clip to the document: anything outside the page is cut off by .page anyway.
      const dw = document.documentElement.scrollWidth, dh = document.documentElement.scrollHeight;
      const x0 = Math.max(0, Math.floor(r.left + sx - pad)), y0 = Math.max(0, Math.floor(r.top + sy - pad));
      const x1 = Math.min(dw, Math.ceil(r.right + sx + pad)), y1 = Math.min(dh, Math.ceil(r.bottom + sy + pad));
      const x = x0, y = y0, w = x1 - x0, h = y1 - y0;
      const t = getComputedStyle(img);
      return { x, y, w, h, key: [img.src, w, h, t.filter, t.transform, t.objectPosition].join('|') };
    }, [i, SHADOW_PAD]);
    let url = done.get(info.key);
    if (!url) {
      await page.evaluate(n => { document.body.classList.add('baking'); document.querySelectorAll('.shot img')[n].classList.add('baking-target'); }, i);
      const png = await page.screenshot({ clip: { x: info.x, y: info.y, width: info.w, height: info.h }, fullPage: true, omitBackground: true, type: 'png' });
      await page.evaluate(n => { document.body.classList.remove('baking'); document.querySelectorAll('.shot img')[n].classList.remove('baking-target'); }, i);
      url = `data:image/png;base64,${png.toString('base64')}`;
      done.set(info.key, url);
    }
    await page.evaluate(([n, u, x, y, w, h]) => {
      const img = document.querySelectorAll('.shot img')[n];
      const shot = img.parentElement.getBoundingClientRect();
      img.src = u;
      img.style.cssText = `position:absolute;max-width:none;max-height:none;object-fit:fill;filter:none;transform:none;left:${x - scrollX - shot.left}px;top:${y - scrollY - shot.top}px;width:${w}px;height:${h}px`;
    }, [i, url, info.x, info.y, info.w, info.h]);
  }
  await page.evaluate(() => Promise.all([...document.images].map(i => i.decode().catch(() => {}))));
}

/**
 * Render book HTML to a PDF with Chrome. `assetsDir` (optional) is copied next to the HTML as `assets/`.
 * Resolves with the page count and every `.page` that overflows its own box.
 */
export async function renderPdf(html, { outPath, assetsDir, shadowScale = 0 } = {}) {
  const dir = await mkdtemp(join(tmpdir(), 'book-render-'));
  let browser;
  try {
    if (assetsDir) await cp(assetsDir, join(dir, 'assets'), { recursive: true });
    await writeFile(join(dir, 'book.html'), html);
    browser = await chromium.launch({ channel: 'chrome' });
    const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: shadowScale || 1 });
    await page.goto(`file://${join(dir, 'book.html')}`, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    // A face that failed to load silently falls back to Georgia, so report every errored face and every missing family.
    const fonts = await page.evaluate(() => {
      const faces = [...document.fonts];
      return {
        errors: [...new Set(faces.filter(f => f.status === 'error').map(f => `${f.family} ${f.weight}`))],
        loaded: [...new Set(faces.filter(f => f.status === 'loaded').map(f => f.family.replace(/["']/g, '')))],
      };
    });
    const overflow = await page.evaluate(TOL => {
      const out = [];
      const name = el => el.tagName.toLowerCase() + (el.className ? '.' + String(el.className).trim().split(/\s+/).join('.') : '');
      document.querySelectorAll('.page').forEach((pg, i) => {
        const box = pg.getBoundingClientRect();
        const before = out.length;
        for (const el of pg.children) {
          const r = el.getBoundingClientRect();
          const spills = r.bottom > box.bottom + 1 || r.right > box.right + 1;
          const dy = el.scrollHeight - el.clientHeight, dx = el.scrollWidth - el.clientWidth;
          // Only display headings (line-height under 1) poke out by a fraction of their font size, so only an
          // element that holds a display heading plus at most a short label gets that allowance.
          let tol = TOL;
          const displays = [...(el.matches('.display') ? [el] : el.querySelectorAll('.display'))];
          if (displays.length) {
            const inDisplay = displays.reduce((n, d) => n + d.innerText.length, 0);
            if (el.innerText.length - inDisplay <= 40) tol = Math.max(TOL, Math.max(...displays.map(d => parseFloat(getComputedStyle(d).fontSize))) * 0.25);
          }
          if (dy > tol || dx > TOL || spills) out.push({ page: i + 1, selector: name(el), dy, dx });
        }
        if (out.length === before && (pg.scrollHeight - pg.clientHeight > TOL || pg.scrollWidth - pg.clientWidth > TOL)) out.push({ page: i + 1, selector: '.page' });
      });
      return out;
    }, TOLERANCE);
    const pages = await page.evaluate(() => document.querySelectorAll('.page').length);
    if (shadowScale) await bakeShadows(page);
    if (outPath) {
      await mkdir(dirname(outPath), { recursive: true });
      await page.pdf({ path: outPath, preferCSSPageSize: true, printBackground: true });
    }
    return { pages, overflow, fonts };
  } finally {
    await browser?.close();
    await rm(dir, { recursive: true, force: true });
  }
}
