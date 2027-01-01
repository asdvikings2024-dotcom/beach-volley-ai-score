"""Atleta dalle 6 tavole base (pugni, calci, parata+pugno, colpito+caduta, rialzata+vittoria, tecniche 6+6).
Le pose che mancano (camminata, salto, beach volley) vengono prese dalle pose simili.
Uso: python3 tools/importa_atleta2.py <id> pugni calci parata colpito rialzata tecniche [presa=1] [ritratto.png x0 y0 lato]"""
import sys, os, json, glob
import numpy as np
from PIL import Image, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from importa_personaggio import figures, SUP, ROOT
from importa_extra import split_widest, anchor
from importa_lotta import cutout
from importa_tecniche import no_dummy, solid
CID = sys.argv[1]; P = sys.argv[2:8]; GRAB = len(sys.argv) > 8 and sys.argv[8] == '1'
def holes(im):
    """Bianco di sfondo rimasto chiuso tra braccia e gambe: chiazze bianche piatte e grandi diventano trasparenti."""
    from scipy import ndimage
    a = np.array(im).astype(np.int16); rgb = a[:, :, :3]; mx, mn = rgb.max(2), rgb.min(2)
    flat = (a[:, :, 3] > 0) & (rgb.mean(2) > 244) & ((mx - mn) < 10)
    lab, n = ndimage.label(flat)
    if n:
        sz = ndimage.sum(flat, lab, range(1, n + 1)); big = np.isin(lab, [i + 1 for i in range(n) if sz[i] > 300])
        a[ndimage.binary_dilation(big, iterations=1), 3] = 0
    return Image.fromarray(a.astype(np.uint8))
def rows_of(path, ns, dummy=False):
    im = cutout(path); im = im if dummy else holes(im); w, h = im.size; out = []; nr = len(ns)
    # taglio tra le righe nella fascia piu' vuota (non a meta' esatta: le braccia alzate sforano)
    al = np.array(im.getchannel('A')) > 40; prof = al.sum(1); cuts = [0]
    for r in range(1, nr):
        a, b = int(h * (r / nr - .16)), int(h * (r / nr + .16)); cuts.append(a + int(np.argmin(prof[a:b])))
    cuts.append(h)
    for r, n in enumerate(ns):
        part = im.crop((0, cuts[r], w, cuts[r + 1]))
        if dummy: part = no_dummy(part)
        tmp = f'/tmp/_st_{os.getpid()}.png'; part.save(tmp); fr = figures(tmp)
        while len(fr) < n: fr = split_widest(fr)
        if len(fr) > n: print('ATTENZIONE', path, r, len(fr), n); fr = sorted(sorted(fr, key=lambda f: -f['area'])[:n], key=lambda f: 0)
        if dummy: fr = [solid(f) for f in fr]
        out.append(fr)
    return out
BOARDS = {'pu': (P[0], [3, 4], (0, 0)), 'ca': (P[1], [4, 4], (0, 0)), 'pa': (P[2], [3, 4], (0, 2)),
          'co': (P[3], [3, 4], None), 'ri': (P[4], [3, 4], (0, 2)), 'te': (P[5], [6, 6], (0, 0))}
R = {k: rows_of(f, ns, GRAB and k == 'te') for k, (f, ns, g) in BOARDS.items()}
TARGET = 252 * SUP
K = {k: TARGET / R[k][g[0]][g[1]]['h'] for k, (f, ns, g) in BOARDS.items() if g}
K['co'] = K['pu']; K['ri'] = K['pu'] * R['pu'][0][0]['h'] / R['pu'][0][0]['h']
print({k: round(v, 3) for k, v in K.items()})
row = lambda k, r: [(k, r, i) for i in range(len(R[k][r]))]
G0, G1, G2, G3 = ('pu', 0, 0), ('pu', 0, 2), ('ca', 0, 0), ('ca', 0, 3)
ARMUP, WIDE, CROUCH, KNEE = ('ri', 1, 0), ('ri', 1, 1), ('pa', 1, 0), ('ri', 0, 1)
SETS = {'idle': [G0, G1, G2, G3], 'walk': [G0, G3, G1, ('pu', 1, 3)], 'walkB': [('pu', 1, 3), G1, G3, G0],
 'LP': row('pu', 0), 'HP': row('pu', 1), 'LK': row('ca', 0), 'HK': row('ca', 1),
 'jump': [('ca', 0, 1), ('ca', 1, 0), ('ca', 1, 0), ('ca', 0, 1)], 'crouch': [CROUCH, CROUCH, CROUCH, CROUCH],
 'hit': row('co', 0), 'fall': row('co', 1), 'rise': row('ri', 0), 'win': row('ri', 1), 'taunt': [('ri', 1, 3), ('ri', 1, 2), ('ri', 1, 3)],
 'block': row('pa', 0), 'parry': row('pa', 0), 'upper': row('pa', 1), 'drive': row('pa', 1), 'special': row('pa', 1),
 'fireball': row('pa', 1), 'super': row('pa', 1), 'throw': row('te', 0), 'tA': row('te', 0), 'tB': row('te', 1),
 # beach volley: pose di lotta che somigliano ai gesti del volley
 'vbA': [G0, ('pa', 0, 0), ARMUP, G1], 'vbB': [ARMUP, ('pu', 1, 1), ('pu', 1, 2), ('pu', 1, 3)], 'vbC': row('ri', 1),
 'vbD': [G0, G1, ('pa', 1, 1), CROUCH], 'vbE': [G3, ('pu', 1, 1), ('pu', 1, 0), ('ca', 1, 0)],
 'vbF': [('ca', 0, 1), ARMUP, ARMUP, CROUCH], 'vbS': [ARMUP, ('pa', 1, 1), ('pa', 1, 2), ('pa', 1, 3)], 'vbX': row('pa', 1),
 'vbG': [G0, ARMUP, ARMUP, WIDE, WIDE, ARMUP, G1, G0], 'vbM': [G0, CROUCH, ARMUP, ARMUP, WIDE, WIDE, ARMUP, G0],
 'vbP': [G0, CROUCH, CROUCH, KNEE, KNEE, CROUCH, CROUCH, G0]}
