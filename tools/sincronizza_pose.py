"""Rimette i file assets/chars/<id>/anim/<set>_<i>.webp nello stesso ordine di ANIM in js/data.js.
Serve dopo aver riordinato a mano le pose in data.js, prima di rilanciare crea_atlanti.py.
Ogni posa viene riconosciuta confrontando il suo rettangolo nell'atlante con i file esistenti.
Uso: python3 tools/sincronizza_pose.py"""
import json, os, glob, shutil, tempfile
import numpy as np
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(f'{ROOT}/js/data.js', encoding='utf8').read()
st = src.index('const ANIM=') + len('const ANIM='); en = src.index('};', st) + 1
anim = json.loads(src[st:en])
for cid, sets in anim.items():
    d = f'{ROOT}/assets/chars/{cid}/anim'; atl = f'{ROOT}/assets/chars/{cid}/anim.webp'
    if not os.path.isdir(d) or not os.path.exists(atl): continue
    A = Image.open(atl).convert('RGBA')
    files = {os.path.basename(f): Image.open(f).convert('RGBA') for f in glob.glob(d + '/*.webp')}
    tmp = tempfile.mkdtemp(); changed = 0
    for s, lst in sets.items():
        for i, fr in enumerate(lst):
            if 'r' not in fr: continue
            x, y, w, h = fr['r']; crop = np.asarray(A.crop((x, y, x + w, y + h)), dtype=np.float32)
            best, bd = None, 1e18
            for name, im in files.items():
                if im.size != (w, h): continue
                dd = float(np.mean((np.asarray(im, dtype=np.float32) - crop) ** 2))
                if dd < bd: best, bd = name, dd
            if best is None: raise SystemExit(f'{cid} {s}_{i}: posa non trovata')
            if best != f'{s}_{i}.webp': changed += 1
            shutil.copy(f'{d}/{best}', f'{tmp}/{s}_{i}.webp')
    for f in glob.glob(d + '/*.webp'): os.remove(f)
    for f in glob.glob(tmp + '/*.webp'): shutil.move(f, d)
    shutil.rmtree(tmp)
    print(cid, 'pose spostate:', changed)
