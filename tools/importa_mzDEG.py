"""MEZZANOTTE tavole D (accucciato), E (salto e colpi in aria), G (colpito, schivata, KO): uso python3 tools/importa_mzDEG.py <cartella con D/ E/ G/>
Uso: python3 tools/importa_mzDEG.py <cartella> [id...]"""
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
  ('D', [8, 8, 8], (0, 0), [('crouch', [(0, 2), (0, 4), (0, 5), (0, 6), (0, 7)], None), ('cLK', R8(1), 3), ('cHK', R8(2), 3)]),
  ('E', [8, 6, 6], (0, 7), [('jump', [(0, 0), (0, 1), (0, 2), (0, 3), (0, 4), (0, 6)], None), ('jP', R6(1), 3), ('jK', R6(2), 3)]),
  ('G', [6, 6, 6, 6], (0, 5), [('hitH', R6(0), None), ('hitB', R6(1), None), ('dodge', R6(2), None),
                              ('koA', [(3, 0), (3, 1), (3, 1), (3, 2), (3, 2), (3, 3)], None),
                              ('koB', [(3, 3), (3, 3), (3, 4), (3, 4), (3, 5), (3, 5)], None)]),
]  # i disegni fermi (0.webp) sono alti 700: k porta la guardia animata alla stessa altezza
only = sys.argv[2:] or list(F)
p = f'{ROOT}/js/data.js'; src = open(p, encoding='utf8').read()
st = src.index('const ANIM=') + 11; en = src.index('};', st) + 1; cur = json.loads(src[st:en])
prev = []
for base in only:
  for form, cid in (('giorno', base), ('notte', base + '_n')):
    out = f'{ROOT}/assets/chars/{cid}/anim'; os.makedirs(out, exist_ok=True)
    for L, counts, ref, sets in JOBS:
      B = rows_of(f'{D}{L}/' + F[base] + f'_{L}_{form}.png', counts)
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
src = src[:st] + json.dumps(cur, separators=(',', ':')) + src[en:]; open(p, 'w', encoding='utf8').write(src)
th = 90; c = Image.new('RGB', (2400, 2400), (40, 40, 60)); x, y = 4, 4
for im in prev:
    t = im.resize((max(1, im.width * th // 504), max(1, im.height * th // 504)))
    if x + t.width > 2400: x = 4; y += th + 8
    c.paste(t, (x, y + th - t.height), t); x += t.width + 4
c.save('/tmp/mzDEG.jpg', quality=75)
