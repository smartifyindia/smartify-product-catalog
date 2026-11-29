"""Task 9d plates: rooms generated WITH the product already in them (a look-alike drawn by the image model from a
precise description), for the product pages and the range openers. The page shows the real render below the scene,
on a light band, so the render stays the truth (owner, 2026-11-29). No product pixels are pasted here.

Sources: assets/rooms/src/<id>.jpg (1024 px, Reepl generate_image, style custom, prompts below).
Outputs (assets/rooms/):
  scene-<slug>.jpg  860x688 product-page scene (shown 700x560 above the band; a crop of the full source width)
  dining.jpg, router-shelf.jpg  1600x900 range openers (Interface, Core), full bleed
  reach-open-half.jpg, in-short-half.jpg, scene-movie-half.jpg (+ their 1600x900 plates)  800x900 halves: the
      Reach opener, the In short page and the Scenes "start a scene" page (movie night, with TAC 6)
and their rooms/manifest.json entries (generated: true, productImage: null, product_in_scene). Plates and entries that
nothing uses any more are removed (RETIRED). Run: python3 catalogue/book/make-scene-plates.py"""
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

SERVICE = 'Reepl generate_image (style custom): room and product look-alike drawn together; the real render is shown below it on the page'
IN_SCENE = 'generated look-alike; real render shown below'
IN_SCENE_REAL = 'real render matched into the generated scene (hybrid); real render also shown below'
SCENE_W, SCENE_H = 1024, 819  # 700:560, the scene box on the product page (crop of the source)
OUT_W, OUT_H = 860, 688  # saved size: 1.23x the 700x560 box, at q85, to keep the book under 15 MB

