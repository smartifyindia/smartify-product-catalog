"""Cleaned product renders, used everywhere the book shows these products (build-book.mjs prefers assets/renders/<sku>.png
over the inventory photo cache, and make-scene-plates.py uses them too). Product pixels are cut, never repainted.
  - Aware Motion (38687599521): the top face carries a faint embossed third-party mark, so the top face is cropped
    off, as the earlier sensor plates did. (The photo_cleared fact stays pending in facts.json.)
  - Aware Wave Pro (38678738240): the orange spring clips and their wires are keyed out, so it reads as the disc you see
    in the ceiling (the grey spring wires go too, and the housing above the dome's rim is cropped off, as the
    earlier sensor plates did).
Needs the inventory photo cache (`node catalogue/book/photos.mjs --fetch`). Run: python3 catalogue/book/make-renders.py"""
import os

import numpy as np
from PIL import Image
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__))
PH = os.path.join(os.path.dirname(os.path.dirname(HERE)), 'catalogue', '.photos')
OUT = os.path.join(HERE, 'assets', 'renders')


def trim(im):
    return im.crop(im.split()[-1].getbbox())


def motion():
    im = Image.open(os.path.join(PH, '38687599521.png')).convert('RGBA')
    return trim(im.crop((0, 64, im.width, im.height)))


def wavepro():
    im = Image.open(os.path.join(PH, '38678738240.png')).convert('RGBA')
    a = np.array(im)
    r, g, b, al = (a[..., i].astype(int) for i in range(4))
    orange = ndimage.binary_dilation((r > 190) & (g < 160) & (b < 130) & (al > 0), iterations=6)
    lum = 0.299 * r + 0.587 * g + 0.114 * b
    keep = (al > 128) & ~orange & (lum > 175)  # the white casing; the grey spring wires go
    keep = ndimage.binary_opening(keep, structure=np.ones((31, 31)))
    lab, n = ndimage.label(keep)
    if n:
        keep = lab == (np.argmax(ndimage.sum(keep, lab, range(1, n + 1))) + 1)
    keep = ndimage.binary_fill_holes(keep)
    soft = ndimage.gaussian_filter(keep.astype(float), 1.0)
    a[..., 3] = (np.minimum(al / 255, soft) * 255).astype('uint8')
    im = trim(Image.fromarray(a, 'RGBA'))
    # flush in the ceiling you see the dome, not the housing behind it: the top 36% is cropped off
    return trim(im.crop((0, round(im.height * 0.36), im.width, im.height)))


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for sku, fn in (('38687599521', motion), ('38678738240', wavepro)):
        im = fn()
        im.thumbnail((1200, 1200), Image.LANCZOS)
        im.save(os.path.join(OUT, f'{sku}.png'), optimize=True)
    print('ok')
