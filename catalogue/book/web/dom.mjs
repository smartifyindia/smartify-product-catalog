// Runs inside Chrome on the assembled book (at its design size), turning print pages into web markup. Each function is
// serialised by page.evaluate, so it must not use anything outside its own body.

/** Links, table labels, scrollable drawings and percentage positions. Returns the images to convert. */
export function transform(anchors) {
  const doc = document;
  const pages = [...doc.querySelectorAll('section.page')];
  const link = (el, href, label) => {
    const a = doc.createElement('a');
    a.className = 'go';
    a.href = `#${href}`;
    a.setAttribute('aria-label', label.replace(/\s+/g, ' ').trim());
    el.classList.add('linked');
    el.append(a);
  };
  for (const li of doc.querySelectorAll('li.ix[data-ch]')) {
    const target = anchors[li.dataset.ch];
    if (target) link(li, target, li.querySelector('b')?.textContent ?? target);
  }
  // Page numbers count the pages a variant shows: B's closing page is not behind the price list.
  const numbered = pages.filter(p => !p.classList.contains('only-b'));
  for (const ref of doc.querySelectorAll('.pref')) {
    const target = numbered[Number(ref.textContent.replace(/\D/g, '')) - 1];
    if (!target) continue;
    const box = ref.closest('.pi, figure.qc, .ach, .lc-p, .modc, .it-via');
    if (box && !box.querySelector(':scope > a.go')) link(box, target.id, target.dataset.name);
    else if (!box) ref.innerHTML = `<a href="#${target.id}">${ref.textContent}</a>`;
  }

  for (const table of doc.querySelectorAll('table')) {
    const heads = [...table.querySelectorAll('thead th')].map(th => th.textContent.replace(/\s+/g, ' ').trim());
    table.classList.add('wx-stack');
    for (const tr of table.querySelectorAll('tbody tr')) {
      let col = 0;
      for (const cell of tr.children) {
        if (cell.tagName === 'TD') {
          if (heads[col] && !tr.classList.contains('fam')) cell.dataset.th = heads[col];
          if (!cell.textContent.trim() && !cell.querySelector('img, svg')) cell.classList.add('empty');
        }
        col += cell.colSpan || 1;
      }
    }
  }

  // Wide drawings keep their labels readable on a phone by scrolling sideways instead of shrinking.
  for (const svg of doc.querySelectorAll('svg.dg')) {
    if (svg.closest('.cring, .outs')) continue;
    const w = Number(svg.getAttribute('width') || svg.viewBox.baseVal.width);
    if (!(w > 340)) continue;
    const wrap = doc.createElement('div');
    wrap.className = 'wx-scroll';
    wrap.tabIndex = 0;
    wrap.setAttribute('role', 'group');
    wrap.setAttribute('aria-label', 'Drawing, scrolls sideways');
    wrap.style.setProperty('--w', `${Math.round(w)}px`);
    // A label drawn left of the drawing's own box would be cut off by the scroll box: make room for it.
    const spill = Math.ceil(-svg.getBBox().x);
    if (spill > 0) wrap.style.setProperty('--spill', `${spill}px`);
    svg.before(wrap);
    wrap.append(svg);
    if (w > 400) wrap.insertAdjacentHTML('afterend', '<p class="wx-swipe">Swipe sideways to see the whole drawing</p>');
  }
  const pct = (v, of) => `${Math.round((parseFloat(v) / of) * 10000) / 100}%`;
  for (const el of doc.querySelectorAll('.pp-half')) el.style.setProperty('--oy', pct(el.style.top || '0', 560));
  for (const el of doc.querySelectorAll('.lh-lead .lx')) {
    el.style.setProperty('--x', pct(el.style.left, 820));
    el.style.setProperty('--y', pct(el.style.top, 683));
  }

  for (const el of doc.querySelectorAll('[data-product], [data-diagram], [data-ch], [data-ref]')) {
    for (const name of ['data-product', 'data-diagram', 'data-ch', 'data-ref']) el.removeAttribute(name);
  }
  // The book's inline file paths and temp names must not survive: every image is replaced by `apply`.
  return [...doc.querySelectorAll('img, svg image')].map((el, i) => {
    el.dataset.wx = i;
    const svg = el.tagName.toLowerCase() === 'image';
    return {
      i,
      src: svg ? new URL(el.getAttribute('href'), doc.baseURI).href : el.src,
      width: svg ? Number(el.getAttribute('width')) : el.getBoundingClientRect().width,
      shot: !svg && !!el.closest('.shot'),
      bleed: !svg && el.matches('.bleed, .half, .strip, .do-photo, .dc-photo, .dsup-photo, .pp-photo, .pp-half, .lineup img'),
      section: el.closest('section.page')?.id ?? '',
    };
  });
}

/** Swap in the converted images. `list` is [{ i, attrs }]. */
export function apply(list) {
  for (const { i, attrs } of list) {
    const el = document.querySelector(`[data-wx="${i}"]`);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    el.removeAttribute('data-wx');
  }
}

/** The finished markup: the sections, and the contents rows for the menu. */
export function serialise() {
  const menu = document.querySelector('section.contents ol.ixl')?.cloneNode(true);
  menu?.querySelectorAll('.cref').forEach(x => x.remove());
  menu?.querySelectorAll('[id]').forEach(x => x.removeAttribute('id'));
  menu?.querySelectorAll('img').forEach(x => x.setAttribute('loading', 'lazy'));
  return { body: document.body.innerHTML, menu: menu ? menu.outerHTML : '' };
}
