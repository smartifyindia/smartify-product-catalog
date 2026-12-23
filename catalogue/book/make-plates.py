"""Product renders come from images/ (TAC, TOQ). The inventory photo cache (`node catalogue/book/photos.mjs --fetch`,
catalogue/.photos) is used by the other plate scripts.
Room plates for the catalogue: crop generated rooms to 16:9, upscale, light sharpen, and place REAL product
renders at real scale (furniture as the scale reference), with a contact shadow and the wall's light carried
onto the product. Product pixels are never generated. Run: python3 catalogue/book/make-plates.py
Sources: assets/rooms/src/<id>.jpg (generated rooms/textures, 1024 px). Output: assets/rooms/<id>.jpg (1600x900)
and <id>-half.jpg (800x900 single-page crop) where listed in HALF. The Interface and Core openers (dining,
router-shelf) are generated with the product in them: make-scene-plates.py."""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance, ImageChops

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
RD = os.path.join(HERE, 'assets', 'rooms')
IMG = os.path.join(ROOT, 'images')
PH = os.path.join(ROOT, 'catalogue', '.photos')
S = 1600 / 1024


def load(n):
    return Image.open(os.path.join(RD, 'src', n + '.jpg')).convert('RGB')


def crop_up(im, y0, size=(1600, 900), h=576, sharpen=45):
    c = im.crop((0, y0, 1024, y0 + h)).resize(size, Image.LANCZOS)
    return c.filter(ImageFilter.UnsharpMask(radius=1.2, percent=sharpen, threshold=3))


def trim(im):
    im = im.convert('RGBA')
    return im.crop(im.split()[-1].getbbox())


def grade(im, sat=1.0, bright=1.0, tint=(1, 1, 1)):
    im = ImageEnhance.Color(im).enhance(sat)
    im = ImageEnhance.Brightness(im).enhance(bright)
    r, g, b = im.split()
    return Image.merge('RGB', (r.point(lambda v: min(255, v * tint[0])), g.point(lambda v: min(255, v * tint[1])),
                               b.point(lambda v: min(255, v * tint[2]))))


