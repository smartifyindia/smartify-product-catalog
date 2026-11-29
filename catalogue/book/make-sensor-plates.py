"""Task 9a plates: Lume outcome plates and a warm stone texture. (The sensor placement plates that pasted the Aware
renders into rooms were replaced in Task 9d by generated scenes with the product in them: make-scene-plates.py.)
Reuses crop_up()/grade()/save() from make-plates.py. Sources: assets/rooms/src/<id>.jpg (generated rooms only).
Run: python3 catalogue/book/make-sensor-plates.py"""
import importlib.util
import os
import sys


HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('mp', os.path.join(HERE, 'make-plates.py'))
mp = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mp)
S, RD = mp.S, mp.RD


OUTCOME = {  # id: (src, y0, grade, half_x)
    'lume-cv-dim': ('lume-cv-dim', 250, {}, 300),
}
# Task 9e: regenerated outcome rooms whose half is an 8:9 crop of the full source height (more room than a 16:9 band
# allows). id: (src, y0 for the 1600x900 plate, grade, source x0 of the 910 px wide half, prompt)
OUTCOME_TALL = {
    'lume-rgb': ('lume-rgb', 300, {}, 60, 'Editorial architecture photograph, premium urban Indian bedroom in the evening, calm and minimal: a low upholstered linen headboard set slightly off a warm greige plaster wall, with a hidden LED strip behind the headboard washing the wall above it in a soft dusky rose-amber colour glow. Neat bed with pale linen, walnut bedside tables with ceramic lamps switched off, a small plant. The colour glow is gentle and even, not neon. No TV, no people, no logos, no text. Square format, camera at standing height, the headboard and glow in the middle of the frame.'),
    'lume-cct': ('lume-cct', 120, {}, 40, 'Editorial architecture photograph, premium urban Indian kitchen and dining space in soft daylight, calm and minimal: a long pale stone kitchen island with two light oak stools, walnut cabinetry with a few ceramics on an open shelf, warm greige plaster walls. Above the island, a slim matte white linear suspended light fixture, about 120 cm long and 4 cm wide, glowing with clean neutral-white light. The fixture sits in the upper third of the frame; the island, stools and cabinetry fill the lower two thirds so the room reads clearly. No people, no logos, no text. Square format, camera at standing eye height, slightly wide.'),
}


if __name__ == '__main__':
    for pid, (src, y0, g, hx) in OUTCOME.items():
        im = mp.load(src)
        if g:
            im = mp.grade(im, **g)
        out = mp.crop_up(im, y0)
        mp.save(out, os.path.join(RD, pid + '.jpg'))
        mp.save(out.crop((hx, 0, hx + 800, 900)), os.path.join(RD, pid + '-half.jpg'))
    import json
    from PIL import Image, ImageFilter
    for pid, (src, y0, g, x0, prompt) in OUTCOME_TALL.items():
        im = mp.load(src)
        if g:
            im = mp.grade(im, **g)
        mp.save(mp.crop_up(im, y0), os.path.join(RD, pid + '.jpg'))
        half = im.crop((x0, 0, x0 + 910, 1024)).resize((800, 900), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=1.0, percent=30, threshold=3))
        mp.save(half, os.path.join(RD, pid + '-half.jpg'), q=82)
    p = os.path.join(RD, 'manifest.json')
    man = json.load(open(p))
    for e in man:
        if e['id'] in OUTCOME_TALL:
            e['prompt'] = OUTCOME_TALL[e['id']][4]
            e['scale_note'] = 'Outcome plate, no device (Task 9e: regenerated; the half is an 8:9 crop of the full source).'
    open(p, 'w').write(json.dumps(man, indent=2, ensure_ascii=False) + '\n')
    st = mp.grade(mp.load('stone-warm'), bright=0.94, tint=(0.99, 1.0, 0.98))
    mp.save(mp.crop_up(st, 0), os.path.join(RD, 'stone-warm.jpg'))
    print('ok', file=sys.stderr)
