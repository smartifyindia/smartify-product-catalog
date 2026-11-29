"""Task 9c plates: Layer modules in an exploded view of the switch, Layer outcome rooms, and Dimmer Analog on stone.
Needs the inventory photo cache (`node catalogue/book/photos.mjs --fetch`) for the Layer renders.
Reuses trim()/grade()/save()/PHOTO() from make-plates.py. Sources: assets/rooms/src/<id>.jpg (generated, no products).

The exploded view: `layer-exploded` is a generated render of a wall box at the back, a blank placeholder card in the
middle and a plain white modular plate in front, with dashed guide lines. The card is erased (wall filled in from just
beside it, the guide line through it redrawn) and the product's real render (the image the book already uses; never
repainted) is warped into the card's plane with the same perspective, with an 18 mm side edge, a soft shadow and a
light warm grade. Assumptions:
  - the card's face stands for 52 mm across, so a 52 mm module fills its width and a 40 mm one is narrower (kept at
    the card's top-left corner, which hid the box's edge);
  - module W x H from products.json (Dimensions): Relay 1 and Shutter 52 x 47 mm, Relay 2, Dimmer 1 and Dimmer 2
    40 x 40 mm. Layer Relay 1 HL has no size in the data (its size fact is pending): assumed 52 mm wide, with the
    render's own aspect;
  - Layer Dimmer Analog sits on a DIN rail in the panel, so it gets no exploded view: it is shown small on warm stone.
Outputs (assets/rooms/):
  layer-exploded-<slug>.jpg       800x640 inset crop (box, module and plate) for each wall-box product
  layer-exploded-relay-1-lead.jpg 1200x1000 the large view for the "Keep your switches" explainer
  layer-box-dimmer-analog.jpg     800x450 Dimmer Analog on stone
  layer-<room>-half.jpg           800x900 outcome rooms: relay2, hl, dimmer, dimmer-2 (a second crop), analog, shutter,
                                  and switch-on (the switchboard plate's wall, closer in, for Relay 1)
and `marks` in rooms/manifest.json: where the box, module, plate, fan, geyser and so on sit in each image (in that
image's px), for the HTML overlays.
Run: python3 catalogue/book/make-layer-plates.py"""
import importlib.util
import json
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('mp', os.path.join(HERE, 'make-plates.py'))
mp = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mp)
RD = mp.RD

# slug: (sku, width mm, height mm or None for the render's own aspect)
MODULES = {
    'relay-1': ('38632117962', 52, 47),
    'relay-2': ('38659529195', 40, 40),
    'relay-1-hl': ('38632117965', 52, None),
    'dimmer-1': ('38632957173', 40, 40),
    'dimmer-2': ('38625458903', 40, 40),
    'shutter': ('38684154573', 52, 47),
}
ON_STONE = {'dimmer-analog': ('38637323117', 39)}

# The placeholder card in layer-exploded (1024 px): corners TL, TR, BR, BL; its face stands for 52 mm across.
CARD = [(387, 462), (558, 426), (558, 568), (388, 612)]
CARD_MM = (52, 52 * 146 / 171)
GUIDE = ((332, 458), (578, 559))  # the dashed guide line that ran behind the card
INSET = (190, 236, 930, 828)  # part of the box, the module and the plate, 5:4
LEAD = (60, 110, 960, 860)  # the explainer's view, 6:5
# Points the explainer's labels point at, in source px.
LEAD_MARKS = {'box': (250, 196), 'plate': (760, 414)}


def homography(src, dst):
    """Coefficients mapping dst points to src points (PIL's PERSPECTIVE convention when src = image px)."""
    A, b = [], []
    for (x, y), (u, v) in zip(dst, src):
        A += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]
        b += [u, v]
    return np.linalg.solve(np.array(A, float), np.array(b, float))


def apply(h, x, y):
    d = h[6] * x + h[7] * y + 1
    return ((h[0] * x + h[1] * y + h[2]) / d, (h[3] * x + h[4] * y + h[5]) / d)


PLANE = homography(CARD, [(0, 0), (CARD_MM[0], 0), CARD_MM, (0, CARD_MM[1])])  # card mm -> image px


def dashes(draw, a, b, dash, gap, fill, width):
    (x0, y0), (x1, y1) = a, b
    n = np.hypot(x1 - x0, y1 - y0)
    t = 0.0
    while t < n:
        e = min(n, t + dash)
        draw.line([(x0 + (x1 - x0) * t / n, y0 + (y1 - y0) * t / n), (x0 + (x1 - x0) * e / n, y0 + (y1 - y0) * e / n)], fill=fill, width=width)
        t = e + gap


