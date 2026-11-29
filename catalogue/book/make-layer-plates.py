"""Task 9c/9d plates: Layer modules in an exploded view of the switch, and Layer outcome rooms.
Needs the inventory photo cache (`node catalogue/book/photos.mjs --fetch`) for the Layer renders.
Reuses trim()/grade()/save()/PHOTO() from make-plates.py. Sources: assets/rooms/src/<id>.jpg (generated, no products).

The exploded view: `layer-exploded` is a generated render of a wall box at the back, a blank placeholder card in the
middle and a plain white modular plate in front, with dashed guide lines. The card is erased (wall filled in from just
beside it, the guide line through it redrawn) and the product's real render (the image the book already uses; never
repainted) is warped into the plate's plane in its TRUE proportions: only the tilt follows the plane. The plane's
foreshortening is measured on the plate's own parts (the square wall-box frame), not taken from the card's pixel aspect
(Task 9d fix: the module had been squashed about 1.35:1). The module's 18 mm depth is its own outline extruded back
along the guide lines, so the side is one solid with the face. Made at 2x and cropped down, so it stays sharp.
Assumptions:
  - module W x H from products.json (Dimensions): Relay 1 and Shutter 52 x 47 mm, Relay 2, Dimmer 1 and Dimmer 2
    40 x 40 mm. Layer Relay 1 HL has no size in the data (its size fact is pending): assumed 52 mm wide, with the
    render's own aspect. Smaller modules keep the card's top-left corner (the card hid the box's lower-right edge);
  - Layer Dimmer Analog sits on a DIN rail in the panel, so it gets no exploded view (its page shows the render itself).
Outputs (assets/rooms/):
  layer-exploded-<slug>.jpg       800x640 inset crop (box, module and plate) for each wall-box product
  layer-exploded-relay-1-lead.jpg 1200x1000 the large view for the "Keep your switches" explainer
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
from scipy import ndimage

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

# The placeholder card in layer-exploded (1024 px): corners TL, TR, BR, BL. Only its position and the tilt of its edges
# are used; its pixel aspect is not the module's (an earlier version took it as true and squashed the module ~1.35:1).
CARD = [(387, 462), (558, 426), (558, 568), (388, 612)]
# The plane's perspective, measured on the plate's own parts: the wall box's square frame shows 302 px across for
# 327 px down, so a millimetre across reads 0.92 of a millimetre down (FORE). The card's top edge falls 0.21 px per px
# across (SLOPE) and its right edge is 0.95 of its left (CONVERGE). PX_MM: px per mm down at the card's left edge: the box
# frame (about 86 mm) is 327 px down at the back, and the module sits in front of it, so 3.6 px/mm (52 mm fills the card).
FORE, SLOPE, CONVERGE, PX_MM = 0.92, -0.21, 0.95, 3.6
CARD_W_MM = (CARD[1][0] - CARD[0][0]) / (PX_MM * FORE)  # the card's width in mm in this plane (about 52)
GUIDE = ((332, 458), (578, 559))  # the dashed guide line that ran behind the card; also the plane's depth direction
DEPTH_PX_MM = 0.72  # the switch plate's ~10 mm edge shows about 7 px along the guide lines
SS = 2  # the composite is made at 2x (the render is 1538 px) and then cropped, so the module stays sharp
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


def plane_pt(u, v):
    """A point u mm across and v mm down from the card's top-left corner, in source px."""
    x0, y0 = CARD[0]
    k = 1 + (CONVERGE - 1) * u / CARD_W_MM  # the far side is slightly shorter
    return (x0 + u * PX_MM * FORE, y0 + u * PX_MM * FORE * SLOPE + v * PX_MM * k)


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
    """The real render warped into the card's plane in its true proportions (W x H mm; only the tilt follows the
    plane), with its 18 mm depth as a side face joined to it, a soft shadow and a light warm grade. Made at SS x.
    Returns the image (SS x the source size) and the module's quad in source px."""
    mod = mp.trim(mp.PHOTO(sku))
    mw, mh = mod.size
    hmm = hmm or wmm * mh / mw
    quad = [plane_pt(u, v) for u, v in ((0, 0), (wmm, 0), (wmm, hmm), (0, hmm))]
    bg = empty_exploded()
    W, H = bg.size[0] * SS, bg.size[1] * SS
    bg = bg.resize((W, H), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=1.4, percent=30, threshold=2))
    q2 = [(x * SS, y * SS) for x, y in quad]
    warped = mod.transform((W, H), Image.PERSPECTIVE, homography([(0, 0), (mw, 0), (mw, mh), (0, mh)], q2).tolist(), Image.BICUBIC)
    a = warped.split()[-1]
    # The casing colour, from the render's own outer band.
    rgb = np.asarray(mod.convert('RGB')).astype(float)
    al = np.asarray(mod.split()[-1])
    band = np.zeros(al.shape, bool)
    t = max(3, mw // 40)
    band[:, :t] = True
    band[:t, :] = True
    sel = band & (al > 220)
    base = rgb[sel].mean(0) if sel.any() else np.array([170, 170, 170])
    # The depth: the module's own outline extruded back along the plane's depth direction (the guide lines run from the
    # box to the plate, so the back is up and to the left). Built from the warped alpha itself, so the rounded corners
    # carry through and the side is one solid with the face, not a separate slab.
    gx, gy = GUIDE[1][0] - GUIDE[0][0], GUIDE[1][1] - GUIDE[0][1]
    n = np.hypot(gx, gy)
    d = 18 * DEPTH_PX_MM * SS
    bx, by = -gx / n * d, -gy / n * d
    steps = max(2, int(np.ceil(d)))
    A = np.asarray(a).astype(float) / 255
    depth = np.zeros_like(A)  # 0 = front, 1 = back, where the side shows
    solid = np.zeros_like(A)
    for i in range(steps, 0, -1):
        t = i / steps
        sh_a = ndimage.shift(A, (by * t, bx * t), order=1)
        newer = sh_a > solid
        depth = np.where(newer, t, depth)
        solid = np.maximum(solid, sh_a)
    yy, xx = np.mgrid[0:H, 0:W]
    (tlx, tly), (blx, bly) = q2[0], q2[3]
    tv = np.clip((yy - tly) / max(1, bly - tly), 0, 1)
    shade_f = (0.84 - 0.10 * depth - 0.05 * tv)[..., None]
    side = Image.fromarray(np.clip(base[None, None, :] * shade_f, 0, 255).astype('uint8'), 'RGB').convert('RGBA')
    side.putalpha(Image.fromarray((solid * 255).astype('uint8')))
    sh = Image.new('RGBA', (W, H), (60, 55, 50, 0))
    sh.putalpha(a.filter(ImageFilter.GaussianBlur(14 * SS)).point(lambda v: int(v * 0.26)))
    canvas = bg.convert('RGBA')
    canvas.alpha_composite(sh, (26 * SS, 34 * SS))
    canvas.alpha_composite(side)
    arr = np.array(warped).astype(float)
    g = 1.04 - 0.08 * ((xx / SS - CARD[0][0]) / 176 + (yy / SS - 430) / 190) / 2  # light from the upper left, as on the plate
    arr[..., :3] = np.clip(arr[..., :3] * g[..., None] * np.array([1.02, 1.0, 0.97]), 0, 255)
    canvas.alpha_composite(Image.fromarray(arr.astype('uint8'), 'RGBA'))
    return canvas.convert('RGB'), quad


def crop(im, box, size, sharpen=35, k=1):
    c = im.crop(tuple(round(v * k) for v in box)).resize(size, Image.LANCZOS)
    return c.filter(ImageFilter.UnsharpMask(radius=1.0, percent=sharpen, threshold=3))


def to(box, size, pt):
    k = size[0] / (box[2] - box[0])
    return {'x': round((pt[0] - box[0]) * k), 'y': round((pt[1] - box[1]) * k)}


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
        mp.save(crop(im, INSET, (800, 640), sharpen=20, k=SS), os.path.join(RD, f'layer-exploded-{slug}.jpg'), q=90)
        if slug == 'relay-1':
            size = (1200, 1000)
            mp.save(crop(im, LEAD, size, sharpen=15, k=SS), os.path.join(RD, 'layer-exploded-relay-1-lead.jpg'), q=90)
            top = ((quad[0][0] + quad[1][0]) / 2, (quad[0][1] + quad[1][1]) / 2)
            marks['layer-exploded-relay-1'] = {'lead': {'box': to(LEAD, size, LEAD_MARKS['box']), 'module': to(LEAD, size, top), 'plate': to(LEAD, size, LEAD_MARKS['plate'])}}
    for rid in ROOMS:
        mp.save(room_half(rid), os.path.join(RD, f'{rid}-half.jpg'))
    marks.update({rid: {'half': room_marks(rid)} for rid in ROOM_MARKS})
    write_marks(marks)
    print('ok', file=sys.stderr)