# id: (product, crop y0 in the 1024 source, prompt)
SCENES = {
    'scene-interface-10': ('Interface 10', 60, 'Editorial architecture photograph, premium urban Indian dining room, calm and minimal: a warm greige lime-plaster wall, the edge of a solid oak dining table with a linen runner and a ceramic bowl in the foreground, a brass pendant light just visible at the top. On the wall at about 140 cm height beside a doorway, a large wall-mounted touchscreen tablet panel in landscape: thin black glass 26 cm wide and 16 cm tall, flush to the wall, the screen showing a large white digital time "17:21" on the left over black, and a large rust-orange planet on the right half of the screen. A slim black edge with small buttons on the right side. Plain and unbranded. The screen is sharply in focus, clearly visible, realistic size. Soft late-afternoon light. No logos, no brand names, no other text. Square format, camera at standing eye height.'),
    'scene-interface-4': ('Interface 4', 40, 'Editorial architecture photograph, premium urban Indian bedroom entrance, calm and minimal, warm greige plaster wall, light oak door frame to one side, a slim walnut bench below. On the wall at switch height, a square wall touch panel 8.6 cm across: a smooth glass front with a thin silver-grey frame, its screen lit showing a large white clock time over a soft dark blue-grey background and two rounded tile buttons at the bottom. Plain and unbranded. Clearly visible, sharply in focus, realistic small size. Soft daylight. No logos, no brand names, no other text. Square format, camera at chest height, panel in the upper middle third.'),
    'scene-interface-scene': ('Interface Scene', 80, 'Editorial architecture photograph, premium urban Indian living room, calm and minimal, warm greige plaster wall next to a pale linen sofa arm and a light oak side table with a ceramic lamp. On the wall beside the sofa at about 110 cm, a small square wireless scene keypad 8.6 cm across and 1.3 cm thick: matte white, four equal square push buttons in a 2 by 2 grid with fine gaps, inside a thin white frame with softly rounded corners. Plain and unbranded, no icons. Clearly visible, sharply in focus, realistic size. Soft daylight from the side. No logos, no text anywhere. Square format, camera at chest height, keypad in the middle of the frame.'),
    'scene-reach-ir': ('Reach IR', 100, 'Editorial architecture photograph, premium urban Indian living room, calm and minimal: a low floating walnut TV console seen from above at about a 35 degree downward angle, so its top surface is clearly visible, with the lower edge of a wall-mounted black TV at the top of the frame and a warm greige plaster wall. On the console top: a slim black set-top box, a small ceramic vase, two books, and a small round glossy black domed puck about 7 cm across and 2 cm tall next to the set-top box, seen from above at the same angle so its rounded top shows. Plain and unbranded. Soft evening lamp light, warm tones. No logos, no text. Square format.'),
    'scene-reach-ir-plus': ('Reach IR+', 190, 'Editorial architecture photograph, premium urban Indian family lounge, bright daytime, calm and minimal: a wall-mounted black TV (screen off) on a pale lime-plaster wall with light oak slatted panelling to one side, below it a low light oak media console with a pale stone top. On the console: a slim black set-top box, a small brass bowl and a plant. Next to the set-top box sits a small glossy black rounded-square box about 7 cm across and 2.7 cm tall, with soft rounded corners and a matte black base band, plain and unbranded. The box is clearly visible and sharply in focus at realistic small size. No logos, no brand names, no text anywhere. Square format, camera at console height, console and box in the lower middle, TV above.'),
    'scene-reach-ir-pro': ('Reach IR Pro', 0, 'Editorial architecture photograph, premium urban Indian study-bedroom, calm and minimal, warm greige plaster wall, light oak panel edge. A plain white wall-mounted split air conditioner high on the wall. About 50 cm below it, at eye height, a small square wall display 6.5 cm across: a matte black rounded-square frame around a pale grey reflective monochrome LCD with crisp black segment digits showing a temperature and a time, like a digital desk clock. Plain and unbranded. Sharply in focus, clearly readable, realistic small size, soft natural shadow on the wall. A walnut desk corner and a ceramic lamp at the bottom. Soft daylight. No logos, no brand names. Square format, camera at chest height.'),
    'scene-aware-motion': ('Aware Motion', 0, 'Editorial architecture photograph, premium urban Indian apartment corridor seen from about two metres away: warm white lime-plaster walls, a light oak door frame on one side, a slim walnut console with a ceramic vase at the bottom of the frame, soft daylight. In the top corner where the two walls meet, about 220 cm up, a small matte white cylindrical motion sensor 5 cm across and 4.6 cm tall on a short round base, with a squarish frosted lens window facing down into the corridor. It is small compared with the console and the door, clearly visible and sharply in focus. Plain and unbranded. No logos, no text. Square format, camera at standing height looking slightly up.'),
    'scene-aware-wave': ('Aware Wave', 100, 'Editorial architecture photograph, premium urban Indian home study: an oak desk with a closed laptop without logo, a ceramic desk lamp and a notebook, against a warm greige plaster wall. On the wall about 40 cm above the desk, a small round matte white disc sensor 6 cm across and 2 cm thick, with a small dark oval lens window in its centre, and a thin white USB cable running straight down from its bottom to behind the desk. Plain and unbranded. Clearly visible, sharply in focus, realistic size. Soft daylight from a window on the left. No logos, no text anywhere. Square format, camera at seated eye height.'),
    'scene-aware-wave-pro': ('Aware Wave Pro', 60, 'Editorial architecture photograph, premium urban Indian living room, camera low and looking up at a smooth white plaster ceiling with a recessed cove light edge, the top of a walnut bookshelf and a linen curtain at the side. Set flush in the ceiling centre, a small round matte white domed sensor about 8 cm across, like a small smoke detector with no vents, with a tiny pinhole in the middle. Plain and unbranded. The sensor is clearly visible and sharply in focus in the upper middle of the frame. Soft warm daylight. No logos, no text. Square format.'),
    'scene-aware-contact': ('Aware Contact', 95, 'Editorial architecture photograph, premium urban Indian apartment entrance: a tall solid walnut main door, slightly open, in a matching walnut frame, a greige plaster wall and a pale stone floor. On the door frame at about head height, near the latch side, a small matte white rounded rectangular door sensor 4 cm tall and 2.6 cm wide, and right beside it on the door edge a slim matching white magnet bar 2.6 cm tall, a few millimetres apart. Plain and unbranded. Clearly visible, sharply in focus, realistic small size, framed close enough that the sensor is easy to see. Soft daylight. No logos, no text. Square format.'),
    'scene-aware-vibration': ('Aware Vibration', 95, 'Editorial architecture photograph, premium urban Indian dressing room: a tall light oak wardrobe with flat handleless doors and a slim brass pull, a pale linen ottoman, warm greige walls. On the right wardrobe door at about hip height, a small matte white sensor shaped like a rounded oblong pebble, 7 cm long and 2.5 cm wide, stuck flat on the door, with a tiny dot on its front. Plain and unbranded. Clearly visible, sharply in focus, realistic small size, the sensor in the middle of the frame. Soft daylight. No logos, no text. Square format, camera at waist height.'),
    'scene-core-lan': ('Core LAN', 190, 'Editorial architecture photograph, premium urban Indian home office niche: a walnut shelf inside a pale stone-clad wall niche, with a slim matte white Wi-Fi router and a small woven basket. Next to the router stands a small matte white square hub about 9 cm across and 2.5 cm tall, with generously rounded edges and corners like a soft pillow, a tiny network port on its side and a short white network cable to the router. Plain and unbranded, no logos. Clearly visible and sharply in focus, realistic size, the hub near the middle of the frame. Soft warm daylight. No text anywhere. Square format, camera at shelf height.'),
    'scene-core-matter': ('Core Matter', 150, 'Editorial architecture photograph, premium urban Indian home: a light oak floating shelf on a warm greige plaster wall, seen from slightly above at about a 30 degree downward angle so the shelf top is clearly visible. On the shelf: a few books lying flat, a small plant in a ceramic pot, a slim matte white Wi-Fi router, and next to it a flat matte white square hub 9 cm across and 2.2 cm tall with softly rounded corners, its top face clearly visible from above, joined to the router by a short white network cable. Plain and unbranded, no logos. Soft daylight. No text. Square format, the shelf across the middle of the frame.'),
    'scene-convergia': ('Convergia', 120, 'Editorial architecture photograph, premium urban Indian living room media cabinet: an open walnut cabinet shelf with a pale stone top, holding a slim black AV receiver and a few books. On the shelf sits a small dark graphite-grey compact computer box, about 12 cm square and 5 cm tall, with a matte metal shell, softly rounded edges, a fine vent grille on one side and a thin white light line on the front. Plain and unbranded, no logos. Clearly visible, sharply in focus, realistic size, in the middle of the frame. Warm evening light. No text anywhere. Square format, camera at shelf height.'),
    'scene-core-vrv': ('Core VRV', 95, 'Editorial architecture photograph, premium urban Indian apartment utility wall: a neat white metal electrical distribution board with its white door swung open, set into a smooth greige plaster wall next to light oak cabinetry. Inside, one tidy horizontal DIN rail with a neat row of white circuit breakers, and at the right end of the rail a light grey modular DIN-rail controller about 16 cm wide and 9 cm tall, with a small dark LCD window, a few round buttons and a ring of tiny screw terminals at the top and bottom. Wiring hidden behind a clean white cover strip, very tidy and orderly, premium installation. Plain and unbranded, no logos. Sharply in focus, clearly visible. Soft daylight. No text anywhere. Square format, camera straight on at chest height.'),
    'scene-core-dali': ('Core DALI', 95, 'Editorial architecture photograph, premium urban Indian apartment utility wall: a neat white metal electrical distribution board with its white door swung open, set into a smooth greige plaster wall beside a light oak cabinet. Inside, one tidy horizontal DIN rail with a neat row of white circuit breakers, and next to them a narrow white DIN-rail module about 5 cm wide and 11 cm tall, with two network sockets on top, a small printed label panel on its face, and a few small orange and green terminal blocks at the bottom. Wiring hidden behind a clean white cover strip, very tidy, premium installation. Plain and unbranded, no logos. Sharply in focus, clearly visible. Soft daylight. No legible text. Square format, camera straight on at chest height.'),
}
# Range openers. id: (product, crop y0, prompt); full bleed 1600x900 from a 1024x576 band.
OPENERS = {
    'dining': ('Interface 10', 215, 'Editorial architecture photograph, wide view of a premium urban Indian dining room, calm and minimal: a solid oak dining table with pale linen upholstered chairs, a ceramic bowl, a warm greige lime-plaster wall, a brass pendant lamp. On the wall to the right of the table at about 140 cm height, a wall-mounted tablet-style touchscreen in landscape, shaped like a 10-inch tablet with 16:10 proportions (26 cm wide, 16 cm tall), thin black glass flush to the wall, the screen showing a white digital clock reading 17:21 on the left and a rust-orange planet on the right. Plain and unbranded. Clearly visible at realistic size. Soft late-afternoon light. No logos, no other text. Square format, camera at standing eye height, the table in the lower half and the screen in the upper right third.'),
    'router-shelf': ('Core Matter', 250, 'Editorial architecture photograph, premium urban Indian study, calm and minimal: a wide light oak desk-height sideboard against a white lime-plaster wall, seen from above at about a 35 degree downward angle so its top is clearly visible. On the top, left to right: a short stack of books, a ceramic vase with dried grass, a small plant, a slim matte white Wi-Fi router lying flat, and next to it a flat matte white square hub 9 cm across and 2.2 cm tall with softly rounded corners, its top face clearly visible, joined to the router by a short white network cable. Plain and unbranded, no logos. Soft morning daylight, gentle shadows. No text. Square format, the sideboard top across the lower middle of the frame.'),
}
# Half-page openers. id: (product, crop x0, prompt); an 8:9 crop of the full height, 800x900.
HALVES = {
    'in-short': (None, 57, 'Editorial architecture photograph, a calm premium urban Indian living room in soft late-afternoon light: a pale linen sofa with a few cushions, a light oak coffee table with a ceramic bowl and books, a jute rug, warm greige lime-plaster walls, sheer linen curtains glowing with daylight, a large plant in a terracotta pot, a walnut sideboard. Quiet, uncluttered, lived-in but tidy. No TV, no devices, no people, no logos, no text. Square format, camera at seated height, slightly wide.'),
    'scene-movie': ('TAC 6', 114, 'Editorial architecture photograph, premium urban Indian living room in the evening during a movie: main ceiling lights dimmed very low, a warm amber cove glow along the ceiling edge and a soft warm LED glow behind the media wall, sheer curtains half drawn, a large wall-mounted TV with a dim dark screen, a linen sofa with a throw. In the right foreground, on a smooth greige plaster pilaster beside the doorway at switch height (about 120 cm), a square wall switch plate 8.6 cm across: a matte grey plate with six small rectangular push buttons in two columns of three, clearly visible and in focus, at a readable size in the frame. No people, no text, no logos. Square format, camera at standing height.'),
    'reach-open': ('Reach IR', 100, 'Editorial architecture photograph, wide view of a premium urban Indian living room in the evening: a pale linen sofa, a wall-mounted black TV (screen off) above a low walnut console on a warm greige plaster wall, and a plain white split air conditioner high on the side wall. On the console, next to a slim black set-top box, a small round glossy black puck about 7 cm across. Plain and unbranded. Warm lamp light, calm and minimal. No logos, no brand names, no text anywhere. Square format, camera far back at seated height.'),
}
# Plates (and their manifest entries) this task replaced: the pasted-product sensor plates and their close-ups, and
# Dimmer Analog on stone (the Layer band now shows the real render itself).
RETIRED = ['aware-motion', 'aware-wave', 'aware-wave-pro', 'aware-contact', 'aware-vibration', 'layer-box-dimmer-analog', 'media-room']


