"""Aggiunge le tavole extra (camminata, salti/muro, bagher/alzata, battuta/schiacciata) a un atleta gia' importato.
Uso: python3 tools/importa_atleta3.py <id> pugni camminata salti bagher volley"""
import sys, os, json, glob
import numpy as np
from PIL import Image, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from importa_personaggio import figures, SUP, ROOT
from importa_extra import split_widest, anchor
from importa_lotta import cutout
src_ = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'importa_atleta2.py')).read()
exec(src_[src_.index('def holes'):src_.index('BOARDS =')])
CID = sys.argv[1]; P = sys.argv[2:7]
R = {k: rows_of(f, ns) for k, f, ns in zip(('pu', 'wk', 'sb', 'bg', 'va'), P, ([3, 4], [4, 4], [4, 4], [4, 4], [4, 4]))}
TARGET = 252 * SUP; Kp = TARGET / R['pu'][0][0]['h']
K = {'pu': Kp, 'wk': Kp, 'sb': Kp, 'bg': Kp}
K['va'] = Kp * R['sb'][1][2]['h'] / R['va'][0][1]['h'] * .97
print({k: round(v, 3) for k, v in K.items()}, 'wk/pu', round(R['wk'][0][3]['h'] / R['pu'][0][0]['h'], 3))
f = lambda k, r, i: (k, r, i); row = lambda k, r: [(k, r, i) for i in range(4)]
SB, VA, BG = lambda r, i: ('sb', r, i), lambda r, i: ('va', r, i), lambda r, i: ('bg', r, i)
SETS = {'walk': row('wk', 0), 'walkB': row('wk', 1), 'jump': [SB(0, 0), SB(0, 1), SB(0, 2), SB(0, 1)], 'crouch': [SB(0, 0)] * 4,
 'vbA': [VA(0, 0), BG(0, 0), VA(0, 1), BG(0, 3)], 'vbB': [VA(0, 0), VA(0, 1), VA(0, 1), VA(0, 0)],
 'vbD': [BG(0, 0), VA(1, 0), VA(1, 0), BG(0, 1)], 'vbE': [('wk', 0, 1), ('wk', 0, 2), SB(0, 0), VA(0, 2)],
 'vbF': [VA(0, 3), VA(0, 2), VA(0, 3), SB(0, 3)], 'vbS': [VA(0, 2), VA(0, 2), VA(0, 3), VA(0, 3)], 'vbX': [VA(0, 2), VA(0, 2), VA(0, 3), SB(0, 3)],
 'vbG': [BG(1, 0)] * 4 + [BG(1, 1), BG(1, 2), BG(1, 3), BG(1, 3)],
 'vbM': [SB(1, 0)] * 3 + [SB(1, 3), SB(1, 1), SB(1, 1), SB(1, 2), SB(1, 3)],
 'vbP': [BG(0, 0), BG(0, 0), BG(0, 1), BG(0, 2), BG(0, 3), BG(0, 3), BG(0, 2), BG(0, 0)],
 'vbL': [VA(1, 0), VA(1, 1), VA(1, 2), VA(1, 3)]}
out = f'{ROOT}/assets/chars/{CID}/anim'; p = f'{ROOT}/js/data.js'; src = open(p, encoding='utf8').read()
st = src.index('const ANIM=') + 11; en = src.index('};', st) + 1; cur = json.loads(src[st:en]); k0 = round(1 / SUP, 4); cache = {}
for s, lst in SETS.items():
    for g in glob.glob(f'{out}/{s}_*.webp'): os.remove(g)
    cur[CID][s] = []
    for j, key in enumerate(lst):
        if key not in cache:
            k, r, i = key; im = R[k][r][i]['img']; sc = K[k]
            im2 = im.resize((max(1, round(im.width * sc)), max(1, round(im.height * sc))), Image.LANCZOS)
            a = im2.getchannel('A'); rgb = im2.convert('RGB').filter(ImageFilter.UnsharpMask(1.4, 75, 2)); im2 = rgb.convert('RGBA'); im2.putalpha(a); cache[key] = im2
        cache[key].save(f'{out}/{s}_{j}.webp', lossless=True); cur[CID][s].append({'a': round(anchor(cache[key]), 4), 'k': k0})
src = src[:st] + json.dumps(cur, separators=(',', ':')) + src[en:]; open(p, 'w', encoding='utf8').write(src); print('ok', CID)
th = 160; ims = list(cache.values()); c = Image.new('RGB', (3000, th * 3 + 40), (40, 40, 60)); x, y = 8, 8
for im in ims:
    t = im.resize((max(1, im.width * th // TARGET), max(1, im.height * th // TARGET)))
    if x + t.width > 3000: x = 8; y += int(th * 1.3)
    c.paste(t, (x, y + int(th * 1.2) - t.height), t); x += t.width + 8
c.save(f'/tmp/prev3_{CID}.jpg', quality=80)