def empty_exploded():
    """The generated scene with the placeholder card erased and the guide line through it redrawn."""
    bg = mp.load('layer-exploded')
    W, H = bg.size
    mask = Image.new('L', (W, H), 0)
    grown = [(x - 6 if i in (0, 3) else x + 5, y - 5 if i < 2 else y + 5) for i, (x, y) in enumerate(CARD)]
    d = ImageDraw.Draw(mask)
    d.polygon(grown, fill=255)
    d.rectangle((0, 0, CARD[0][0] + 4, 526), fill=0)  # where the card met the box: left as is, the module covers it
    wall = bg.crop((600, 380, 760, 660)).resize((200, 300)).filter(ImageFilter.GaussianBlur(6))
    fill = Image.new('RGB', (W, H))
    fill.paste(wall, (372, 380))
    bg = Image.composite(fill, bg, mask.filter(ImageFilter.GaussianBlur(3)))
    # the guide line ran behind the card: redraw it across the erased area, supersampled
    ss = 3
    lay = Image.new('RGBA', (W * ss, H * ss), (0, 0, 0, 0))
    (x0, y0), (x1, y1) = GUIDE
    k = (y1 - y0) / (x1 - x0)
    a = (CARD[0][0] - 6, y0 + k * (CARD[0][0] - 6 - x0))
    b = (CARD[1][0] + 4, y0 + k * (CARD[1][0] + 4 - x0))
    dashes(ImageDraw.Draw(lay), (a[0] * ss, a[1] * ss), (b[0] * ss, b[1] * ss), 8 * ss, 7 * ss, (150, 146, 142, 255), 2 * ss)
    out = bg.convert('RGBA')
    out.alpha_composite(lay.resize((W, H), Image.LANCZOS))
    return out.convert('RGB')


