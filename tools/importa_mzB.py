"""MEZZANOTTE tavole B (giorno e notte): guardia che respira (idle 8), camminata avanti (walk 8), indietro (walkB 8).
Uso: python3 tools/importa_mzB.py <cartella> [id...]"""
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
KK = round(700 / REF, 4)  # i disegni fermi (0.webp) sono alti 700: k porta la guardia animata alla stessa altezza
only = sys.argv[2:] or list(F)
p = f'{ROOT}/js/data.js'; src = open(p, encoding='utf8').read()
st = src.index('const ANIM=') + 11; en = src.index('};', st) + 1; cur = json.loads(src[st:en])
prev = []
for base in only:
  for form, cid in (('giorno', base), ('notte', base + '_n')):
    out = f'{ROOT}/assets/chars/{cid}/anim'; os.makedirs(out, exist_ok=True)
    B = rows_of(D + F[base] + f'_B_{form}.png', [8, 8, 8])
    gb = sorted(r[0]['h'] for r in B)[1]          # guardia (prima posa di ogni riga): mediana
    cur.setdefault(cid, {})
    for s, fr in (('idle', B[0]), ('walk', B[1]), ('walkB', B[2])):
        sc = REF / gb
        for g in glob.glob(f'{out}/{s}_*.webp'): os.remove(g)
        cur[cid][s] = []
        for j, f in enumerate(fr):
            im = f['img']; im2 = im.resize((max(1, round(im.width * sc)), max(1, round(im.height * sc))), Image.LANCZOS)
            a = im2.getchannel('A'); rgb = im2.convert('RGB').filter(ImageFilter.UnsharpMask(1.4, 75, 2)); im2 = rgb.convert('RGBA'); im2.putalpha(a)
            im2.save(f'{out}/{s}_{j}.webp', lossless=True)
            cur[cid][s].append({'a': round(anchor(im2), 4), 'k': KK}); prev.append(im2)
    print(cid, 'ok', round(REF / gb, 3), [len(r) for r in B], flush=True)
src = src[:st] + json.dumps(cur, separators=(',', ':')) + src[en:]; open(p, 'w', encoding='utf8').write(src)
th = 90; c = Image.new('RGB', (2400, 2400), (40, 40, 60)); x, y = 4, 4
for im in prev:
    t = im.resize((max(1, im.width * th // 504), max(1, im.height * th // 504)))
    if x + t.width > 2400: x = 4; y += th + 8
    c.paste(t, (x, y + th - t.height), t); x += t.width + 4
c.save('/tmp/mzB.jpg', quality=75)
