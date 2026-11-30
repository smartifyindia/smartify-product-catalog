// Smartify web editions. Loaded in <head> without defer so the brochure's variant is set before the first paint.
(() => {
  const root = document.documentElement;
  root.classList.add('js');

  // Brochure only: A (with the price list) or B, chosen 50/50 once and remembered; ?v=a|b overrides.
  if (root.dataset.edition === 'brochure') {
    const KEY = 'smartify-brochure-variant';
    const asked = new URLSearchParams(location.search).get('v')?.toLowerCase();
    let v = asked === 'a' || asked === 'b' ? asked : null;
    if (!v) {
      try { const kept = localStorage.getItem(KEY); if (kept === 'a' || kept === 'b') v = kept; } catch { /* storage blocked */ }
    }
    v ??= Math.random() < 0.5 ? 'a' : 'b';
    try { localStorage.setItem(KEY, v); } catch { /* storage blocked: chosen again next visit */ }
    root.dataset.v = v;
  }

  document.addEventListener('DOMContentLoaded', () => {
    const main = document.querySelector('main');
    const bar = document.querySelector('.wx-progress i');
    const where = document.querySelector('.wx-where');
    const menu = document.getElementById('wx-menu');
    const open = document.querySelector('.wx-open');
    const sections = [...main.querySelectorAll('section.page')];

    // Desktop shows the pages as designed, scaled to the column (CSS does it too; this covers older browsers).
    const wide = matchMedia('(min-width: 900px)');
    const scale = () => {
      if (wide.matches) root.style.setProperty('--k', Math.min(main.clientWidth - 48, 1200) / 1600);
      else root.style.removeProperty('--k');
    };
    scale();
    // A link to a section was positioned before the scale was known.
    if (location.hash) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();

    let queued = false;
    const update = () => {
      queued = false;
      const max = root.scrollHeight - innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
      const line = 120;
      let name = '';
      for (const s of sections) {
        if (!s.getClientRects().length) continue;
        if (s.getBoundingClientRect().top > line) break;
        name = s.dataset.name;
      }
      where.textContent = name && name !== 'Smartify' ? name : where.dataset.home;
    };
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', () => { scale(); queue(); });
    update();

    // Drawings wider than the screen fade at the right edge while there is more to see.
    const drawings = [...main.querySelectorAll('.wx-scroll')];
    const edge = el => el.classList.toggle('more', el.scrollWidth - el.clientWidth - el.scrollLeft > 8);
    for (const el of drawings) el.addEventListener('scroll', () => edge(el), { passive: true });
    const edges = () => drawings.forEach(edge);
    edges();
    addEventListener('load', edges);
    addEventListener('resize', edges);

    // The Contents button: a plain link to the contents page without JavaScript, a full-screen list with it.
    if (!menu || typeof menu.showModal !== 'function') return;
    open.setAttribute('aria-haspopup', 'dialog');
    open.addEventListener('click', e => { e.preventDefault(); menu.showModal(); root.classList.add('wx-locked'); });
    menu.addEventListener('close', () => root.classList.remove('wx-locked'));
    menu.addEventListener('click', e => {
      const link = e.target.closest('a.go');
      if (e.target.closest('.wx-close')) menu.close();
      if (!link) return;
      e.preventDefault();
      const target = document.getElementById(link.hash.slice(1));
      menu.close();
      root.classList.remove('wx-locked');
      history.pushState(null, '', link.hash);
      target?.scrollIntoView();
    });
  });
})();