# --- Hybrid: our real render in place of the drawn look-alike ------------------------------------------------------
# Where the drawn device differs from ours (shape, proportions, screen, ports), the generated scene is kept for the
# room, the position, the scale and the light, and the drawn device is replaced by our real render: matched to the
# drawn device's box (same centre; same width, unless `fit` says otherwise), with the scene's light falloff and colour
# cast applied, its exposure matched to the drawn device, a soft own shadow, edges feathered ~1 px. Whatever part of
# the drawn device the render does not cover is filled from the surrounding surface.
# id: dict(sku, box=(x0, y0, x1, y1) of the drawn device in the 1024 source, fit='width'|'height'|'area',
#          radius (corner radius of the drawn device, px), rotate=True to lay a long render horizontal, shadow=(dx, dy, blur, opacity),
#          cast (how much of the surface's colour the render takes on; less for white casings by warm wood))
SWAPS = {
    'scene-reach-ir-pro': dict(sku='38614020398', box=(424, 402, 599, 553), fit='area', radius=24),
    'scene-interface-10': dict(sku='38694583069', box=(441, 328, 816, 503), fit='width', radius=4),
    'dining': dict(sku='38694583069', box=(617, 393, 854, 510), fit='width', radius=4),
    'scene-interface-4': dict(sku='38618602731', box=(420, 285, 660, 493), fit='area', radius=6),
    'scene-interface-scene': dict(sku='38623516280', box=(420, 390, 603, 559), fit='area', radius=14),
    'scene-aware-vibration': dict(sku='3864587193', box=(567, 466, 736, 538), fit='width', radius=36, rotate=True, shadow=(2, 4, 5, 0.30)),
    'scene-core-vrv': dict(sku='38693737333', box=(593, 427, 758, 573), fit='width', radius=3, shadow=(1, 2, 3, 0.22)),
    'scene-core-dali': dict(sku='38620154019', box=(634, 402, 742, 592), fit='width', radius=3, shadow=(1, 2, 3, 0.22)),
    # tabletop hubs and pucks: scenes regenerated with the camera above, at about the render's own angle
    'scene-reach-ir': dict(sku='38668925286', box=(366, 483, 489, 566), fit='width', radius=40, shadow=(3, 5, 6, 0.34)),
    'scene-core-matter': dict(sku='38623861651', box=(685, 570, 888, 697), fit='width', radius=14, shadow=(3, 5, 7, 0.26), cast=0.08),
    'router-shelf': dict(sku='38623861651', box=(742, 620, 908, 729), fit='width', radius=14, shadow=(3, 5, 7, 0.24), cast=0.08),
    'scene-aware-motion': dict(sku='38687599521', box=(461, 108, 574, 219), fit='area', radius=10, shadow=(2, 4, 5, 0.26)),
    # TAC 6 in Grey (the committed render in images/), on the pilaster by the doorway of the movie-night room
    'scene-movie': dict(sku='TAC 6 Scene Switch - Grey', box=(783, 465, 983, 665), fit='area', radius=3, shadow=(4, 6, 7, 0.32)),
}
PHOTOS = os.path.join(mp.ROOT, 'catalogue', '.photos')
CLEAN = os.path.join(HERE, 'assets', 'renders')  # cleaned renders (make-renders.py) override the cache


