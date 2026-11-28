"""Task 9a plates: sensor placement plates, Lume outcome plates and a warm stone texture.
Needs the inventory photo cache (`node catalogue/book/photos.mjs --fetch`) for the Aware renders.
Reuses place()/crop_up()/save() from make-plates.py. Sources: assets/rooms/src/<id>.jpg (generated rooms only).
Outputs per placement plate: <id>.jpg (1600x900), <id>-half.jpg (800x900) and <id>-detail.jpg (800x450: the same
wall, enlarged, with the real render placed at the same true scale, for a detail inset; the wall is soft by design).
Run: python3 catalogue/book/make-sensor-plates.py
Assumed physical sizes (not in products.json): Aware Wave Pro 80 mm, Aware Wave 70 mm, Aware Vibration 70 mm long."""
import importlib.util
import os
import sys

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('mp', os.path.join(HERE, 'make-plates.py'))
mp = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mp)
S, RD = mp.S, mp.RD


# ---- real renders, cut (never repainted) ----
def motion():
    """Aware Motion master has a faint third-party emboss on its top face: crop the top face away, as a wall unit
    seen from below shows no top face."""
    im = mp.PHOTO('38687599521').convert('RGBA')
    return im.crop((0, 64, im.width, im.height))


def wavepro():
    """Drop the orange spring clips and wires so it reads as a flush-mounted disc."""
    im = mp.PHOTO('38678738240').convert('RGBA')
    a = np.array(im)
    r, g, b, al = a[..., 0].astype(int), a[..., 1].astype(int), a[..., 2].astype(int), a[..., 3]
    orange = ndimage.binary_dilation((r > 190) & (g < 160) & (b < 130) & (al > 0), iterations=6)
    keep = (al > 128) & ~orange
    keep = ndimage.binary_opening(keep, structure=np.ones((31, 31)))
    lab, n = ndimage.label(keep)
    if n:
        big = np.argmax(ndimage.sum(keep, lab, range(1, n + 1))) + 1
        keep = lab == big
    a[..., 3] = np.where(keep, al, 0)
    im = Image.fromarray(a, 'RGBA')
    # flush mount: the dome's rim sits in the ceiling, so the clip/back end is cropped off (top 30%)
    bb = im.split()[-1].getbbox()
    return im.crop((bb[0], bb[1] + round((bb[3] - bb[1]) * 0.30), bb[2], bb[3]))


def contact(which):
    im = mp.PHOTO('38640080710').convert('RGBA')
    return im.crop((0, 0, 1600, im.height)) if which == 'host' else im.crop((1600, 0, im.width, im.height))


def plain(sku):
    return lambda: mp.PHOTO(sku)


# id: (src, y0, grade kwargs, items, detail_cm or None, half_x)
# item: (loader, cx_src, cy_src or ('top', y), width_cm, px_per_cm_src, place kwargs)
SENS = {
    'aware-motion': ('aware-motion', 130, {}, [(motion, 800, 250, 5.2, 2.9, {})], 20, 800),
    'aware-wave-pro': ('aware-wave-pro', 60, {}, [(wavepro, 512, 190, 8.0, 3.0, {})], 24, 400),
    'aware-wave': ('aware-wave', 300, {}, [(plain('38626055855'), 502, ('top', 612), 7.0, 9.2, {})], 24, 200),
    'aware-contact': ('aware-contact', 0, {}, [(lambda: contact('host'), 744, 150, 2.6, 3.75, dict(lightmap=False, bright=0.98)),
                                               (lambda: contact('magnet'), 728, 150, 0.95, 3.75, dict(lightmap=False, bright=0.98))], 14, 800),
    'aware-vibration': ('aware-vibration', 250, {}, [(plain('3864587193'), 760, 507, 4.75, 3.3, dict(lightmap=False, bright=0.98))], 18, 500),
}
OUTCOME = {  # id: (src, y0, grade, half_x)
    'lume-cv-dim': ('lume-cv-dim', 250, {}, 300),
    'lume-rgb': ('lume-rgb', 260, dict(sat=0.85, tint=(0.95, 0.98, 1.03)), 300),
    'lume-cct': ('lume-cct', 60, {}, 500),
}


def put(out, items, k, y0, ox=0, oy=0):
    """Place items onto `out`. k = output px per source px; (ox, oy) = source origin of the visible region."""
    for loader, cx, cy, wcm, pxcm, kw in items:
        side = max(4, round(wcm * pxcm * k))
        p = mp.trim(loader())
        h = round(p.height * side / p.width)
        if isinstance(cy, tuple):
            cy = cy[1] + (h / k) / 2
        out = mp.place(out, loader(), (cx - ox) * k, (cy - oy) * k, side, shadow=(1, 2, 2, 0.35), **kw)
    return out


def build_sens(pid):
    src, y0, g, items, dcm, hx = SENS[pid]
    im = mp.load(src)
    if g:
        im = mp.grade(im, **g)
    out = put(mp.crop_up(im, y0), items, S, y0, 0, y0)
    # detail inset: a window of dcm cm around the first item, upscaled to 800x450
    loader, cx, cy, wcm, pxcm, kw = items[0]
    if isinstance(cy, tuple):
        p = mp.trim(loader())
        cy = cy[1] + (p.height / p.width * wcm * pxcm) / 2
    ww = dcm * pxcm
    x0, y0d = max(0, min(1024 - ww, cx - ww / 2)), max(0, min(1024 - ww * 9 / 16, cy - ww * 9 / 16 / 2))
    k = 800 / ww
    bg = im.crop((round(x0), round(y0d), round(x0 + ww), round(y0d + ww * 9 / 16))).resize((800, 450), Image.LANCZOS)
    bg = bg.filter(ImageFilter.GaussianBlur(1.2))
    noise = np.random.default_rng(7).normal(0, 2.2, (450, 800, 1)).repeat(3, axis=2)  # fine grain so the enlarged wall is not plastic
    bg = Image.fromarray(np.clip(np.array(bg).astype(float) + noise, 0, 255).astype('uint8'))
    det = put(bg, items, k, 0, x0, y0d)
    cb = [round((x0 - 0) * S), round(y0d * S - y0 * S), round(ww * S), round(ww * 9 / 16 * S)]
    return out, det, {'detail_crop': {'x': cb[0], 'y': cb[1], 'w': cb[2], 'h': cb[3]}}


if __name__ == '__main__':
    meta = {}
    for pid in SENS:
        out, det, m = build_sens(pid)
        mp.save(out, os.path.join(RD, pid + '.jpg'))
        hx = SENS[pid][5]
        mp.save(out.crop((hx, 0, hx + 800, 900)), os.path.join(RD, pid + '-half.jpg'))
        mp.save(det, os.path.join(RD, pid + '-detail.jpg'), q=90)
        meta[pid] = m
    for pid, (src, y0, g, hx) in OUTCOME.items():
        im = mp.load(src)
        if g:
            im = mp.grade(im, **g)
        out = mp.crop_up(im, y0)
        mp.save(out, os.path.join(RD, pid + '.jpg'))
        mp.save(out.crop((hx, 0, hx + 800, 900)), os.path.join(RD, pid + '-half.jpg'))
    st = mp.grade(mp.load('stone-warm'), bright=0.94, tint=(0.99, 1.0, 0.98))
    mp.save(mp.crop_up(st, 0), os.path.join(RD, 'stone-warm.jpg'))
    import json
    json.dump(meta, open(os.path.join(HERE, 'assets', 'rooms', '.sensor-meta.json'), 'w'), indent=1)
    print('ok', file=sys.stderr)
