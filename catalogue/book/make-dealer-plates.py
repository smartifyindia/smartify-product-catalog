"""Dealer-book plates (tasks 10b and 10c): generated rooms with our real renders in them.

- experience-centre.jpg: a generated showroom wall; the drawn TAC, TOQ and tablet are replaced by our real TAC 6,
  TOQ 4T (front) and Interface 10 renders with swap() from make-scene-plates.py. The drawn TOQ was wider than ours,
  so its whole area (and shadow) is refilled from the wall first and the TOQ is placed by height.
- dealer-cover.jpg: a generated wall vignette; the drawn switch plate and tablet are replaced by our TAC 6 and
  Interface 10, and our Core LAN and Reach IR renders are set on the empty shelf with a contact shadow. The ceiling
  sensor stays the generated look-alike: the original Wave Pro render, with its clips, cannot sit flush in a ceiling.

Sources are in assets/rooms/src; product renders come from images/ and the inventory photo cache (catalogue/.photos).
Run from a directory with no .py files:  python3 <path>/make-dealer-plates.py
"""
import os, importlib.util
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
WT = os.path.join(HERE, '..', '..')
spec = importlib.util.spec_from_file_location('msp', os.path.join(HERE, 'make-scene-plates.py'))
msp = importlib.util.module_from_spec(spec); spec.loader.exec_module(msp)
ROOMS = os.path.join(HERE, 'assets', 'rooms')
P = os.path.join(WT, 'catalogue', '.photos')
FILES = {
  'tac': os.path.join(WT, 'images', 'TAC 6 Scene Switch - Grey.png'),
  'toq': os.path.join(WT, 'images', 'TOQ - Black.png'),
  'if10': os.path.join(P, '38694583069.png'),
  'core': os.path.join(P, '38678840105.png'),
  'reach': os.path.join(P, '38668925286.png'),
}
msp.render = lambda key: msp.mp.trim(Image.open(FILES[key]))


def refill(im, box, grow=(7, 7, 10, 12)):
    """Refill a drawn device and its edge shadow from the surrounding surface."""
    x0, y0, x1, y1 = box
    m = msp.rrect(im.size, (x0 - grow[0], y0 - grow[1], x1 + grow[2], y1 + grow[3]), 6)
    return Image.fromarray(np.clip(msp.inpaint(np.asarray(im).astype(float), m), 0, 255).astype('uint8'))


def on_shelf(im, key, x, width, base, gain=0.97):
    """A render standing on a shelf: bottom at `base`, a soft contact shadow under it and a faint one on the wall."""
    src = Image.open(FILES[key]).convert('RGBA')
    r = src.crop(src.getbbox())
    h = round(width * r.size[1] / r.size[0])
    r = r.resize((width * 3, h * 3), Image.LANCZOS).resize((width, h), Image.LANCZOS)
    rgb = Image.fromarray(np.clip(np.asarray(r.convert('RGB')).astype(float) * gain, 0, 255).astype('uint8')).convert('RGBA')
    rgb.putalpha(r.split()[-1])
    y = base - h
    sh = Image.new('L', im.size, 0)
    ImageDraw.Draw(sh).ellipse((x - 4, base - 7, x + width + 4, base + 5), fill=150)
    sh = sh.filter(ImageFilter.GaussianBlur(5))
    wall = Image.new('L', im.size, 0)
    wall.paste(r.split()[-1].point(lambda a: 60 if a > 128 else 0), (x + 5, y - 4))
    wall = wall.filter(ImageFilter.GaussianBlur(8))
    mask = Image.fromarray(np.maximum(np.asarray(sh), np.asarray(wall)).astype('uint8'))
    im = Image.composite(Image.new('RGB', im.size, (40, 30, 22)), im, mask)
    im.paste(rgb, (x, y), rgb)
    return im


def experience_centre():
    im = Image.open(os.path.join(ROOMS, 'src', 'experience-centre.jpg')).convert('RGB')
    im = msp.swap(im, {'sku': 'tac', 'box': (206, 432, 307, 518), 'fit': 'height', 'radius': 4})
    toq = (391, 432, 642, 517)
    im = refill(im, toq, (10, 10, 16, 18))
    cx, h = (toq[0] + toq[2]) // 2, toq[3] - toq[1]
    im = msp.swap(im, {'sku': 'toq', 'box': (cx - h // 2, toq[1], cx + h // 2, toq[3]), 'fit': 'height', 'radius': 3})
    im = msp.swap(im, {'sku': 'if10', 'box': (728, 424, 893, 530), 'fit': 'width', 'radius': 4})
    im.crop((0, 180, 1024, 820)).save(os.path.join(ROOMS, 'experience-centre.jpg'), quality=86)


def cover():
    im = Image.open(os.path.join(ROOMS, 'src', 'dealer-cover.jpg')).convert('RGB')
    for s in [{'sku': 'tac', 'box': (325, 508, 434, 607), 'fit': 'height', 'radius': 3},
              {'sku': 'if10', 'box': (474, 505, 671, 616), 'fit': 'width', 'radius': 4}]:
        im = msp.swap(refill(im, s['box']), {**s, 'gain': 1.0})
    im = on_shelf(im, 'core', 360, 96, 760)
    im = on_shelf(im, 'reach', 500, 78, 761)
    im.crop((114, 0, 1024, 1024)).resize((800, 900), Image.LANCZOS).save(os.path.join(ROOMS, 'dealer-cover.jpg'), quality=86)


if __name__ == '__main__':
    experience_centre()
    cover()