def render(sku):
    """A product render: a cleaned one (assets/renders), the inventory cache, or a committed image in images/ by name."""
    for f in (os.path.join(CLEAN, f'{sku}.png'), os.path.join(PHOTOS, f'{sku}.png'), os.path.join(mp.IMG, f'{sku}.png')):
        if os.path.exists(f):
            return mp.trim(Image.open(f))
    raise SystemExit(f'no render for {sku}')


def rrect(size, box, radius, pad=0):
    m = Image.new('L', size, 0)
    x0, y0, x1, y1 = box
    ImageDraw.Draw(m).rounded_rectangle((x0 - pad, y0 - pad, x1 + pad, y1 + pad), radius=radius + pad, fill=255)
    return np.asarray(m) > 127


def inpaint(arr, mask):
    """Fill `mask` from the surrounding surface: normalised convolution, coarse to fine, plus matching grain."""
    known = (~mask).astype(float)
    fill = np.zeros_like(arr)
    for s in (48, 24, 12, 6, 3):
        den = ndimage.gaussian_filter(known, s)
        num = np.stack([ndimage.gaussian_filter(arr[..., c] * known, s) for c in range(3)], -1)
        ok = den > 0.18
        est = num / np.maximum(den, 1e-6)[..., None]
        fill[ok] = est[ok]
    ring = ndimage.binary_dilation(mask, iterations=10) & ~mask
    hf = arr - np.stack([ndimage.gaussian_filter(arr[..., c], 1.5) for c in range(3)], -1)
    grain = 1.25 * np.median(np.abs(hf[ring])) if ring.any() else 0  # robust: edges in the ring must not inflate it
    noise = np.random.default_rng(3).normal(0, grain, arr.shape[:2])[..., None]
    out = arr.copy()
    soft = ndimage.gaussian_filter(mask.astype(float), 1.2)[..., None]
    out = out * (1 - soft) + (fill + noise) * soft
    return out