if len(sys.argv) > 9 and sys.argv[9] == 'palmi':   # Dante: le mani aperte in alto per il muro
    SETS['vbM'] = [G0, CROUCH, ('te', 1, 1), ('te', 1, 2), ('te', 1, 2), ('te', 1, 1), ('te', 1, 2), G0]
    SETS['vbG'] = [G0, ('te', 1, 1), ('te', 1, 2), ('te', 1, 2), ('te', 1, 3), ARMUP, G1, G0]
ACT = {'LP': 1, 'HP': 2, 'LK': 2, 'HK': 2, 'upper': 2, 'fireball': 2, 'special': 2, 'drive': 2}
cdir = f'{ROOT}/assets/chars/{CID}'; out = f'{cdir}/anim'; os.makedirs(out, exist_ok=True)
for g in glob.glob(out + '/*'): os.remove(g)
anim = {}; k0 = round(1 / SUP, 4); cache = {}
for s, lst in SETS.items():
    anim[s] = []
    for j, key in enumerate(lst):
        if key not in cache:
            k, r, i = key; im = R[k][r][i]['img']; sc = K[k]
            im2 = im.resize((max(1, round(im.width * sc)), max(1, round(im.height * sc))), Image.LANCZOS)
            a = im2.getchannel('A'); rgb = im2.convert('RGB').filter(ImageFilter.UnsharpMask(1.4, 75, 2)); im2 = rgb.convert('RGBA'); im2.putalpha(a)
            cache[key] = im2
        im2 = cache[key]; im2.save(f'{out}/{s}_{j}.webp', lossless=True)
        d = {'a': round(anchor(im2), 4), 'k': k0}
        if ACT.get(s) == j: d['x'] = 1
        anim[s].append(d)
g0 = Image.open(f'{out}/idle_0.webp'); base = g0.resize((g0.width // SUP, g0.height // SUP), Image.LANCZOS)
for i in range(24): base.save(f'{cdir}/{i}.webp', quality=86)
if len(sys.argv) > 13:
    x0, y0, L = map(int, sys.argv[11:14]); Image.open(sys.argv[10]).convert('RGB').crop((x0, y0, x0 + L, y0 + L)).resize((400, 400), Image.LANCZOS).save(f'{cdir}/portrait.webp', quality=88)
p = f'{ROOT}/js/data.js'; src = open(p, encoding='utf8').read()
st = src.index('const ANIM=') + len('const ANIM='); en = src.index('};', st) + 1
cur = json.loads(src[st:en]); cur[CID] = anim
src = src[:st] + json.dumps(cur, separators=(',', ':')) + src[en:]
open(p, 'w', encoding='utf8').write(src); print('ok', CID, len(anim))
# anteprima
th = 200; ims = [cache[k] for k in cache]; W = sum(i.width * th // i.height + 8 for i in ims[:20]) + 8
c = Image.new('RGB', (min(W, 4000), th * 2 + 30), (40, 40, 60)); x = 8; y = 8
for im in ims:
    t = im.resize((max(1, im.width * th // TARGET), max(1, im.height * th // TARGET)))
    if x + t.width > 4000: x = 8; y += th + 10
    if y + t.height > c.height: break
    c.paste(t, (x, y + th - t.height), t); x += t.width + 8
c.save(f'/tmp/prev_{CID}.jpg', quality=80)
