"""Cleaned product renders, used everywhere the book shows these products (build-book.mjs prefers assets/renders/<sku>.png
over the inventory photo cache, and make-scene-plates.py uses them too). Product pixels are cut, never repainted.
  - Aware Motion (38687599521): the top face carries a faint embossed third-party mark, so the top face is cropped
    off, as the earlier sensor plates did. (The photo_cleared fact stays pending in facts.json.)
Only Aware Motion is changed, and only because of the third-party mark. Every other product is shown exactly as the
inventory render (owner, 2026-11-29: an edited Wave Pro with its clips removed no longer looked like the product).
Needs the inventory photo cache (`node catalogue/book/photos.mjs --fetch`). Run: python3 catalogue/book/make-renders.py"""
import os

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
PH = os.path.join(os.path.dirname(os.path.dirname(HERE)), 'catalogue', '.photos')
OUT = os.path.join(HERE, 'assets', 'renders')


def trim(im):
    return im.crop(im.split()[-1].getbbox())


def motion():
    im = Image.open(os.path.join(PH, '38687599521.png')).convert('RGBA')
    return trim(im.crop((0, 64, im.width, im.height)))


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for sku, fn in (('38687599521', motion),):
        im = fn()
        im.thumbnail((1200, 1200), Image.LANCZOS)
        im.save(os.path.join(OUT, f'{sku}.png'), optimize=True)
    print('ok')