def place(room, product, cx, cy, side, tint=(1, 1, 1), bright=1.0, shadow=(2, 4, 4, 0.3), lightmap=True):
    p = trim(product)
    h = round(p.height * side / p.width)
    p = p.resize((side, h), Image.LANCZOS)
    rgb, a = grade(p.convert('RGB'), 1.0, bright, tint), p.split()[-1]
    x, y = round(cx - side / 2), round(cy - h / 2)
    if lightmap:
        L = room.convert('L').filter(ImageFilter.GaussianBlur(6))
        px = sorted(L.get_flattened_data())
        ref = px[int(len(px) * 0.97)]
        lm = L.crop((x, y, x + side, y + h)).point(lambda v: min(255, int(255 * (0.35 + 0.65 * v / ref))))
        rgb = ImageChops.multiply(rgb, Image.merge('RGB', (lm, lm, lm)))
        rgb = ImageEnhance.Brightness(rgb).enhance(1.12)
    dx, dy, blur, op = shadow
    pad = blur * 3 + 4
    sh = Image.new('L', (side + 2 * pad, h + 2 * pad), 0)
    sh.paste(a.point(lambda v: int(v * op)), (pad, pad))
    soft = sh.filter(ImageFilter.GaussianBlur(blur))
    contact = sh.filter(ImageFilter.GaussianBlur(max(1, blur / 5)))
    dark = Image.new('RGB', soft.size, (40, 34, 30))
    room = room.copy()
    room.paste(dark, (x - pad + dx, y - pad + dy), soft)
    room.paste(dark, (x - pad + dx // 4, y - pad + dy // 4), contact.point(lambda v: int(v * 0.6)))
    room.paste(rgb, (x, y), a)
    return room


def prod(path):
    return Image.open(path)


TAC = lambda n: prod(os.path.join(IMG, f'TAC 6 Scene Switch - {n}.png'))


# Corners of the glass (edges extended to a point: top left, top right, bottom right, bottom left) in the
# angled TOQ 4T photo, which is the only real one we have. The room walls face the camera, so the glass is
# straightened from it.
TOQ_PHOTO = os.path.join(IMG, 'TOQ 4T - Black Gold.png')
TOQ_GLASS = [(231.9, 329.9), (811.9, 55.3), (777.4, 638.5), (283.8, 963.0)]


def toq_front(side=900, rim=11, radius=34):
    """The real TOQ 4T glass seen from the front, on its slim gold frame. The glass and icons are the photo's own pixels."""
    inner = side - 2 * rim
    rows, rhs = [], []
    for (u, v), (x, y) in zip([(0, 0), (inner, 0), (inner, inner), (0, inner)], TOQ_GLASS):
        rows += [[u, v, 1, 0, 0, 0, -u * x, -v * x], [0, 0, 0, u, v, 1, -u * y, -v * y]]
        rhs += [x, y]
    glass = Image.open(TOQ_PHOTO).convert('RGBA').transform(
        (inner, inner), Image.PERSPECTIVE, tuple(np.linalg.solve(np.array(rows), np.array(rhs))), Image.BICUBIC)

    def rounded(size, r):
        m = Image.new('L', (size * 2, size * 2), 0)
        ImageDraw.Draw(m).rounded_rectangle((0, 0, size * 2 - 1, size * 2 - 1), r * 2, fill=255)
        return m.resize((size, size), Image.LANCZOS)

    out = Image.new('RGBA', (side, side), (201, 168, 98, 0))
    out.putalpha(rounded(side, radius + rim))
    out.paste(glass.convert('RGB'), (rim, rim), rounded(inner, radius))
    return out


TOQ = toq_front


def PHOTO(sku):
    f = os.path.join(PH, f'{sku}.png')
    if not os.path.exists(f):
        raise SystemExit(f'inventory photo cache missing ({f}). Run: node catalogue/book/photos.mjs --fetch')
    return prod(f)


# id: (source id, crop y0, grade kwargs, placements). A placement is
# (product, cx_src, floor_src, height_cm_of_centre, px_per_cm_src, width_cm, place kwargs); for shelf items
# height_cm is the height of the centre above the floor reference.
# px_per_cm_src is measured from furniture in the 1024 px source (door 205 cm, side table 50 cm, TV 122 cm ...).
PLATES = {
    'cover': ('cover', 300, {}, [(lambda: TAC('Grey'), 1180 / S, 930, 120, 3.28, 8.6, dict(tint=(0.99, 1.0, 1.01)))]),
    'living': ('living', 90, {}, []),
    'bedroom': ('bedroom', 330, {}, [(lambda: TAC('White'), 1030 / S, 920, 100, 3.36, 8.6, dict(tint=(0.97, 0.98, 1.0), bright=0.97))]),
    'oak': ('oak', 180, {}, [(lambda: TAC('Gold'), 560 / S, 756 - 0, None, 1.0, None, None)]),  # placed specially below
    'foyer': ('foyer', 250, {}, [(lambda: TAC('Grey'), 605, 896, 120, 3.45, 8.6, dict(tint=(0.99, 1.0, 1.01)))]),
    'living-evening': ('living-evening', 250, dict(sat=0.3, bright=1.0), [(TOQ, 512, 985, 120, 4.2, 8.6, dict(tint=(0.98, 0.99, 1.02)))]),
    'bedroom-night': ('bedroom-night', 330, dict(sat=0.55, bright=1.02), [(lambda: TAC('White'), 640, 1011, 96, 5.2, 8.6, dict(tint=(0.96, 0.98, 1.02), bright=0.95))]),
    'toq-wall': ('toq-wall', 250, {}, [(TOQ, 560, 885, 120, 4.2, 8.6, dict(tint=(1.0, 1.0, 1.0)))]),
    'switchboard': ('switchboard', 220, {}, []),
    'hallway': ('hallway', 220, dict(sat=0.55), []),
    'cove-light': ('cove-light', 80, dict(sat=0.7), []),
    # the front-on black TOQ at 105 cm beside the bed; bedside table 55 cm = 3.6 px/cm
    'bedroom-toq': ('toq-bed', 400, {}, [(TOQ, 712, 998, 105, 3.6, 8.6, dict(tint=(0.98, 0.98, 1.0)))]),
}
# 800x900 single-page variants: id -> x offset into the 1600x900 plate
HALF = {'foyer': 560, 'living-evening': 120, 'bedroom-night': 560, 'toq-wall': 400, 'bedroom-toq': 600}


def build(pid):
    src, y0, g, pls = PLATES[pid]
    im = load(src)
    if g:
        im = grade(im, **g)
    out = crop_up(im, y0)
    for pr, cx, floor, hc, pxcm, wcm, kw in pls:
        if pid == 'oak':
            out = place(out, pr(), 560, 450, 270, tint=(1.0, 0.98, 0.94), shadow=(18, 22, 14, 0.32))
            continue
        k = kw or {}
        side = round(wcm * pxcm * S)
        cy = (floor - y0 - (hc or 0) * pxcm) * S if hc is not None else None
        if hc == 0:  # stands on a shelf whose top is at y=floor
            p = trim(pr())
            cy = (floor - y0) * S - round(p.height * side / p.width) / 2
        out = place(out, pr(), cx * S, cy, side, **k)
    return out


# Finish tiles (each TAC finish on the material it pairs with) and the engraved-button close-up. 520 px squares.
TILE = 520
TILES = {
    'tile-white': ('stone', (200, 200, 712, 712), 'White'),
    'tile-grey': ('cover', (420, 40, 680, 300), 'Grey'),
    'tile-gold': ('oak', (80, 120, 560, 600), 'Gold'),
}


def tile(src, box, finish):
    bg = load(src).crop(box).resize((TILE, TILE), Image.LANCZOS)
    return place(bg, TAC(finish), TILE // 2, TILE // 2, 250, shadow=(3, 7, 9, 0.22), lightmap=False)


def detail():
    """Top row of the White scene switch: the engraved scene names, real render pixels on white."""
    d = TAC('White').convert('RGBA').crop((1200, 1050, 3160, 1745))
    bg = Image.new('RGBA', d.size, (255, 255, 255, 255))
    bg.alpha_composite(d)
    return bg.convert('RGB').resize((840, round(840 * d.height / d.width)), Image.LANCZOS)


def save(im, path, q=86):
    while True:
        im.save(path, quality=q, optimize=True, progressive=True)
        if os.path.getsize(path) < 450_000 or q < 60:
            return
        q -= 4


if __name__ == '__main__':
    import sys
    if sys.argv[1:] == ['tiles']:
        for tid, (src, box, finish) in TILES.items():
            save(tile(src, box, finish), os.path.join(RD, tid + '.jpg'), q=90)
        save(detail(), os.path.join(HERE, 'assets', 'details', 'tac-engraved.jpg'), q=92)  # a real render crop, not a generated plate
        print('ok')
        sys.exit(0)
    ids = sys.argv[1:] or list(PLATES)
    for pid in ids:
        im = build(pid)
        save(im, os.path.join(RD, pid + '.jpg'))
        if pid in HALF:
            x = HALF[pid]
            save(im.crop((x, 0, x + 800, 900)), os.path.join(RD, pid + '-half.jpg'))
    # kitchen strip 1600x360
    if not sys.argv[1:]:
        k = crop_up(load('kitchen'), 600, (1600, 360), h=230)
        save(k, os.path.join(RD, 'kitchen.jpg'))
    print('ok')