def lum(a):
    return a[..., 0] * 0.299 + a[..., 1] * 0.587 + a[..., 2] * 0.114


def swap(im, spec):
    """Our real render in place of the drawn device (see SWAPS)."""
    arr = np.asarray(im).astype(float)
    H, W = arr.shape[:2]
    x0, y0, x1, y1 = spec['box']
    bw, bh = x1 - x0, y1 - y0
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    drawn = rrect((W, H), spec['box'], spec.get('radius', 4), pad=3)
    target_lum = np.percentile(lum(arr)[rrect((W, H), spec['box'], spec.get('radius', 4))], 92)
    bg = inpaint(arr, drawn)

    r = render(spec['sku']).convert('RGBA')
    # windows the render leaves transparent (a blank display) are part of the product: fill them pale
    ra = np.array(r)
    solid = ndimage.binary_fill_holes(ra[..., 3] > 128)
    hole = solid & (ra[..., 3] < 250)
    ra[hole, :3] = (ra[hole, :3].astype(float) * ra[hole, 3:4] / 255 + np.array([236, 238, 236]) * (1 - ra[hole, 3:4] / 255)).astype('uint8')
    ra[hole, 3] = 255
    r = Image.fromarray(ra, 'RGBA')
    if spec.get('rotate'):
        a = np.asarray(r.split()[-1]) > 128
        ys, xs = np.nonzero(a)
        cov = np.cov(np.stack([xs - xs.mean(), ys - ys.mean()]))
        vx, vy = np.linalg.eigh(cov)[1][:, -1]
        r = mp.trim(r.rotate(np.degrees(np.arctan2(vy, vx)), resample=Image.BICUBIC, expand=True))
    rw, rh = r.size
    fit = spec.get('fit', 'width')
    if fit == 'width':
        w = bw; h = bw * rh / rw
    elif fit == 'height':
        h = bh; w = bh * rw / rh
    else:
        k = np.sqrt(bw * bh / (rw * rh)); w, h = rw * k, rh * k
    # supersample: render at 3x and downsample, so edges are clean
    ss = 3
    big = r.resize((round(w * ss), round(h * ss)), Image.LANCZOS)
    pw, ph = round(w), round(h)
    p = big.resize((pw, ph), Image.LANCZOS)
    px0, py0 = round(cx - pw / 2), round(cy - ph / 2)
    rgb = np.asarray(p.convert('RGB')).astype(float)
    al = np.asarray(p.split()[-1]).astype(float) / 255
    # exposure: match the bright end of the drawn device
    rl = lum(rgb)[al > 0.9]
    gain = np.clip(target_lum / max(1, np.percentile(rl, 92)), 0.5, 1.04) if rl.size else 1
    gain = spec.get('gain', gain)  # a fixed exposure, where the drawn device was refilled before the swap
    # the scene's light falloff across the device, and its colour cast (from the filled surface around it)
    sig = max(pw, ph) * 0.5
    L = ndimage.gaussian_filter(lum(bg), sig)
    lm = L[py0:py0 + ph, px0:px0 + pw]
    lm = lm / lm.mean()
    ring = ndimage.binary_dilation(drawn, iterations=24) & ~ndimage.binary_dilation(drawn, iterations=6)
    wall = bg[ring].mean(0)
    cast = (wall / wall.mean()) ** spec.get('cast', 0.25)
    rgb = np.clip(rgb * gain * lm[..., None] ** 0.9 * cast[None, None, :], 0, 255)
    # own soft shadow on the surface, light from the upper left
    dx, dy, blur, op = spec.get('shadow', (3, 5, 6, 0.28))
    out = bg.copy()
    A = np.zeros((H, W))
    A[py0:py0 + ph, px0:px0 + pw] = al
    for sx, sy, sb, so in ((dx, dy, blur, op), (dx / 3, dy / 3, max(1, blur / 4), op * 0.9)):
        sh = ndimage.gaussian_filter(ndimage.shift(A, (sy, sx), order=1), sb) * so
        out = out * (1 - sh[..., None]) + np.array([38, 32, 28]) * sh[..., None]
    # the render, edges feathered ~1 px
    a_soft = ndimage.gaussian_filter(A, 0.6)
    full = np.zeros_like(out)
    full[py0:py0 + ph, px0:px0 + pw] = rgb
    out = out * (1 - a_soft[..., None]) + full * a_soft[..., None]
    return Image.fromarray(np.clip(out, 0, 255).astype('uint8'))