def exploded(sku, wmm, hmm):
    """The real render warped into the card's plane at its size, with a side edge, a soft shadow and a warm grade.
    Returns the image and the module's quad (image px)."""
    mod = mp.trim(mp.PHOTO(sku))
    mw, mh = mod.size
    hmm = hmm or wmm * mh / mw
    # The card stood in front of the box's lower-right corner, so what it hid there is unknown: a smaller module keeps
    # the card's top-left corner and covers it; a larger one is centred on the card.
    u0, v0 = 0.0, min(0.0, (CARD_MM[1] - hmm) / 2)
    quad = [apply(PLANE, u, v) for u, v in ((u0, v0), (u0 + wmm, v0), (u0 + wmm, v0 + hmm), (u0, v0 + hmm))]
    bg = empty_exploded()
    W, H = bg.size
    warped = mod.transform((W, H), Image.PERSPECTIVE, homography([(0, 0), (mw, 0), (mw, mh), (0, mh)], quad).tolist(), Image.BICUBIC)
    a = warped.split()[-1]
    # the module's 18 mm depth shows as a left side edge, in a darker shade of its own casing
    strip = max(2, mw // 30)
    edge_rgb = np.asarray(mod.convert('RGB'))[:, :strip].reshape(-1, 3)
    edge_a = np.asarray(mod.split()[-1])[:, :strip].reshape(-1)
    base = edge_rgb[edge_a > 200].mean(0) if (edge_a > 200).any() else np.array([160, 160, 160])
    depth = 14 * wmm / 52
    side = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    (tlx, tly), (blx, bly) = quad[0], quad[3]
    ImageDraw.Draw(side).polygon([(tlx - depth, tly + 6), (tlx, tly), (blx, bly), (blx - depth, bly - 4)], fill=tuple(int(c * 0.66) for c in base) + (255,))
    sh = Image.new('RGBA', (W, H), (60, 55, 50, 0))
    sh.putalpha(a.filter(ImageFilter.GaussianBlur(14)).point(lambda v: int(v * 0.28)))
    canvas = bg.convert('RGBA')
    canvas.alpha_composite(sh, (26, 34))
    canvas.alpha_composite(side.filter(ImageFilter.GaussianBlur(0.6)))
    arr = np.array(warped).astype(float)
    yy, xx = np.mgrid[0:H, 0:W]
    g = 1.04 - 0.08 * ((xx - CARD[0][0]) / 176 + (yy - 430) / 190) / 2  # light from the upper left, as on the plate
    arr[..., :3] = np.clip(arr[..., :3] * g[..., None] * np.array([1.02, 1.0, 0.97]), 0, 255)
    canvas.alpha_composite(Image.fromarray(arr.astype('uint8'), 'RGBA'))
    return canvas.convert('RGB'), quad


def crop(im, box, size, sharpen=35):
    c = im.crop(tuple(round(v) for v in box)).resize(size, Image.LANCZOS)
    return c.filter(ImageFilter.UnsharpMask(radius=1.0, percent=sharpen, threshold=3))


def to(box, size, pt):
    k = size[0] / (box[2] - box[0])
    return {'x': round((pt[0] - box[0]) * k), 'y': round((pt[1] - box[1]) * k)}


def shade(rgb, warm=(1.0, 0.99, 0.96)):
    a = np.asarray(rgb).astype(float)
    h, w = a.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    g = 1.0 - 0.12 * (xx / max(1, w - 1) * 0.45 + yy / max(1, h - 1) * 0.55)
    return Image.fromarray(np.clip(a * g[..., None] * np.array(warm)[None, None, :], 0, 255).astype('uint8'))


def build_stone(sku, wmm):
    """Dimmer Analog lives on a DIN rail in the panel: shown on warm stone, with a soft shadow, light from the upper left."""
    st = mp.grade(mp.load('stone-warm'), bright=0.94, tint=(0.99, 1.0, 0.98))
    bg = st.crop((112, 224, 912, 674)).resize((800, 450), Image.LANCZOS)
    p = mp.trim(mp.PHOTO(sku))
    side = round(wmm * 6.4)
    h = round(p.height * side / p.width)
    p = p.resize((side, h), Image.LANCZOS)
    x, y = 400 - side // 2, 222 - h // 2
    a = p.split()[-1]
    for dx, dy, blur, op in ((0, 0, 20, 0.18), (12, 18, 12, 0.36), (3, 4, 3, 0.4)):
        pad = blur * 3 + 4
        s = Image.new('L', (side + 2 * pad, h + 2 * pad), 0)
        s.paste(a.point(lambda v, op=op: int(v * op)), (pad, pad))
        bg.paste(Image.new('RGB', s.size, (42, 34, 28)), (x - pad + dx, y - pad + dy), s.filter(ImageFilter.GaussianBlur(blur)))
    bg.paste(shade(mp.grade(p.convert('RGB'), 0.96, 0.97)), (x, y), a)
    return bg


# Outcome rooms. id: (source, x0, y0, crop width); the crop is 8:9, resized to 800x900.
ROOMS = {
    'layer-relay2': ('layer-relay2', 40, 0, 910),
    'layer-hl': ('layer-hl', 60, 0, 910),
    'layer-dimmer': ('layer-dimmer', 114, 0, 910),
    'layer-dimmer-2': ('layer-dimmer', 0, 60, 780),
    'layer-analog': ('layer-analog', 40, 0, 910),
    'layer-shutter': ('layer-shutter', 114, 0, 910),
    'layer-switch-on': ('switchboard', 464, 245, 560),  # the switch back on the wall, closer in (for Layer Relay 1)
}
GRADE = {
    'layer-relay2': dict(sat=0.9),
    'layer-hl': dict(sat=0.9),
    'layer-dimmer': dict(sat=0.88),
    'layer-dimmer-2': dict(sat=0.88),
    'layer-analog': dict(sat=0.88),
    'layer-shutter': dict(sat=0.92),
    'layer-switch-on': dict(sat=0.95),
}
# Things the HTML overlays point at, in source px: (x, y) points or (x0, y0, x1, y1) boxes.
ROOM_MARKS = {
    'layer-relay2': {'light': (726, 166), 'fan': (302, 212)},
    'layer-hl': {'geyser': (337, 108, 506, 392)},
    'layer-dimmer-2': {'pendant': (467, 430)},
    'layer-analog': {'lines': (700, 150)},
    'layer-shutter': {'curtain': (640, 520)},
    'layer-switch-on': {'switch': (818, 582)},
}


def room_marks(rid):
    src, x0, y0, w = ROOMS[rid]
    k = 800 / w
    out = {}
    for name, v in ROOM_MARKS.get(rid, {}).items():
        if len(v) == 2:
            out[name] = {'x': round((v[0] - x0) * k), 'y': round((v[1] - y0) * k)}
        else:
            out[name] = {'x': round((v[0] - x0) * k), 'y': round((v[1] - y0) * k), 'w': round((v[2] - v[0]) * k), 'h': round((v[3] - v[1]) * k)}
    return out


def room_half(rid):
    src, x0, y0, w = ROOMS[rid]
    im = mp.grade(mp.load(src), **GRADE.get(rid, {}))
    return crop(im, (x0, y0, x0 + w, y0 + w * 9 / 8), (800, 900))


def write_marks(meta):
    """Copy the overlay positions into the rooms manifest (entries keep everything else)."""
    p = os.path.join(RD, 'manifest.json')
    man = json.load(open(p))
    for e in man:
        if e['id'] in meta:
            e['marks'] = meta[e['id']]
    open(p, 'w').write(json.dumps(man, indent=2, ensure_ascii=False) + '\n')


if __name__ == '__main__':
    marks = {}
    for slug, (sku, wmm, hmm) in MODULES.items():
        im, quad = exploded(sku, wmm, hmm)
        mp.save(crop(im, INSET, (800, 640)), os.path.join(RD, f'layer-exploded-{slug}.jpg'), q=90)
        if slug == 'relay-1':
            size = (1200, 1000)
            mp.save(crop(im, LEAD, size, sharpen=25), os.path.join(RD, 'layer-exploded-relay-1-lead.jpg'), q=90)
            top = ((quad[0][0] + quad[1][0]) / 2, (quad[0][1] + quad[1][1]) / 2)
            marks['layer-exploded-relay-1'] = {'lead': {'box': to(LEAD, size, LEAD_MARKS['box']), 'module': to(LEAD, size, top), 'plate': to(LEAD, size, LEAD_MARKS['plate'])}}
    for slug, (sku, wmm) in ON_STONE.items():
        mp.save(build_stone(sku, wmm), os.path.join(RD, f'layer-box-{slug}.jpg'), q=90)
    for rid in ROOMS:
        mp.save(room_half(rid), os.path.join(RD, f'{rid}-half.jpg'))
    marks.update({rid: {'half': room_marks(rid)} for rid in ROOM_MARKS})
    write_marks(marks)
    print('ok', file=sys.stderr)
