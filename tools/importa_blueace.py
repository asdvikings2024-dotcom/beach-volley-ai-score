"""Crea il personaggio Blue Ace dalle sue tavole (vedi B qui sotto). Uso: python3 tools/importa_blueace.py"""
import sys, os, json, glob, shutil
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from importa_personaggio import figures, ROOT, SUP
from importa_extra import split_widest, anchor
from importa_lotta import cutout
U = '/mnt/user-data/uploads/'
CID = 'blueace'
# tavola -> (n figure riga1, n riga2, indice di riferimento in guardia ('r1',i) o ('r2',i), fattore)
B = {'hitfall': ('0b2a9114', 3, 4, ('r1', 2), 1.0), 'walkB': ('db379543', 4, 0, ('r1', 3), 1.0),
     'risewin': ('90c887a6', 3, 4, ('r2', 2), 1.06), 'punch2': ('13291667', 3, 4, ('r1', 2), 1.0),
     'kick': ('075da5f9', 3, 4, ('r2', 3), 1.0), 'volley': ('70a475b2', 4, 4, ('r1', 3), 1.0),
     'crouch': ('c08f936c', 4, 3, ('r1', 0), 1.0), 'eight': ('544efcbc', 4, 4, ('r2', 3), 1.0),
     'runjump': ('06aa86be', 4, 4, None, 1.0), 'lphp': ('249efb42', 3, 4, ('r1', 2), 1.0),
     'air': ('08ea3a1c', 4, 4, ('r1', 3), 1.0), 'spike': ('94e81092', 4, 3, ('r1', 3), 1.0),
     'idlewalk': ('1c063ea7', 4, 4, ('r1', 0), 1.0)}
def rows_of(path, n1, n2):
    im = cutout(path); w, h = im.size; out = []
    parts = [(0, h)] if not n2 else [(0, h // 2), (h // 2, h)]
    for (y0, y1), n in zip(parts, (n1, n2)):
        tmp = f'/tmp/_ba_{os.getpid()}.png'; im.crop((0, y0, w, y1)).save(tmp); fr = figures(tmp)
        while len(fr) < n: fr = split_widest(fr)
        if len(fr) > n: print('ATTENZIONE', path, len(fr), n); fr = sorted(fr, key=lambda f: -f['area'])[:n]; 
        out.append(fr)
    return out
ref_h = Image.open(f'{ROOT}/assets/chars/mirko/0.webp').height  # stessa statura di Mirko
R, K = {}, {}
for k, (f, n1, n2, g, fac) in B.items():
    r = rows_of(U + f + '-image.png', n1, n2); R[k] = r
    if g: K[k] = ref_h * fac / r[0 if g[0] == 'r1' else 1][g[1]]['h']
K['runjump'] = float(np.median([v for kk, v in K.items() if B[kk][0] not in ('0b2a9114', 'db379543', '70a475b2')]))
print({k: round(v, 3) for k, v in K.items()})
def F(k, row, i): return (k, row, i)
def rowall(k, row): return [F(k, row, i) for i in range(len(R[k][row]))]
SETS = {
 'idle': rowall('idlewalk', 0), 'walk': rowall('idlewalk', 1), 'walkB': rowall('walkB', 0),
 'LP': rowall('lphp', 0), 'HP': rowall('lphp', 1), 'LK': rowall('kick', 0), 'HK': rowall('kick', 1),
 'jump': rowall('runjump', 1), 'hit': rowall('hitfall', 0), 'fall': rowall('hitfall', 1),
 'upper': rowall('punch2', 1), 'fireball': rowall('spike', 0), 'win': rowall('risewin', 1), 'rise': rowall('risewin', 0),
 'crouch': rowall('crouch', 0), 'block': rowall('crouch', 1), 'throw': rowall('eight', 0), 'super': rowall('eight', 1),
 'special': rowall('volley', 1), 'taunt': rowall('spike', 1), 'parry': rowall('volley', 0)[:3], 'drive': rowall('air', 0),
 'vbA': [F('volley', 0, 0), F('volley', 0, 1), F('air', 1, 1), F('volley', 1, 2)], 'vbB': rowall('spike', 0),
 'vbC': rowall('risewin', 1), 'vbD': [F('volley', 0, 0), F('volley', 0, 1), F('volley', 0, 0), F('idlewalk', 0, 0)],
 'vbE': [F('runjump', 0, 0), F('runjump', 0, 1), F('runjump', 1, 0), F('runjump', 1, 1)], 'vbF': rowall('air', 1),
 'vbS': [F('air', 1, 1), F('air', 1, 1), F('air', 1, 2), F('air', 1, 3)], 'vbX': [F('spike', 0, 0), F('air', 1, 1), F('air', 1, 2), F('air', 1, 3)]}
ACT = {'LP': 1, 'HP': 2, 'LK': 1, 'HK': 2, 'upper': 2, 'fireball': 2, 'special': 2, 'drive': 2}
cdir = f'{ROOT}/assets/chars/{CID}'; out = f'{cdir}/anim'; os.makedirs(out, exist_ok=True)
for g in glob.glob(out + '/*'): os.remove(g)
anim = {}
for s, lst in SETS.items():
    anim[s] = []
    for j, (k, row, i) in enumerate(lst):
        im = R[k][row][i]['img']; sc = K[k] * SUP
        im2 = im.resize((max(1, round(im.width * sc)), max(1, round(im.height * sc))), Image.LANCZOS)
        im2.save(f'{out}/{s}_{j}.webp', quality=86)
        d = {'a': round(anchor(im2), 4), 'k': round(1 / SUP, 4)}
        if ACT.get(s) == j: d['x'] = 1
        anim[s].append(d)
# 24 pose base (riserva) = guardia; ritratto dalla figura grande
g0 = Image.open(f'{out}/idle_0.webp'); base = g0.resize((g0.width // SUP, g0.height // SUP), Image.LANCZOS)
for i in range(24): base.save(f'{cdir}/{i}.webp', quality=86)
big = cutout(U + 'e309c8b9-image.png'); big = big.crop(big.getbbox())
pw = big.width; top = big.crop((0, 0, pw, pw)).convert('RGBA')
bg = Image.new('RGBA', top.size, (20, 60, 140, 255)); bg.alpha_composite(top); bg.convert('RGB').resize((400, 400), Image.LANCZOS).save(f'{cdir}/portrait.webp', quality=88)
p = f'{ROOT}/js/data.js'; src = open(p, encoding='utf8').read()
st = src.index('const ANIM=') + len('const ANIM='); en = src.index('};', st) + 1
cur = json.loads(src[st:en]); cur[CID] = anim
src = src[:st] + json.dumps(cur, separators=(',', ':')) + src[en:]
open(p, 'w', encoding='utf8').write(src); print('ok', len(anim))
