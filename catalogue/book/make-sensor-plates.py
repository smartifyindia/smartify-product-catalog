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
    'lume-rgb': ('lume-rgb', 260, dict(sat=0.85, tint=(0.95, 0.98, 1.03)), 300),
    'lume-cct': ('lume-cct', 60, {}, 500),
}


if __name__ == '__main__':
    for pid, (src, y0, g, hx) in OUTCOME.items():
        im = mp.load(src)
        if g:
            im = mp.grade(im, **g)
        out = mp.crop_up(im, y0)
        mp.save(out, os.path.join(RD, pid + '.jpg'))
        mp.save(out.crop((hx, 0, hx + 800, 900)), os.path.join(RD, pid + '-half.jpg'))
    st = mp.grade(mp.load('stone-warm'), bright=0.94, tint=(0.99, 1.0, 0.98))
    mp.save(mp.crop_up(st, 0), os.path.join(RD, 'stone-warm.jpg'))
    print('ok', file=sys.stderr)