def scene_src(pid):
    im = mp.load(pid)
    return swap(im, SWAPS[pid]) if pid in SWAPS else im


def sharpen(im, pct=30):
    return im.filter(ImageFilter.UnsharpMask(radius=1.0, percent=pct, threshold=3))


def entry(pid, product, prompt, size, extra=None):
    sw = SWAPS.get(pid)
    e = {'file': f'{pid}.jpg', 'id': pid, 'generated': True, 'prompt': prompt,
         'productImage': (({'sku': sw['sku'], 'source': 'inventory-cache'} if sw['sku'].isdigit() else f"images/{sw['sku']}.png") if sw else None),
         'product_in_scene': IN_SCENE_REAL if sw else IN_SCENE if product else 'no product', 'product': product,
         'scale_note': (f'{product}: our real render in the drawn device\'s place, at its size and position in the scene; the size follows the prompt (products.json), not measured.' if sw else
                        f'{product} drawn by the image model at about its real size from the prompt (sizes from products.json); not measured. The page shows the real render below the scene.' if product else 'no product'),
         'width': size[0], 'height': size[1],
         'source': f'src/{pid}.jpg', 'service': SERVICE}
    e.update(extra or {})
    return e


def main():
    entries = {}
    for pid, (product, y0, prompt) in SCENES.items():
        im = scene_src(pid)
        sc = im.crop((0, y0, SCENE_W, y0 + SCENE_H)).resize((OUT_W, OUT_H), Image.LANCZOS)
        mp.save(sharpen(sc, 25), os.path.join(RD, pid + '.jpg'), q=85)
        entries[pid] = entry(pid, product, prompt, (OUT_W, OUT_H))
    for pid, (product, y0, prompt) in OPENERS.items():
        mp.save(mp.crop_up(scene_src(pid), y0, sharpen=35), os.path.join(RD, pid + '.jpg'), q=82)
        entries[pid] = entry(pid, product, prompt, (1600, 900))
    for pid, (product, x0, prompt) in HALVES.items():
        im = scene_src(pid)
        w = round(1024 * 8 / 9)
        mp.save(sharpen(im.crop((x0, 0, x0 + w, 1024)).resize((800, 900), Image.LANCZOS)), os.path.join(RD, pid + '-half.jpg'), q=82)
        mp.save(mp.crop_up(im, 220, sharpen=35), os.path.join(RD, pid + '.jpg'), q=78)  # the full plate is not printed
        entries[pid] = entry(pid, product, prompt, (1600, 900), {'half': f'{pid}-half.jpg', 'halfSize': [800, 900]})

    p = os.path.join(RD, 'manifest.json')
    man = [e for e in json.load(open(p)) if e['id'] not in RETIRED]
    seen = set()
    for i, e in enumerate(man):
        if e['id'] in entries:
            man[i] = entries[e['id']]
            seen.add(e['id'])
    man += [e for k, e in entries.items() if k not in seen]
    open(p, 'w').write(json.dumps(man, indent=2, ensure_ascii=False) + '\n')
    for rid in RETIRED:
        for suffix in ('', '-half', '-detail'):
            f = os.path.join(RD, f'{rid}{suffix}.jpg')
            if os.path.exists(f):
                os.remove(f)
    print('ok', file=sys.stderr)


if __name__ == '__main__':
    main()
