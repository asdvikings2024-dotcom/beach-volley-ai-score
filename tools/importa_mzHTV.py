"""MEZZANOTTE tavole H (super e presa), V (entrata, vittoria, sconfitta), T (trasformazione giorno→notte).
Uso: python3 tools/importa_mzHTV.py <cartella con i png> [id...]"""
import sys, os, json, glob
import numpy as np
from PIL import Image, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from importa_personaggio import figures, ROOT
from importa_extra import split_widest, anchor
from importa_lotta import cutout
s_ = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'importa_atleta2.py')).read()
exec(s_[s_.index('def holes'):s_.index('BOARDS =')])
D = sys.argv[1].rstrip('/') + '/'
F = {'muna':'MUNA','jana':'JANA','la_befa':'LA_BEFA','ork':'ORK','morgana':'MORGANA','taras':'TARAS','lupo':'LUPO','dama':'DAMA'}
REF = 560                 # altezza della guardia nei fotogrammi
KK = round(700 / REF, 4)
R8 = lambda r: [(r, i) for i in range(8)]
R6 = lambda r: [(r, i) for i in range(6)]
JOBS = [
  ('H', [8, 8], (1, 7), [('super', R8(0), 4), ('throw', R8(1), None)]),
  ('V', [6, 6, 6], (0, 5), [('intro', [(0, i) for i in (0, 1, 2, 3, 4, 5, 5, 5)], None),
                            ('win', [(1, 0), (1, 2), (1, 4), (1, 5)], None),
                            ('win2', [(1, i) for i in (0, 1, 2, 3, 4, 5, 5, 5)], None),
                            ('lose', R6(2), None)]),
]  # i disegni fermi (0.webp) sono alti 700: k porta la guardia animata alla stessa altezza
only = sys.argv[2:] or list(F)
p = f'{ROOT}/js/data.js'; src = open(p, encoding='utf8').read()
st = src.index('const ANIM=') + 11; en = src.index('};', st) + 1; cur = json.loads(src[st:en])
prev = []
for base in only:
  for form, cid in (('giorno', base), ('notte', base + '_n')):
    out = f'{ROOT}/assets/chars/{cid}/anim'; os.makedirs(out, exist_ok=True)
    for L, counts, ref, sets in JOBS:
      B = rows_of(f'{D}' + F[base] + f'_{L}_{form}.png', counts)
      gb = B[ref[0]][ref[1]]['h']
      cur.setdefault(cid, {})
      sc = REF / gb
      for s, frames, hit in sets:
        for g in glob.glob(f'{out}/{s}_*.webp'): os.remove(g)
        cur[cid][s] = []
        for j, (r, i) in enumerate(frames):
            im = B[r][i]['img']; im2 = im.resize((max(1, round(im.width * sc)), max(1, round(im.height * sc))), Image.LANCZOS)
            a = im2.getchannel('A'); rgb = im2.convert('RGB').filter(ImageFilter.UnsharpMask(1.4, 75, 2)); im2 = rgb.convert('RGBA'); im2.putalpha(a)
            im2.save(f'{out}/{s}_{j}.webp', lossless=True)
            fr_ = {'a': round(anchor(im2), 4), 'k': KK}
            if hit is not None and j == hit: fr_['x'] = 1
            cur[cid][s].append(fr_); prev.append(im2)
      print(cid, L, round(sc, 3), [len(r) for r in B], flush=True)
  if 'T' in os.environ.get('MZ_SKIP', ''): continue
  B = rows_of(f'{D}' + F[base] + '_T.png', [8])
  out = f'{ROOT}/assets/chars/{base}/anim'
  s0 = REF / B[0][0]['h']; s7 = REF / B[0][7]['h']
  for g in glob.glob(f'{out}/trans_*.webp'): os.remove(g)
  cur[base]['trans'] = []
  for j in range(8):
      sc = s0 + (s7 - s0) * j / 7
      im = B[0][j]['img']; im2 = im.resize((max(1, round(im.width * sc)), max(1, round(im.height * sc))), Image.LANCZOS)
      a = im2.getchannel('A'); rgb = im2.convert('RGB').filter(ImageFilter.UnsharpMask(1.4, 75, 2)); im2 = rgb.convert('RGBA'); im2.putalpha(a)
      im2.save(f'{out}/trans_{j}.webp', lossless=True)
      cur[base]['trans'].append({'a': round(anchor(im2), 4), 'k': KK}); prev.append(im2)
  print(base, 'T', round(s0, 3), round(s7, 3), flush=True)
src = src[:st] + json.dumps(cur, separators=(',', ':')) + src[en:]; open(p, 'w', encoding='utf8').write(src)
th = 90; c = Image.new('RGB', (2400, 2400), (40, 40, 60)); x, y = 4, 4
for im in prev:
    t = im.resize((max(1, im.width * th // 504), max(1, im.height * th // 504)))
    if x + t.width > 2400: x = 4; y += th + 8
    c.paste(t, (x, y + th - t.height), t); x += t.width + 4
c.save('/tmp/mzHTV.jpg', quality=75)
