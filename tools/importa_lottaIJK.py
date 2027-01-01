"""Tavole lotta I/J/K: I camminata avanti e indietro (walk 8, walkB 8), J calci bassi (cLK 6, cHK 6), K colpito/KO (koA 6, koB 6).
Uso: python3 tools/importa_lottaDEF.py <cartella> [id...]"""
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
F = {'blueace': 'Blue_Ace', 'cris': 'Cris', 'dante': 'Dante', 'fonzie': 'Fonzie', 'bagheer': 'Il_Bagheer', 'coach': 'Il_Coach', 'pask': 'Il_Dj',
     'presidente': 'Il_Presidente', 'principe': 'Il_Principe', 're': 'Il_Re', 'ironhand': 'Iron_Hand', 'stallion': 'Italian_Stallion',
     'mamba': 'Mamba', 'marco': 'Marco', 'matteo': 'Matteo', 'mirko': 'Mirko', 'showbird': 'Showbird', 'titanico': 'Titanico'}
only = sys.argv[2:] or list(F)
p = f'{ROOT}/js/data.js'; src = open(p, encoding='utf8').read()
st = src.index('const ANIM=') + 11; en = src.index('};', st) + 1; cur = json.loads(src[st:en])
prev = []
for cid in only:
    out = f'{ROOT}/assets/chars/{cid}/anim'
    ref = Image.open(f'{out}/idle_0.webp').height if not os.path.exists(f'{out}/.ref_h') else int(open(f'{out}/.ref_h').read())
    open(f'{out}/.ref_h', 'w').write(str(ref))   # altezza guardia originale: rilanciare non cambia la scala
    k = cur[cid]['idle'][0]['k']
    I = rows_of(D + F[cid] + '_I.png', [8, 8]); J = rows_of(D + F[cid] + '_J.png', [6, 6]); K = rows_of(D + F[cid] + '_K.png', [6, 6])
    gi = I[0][0]['h']; gk = K[1][5]['h']
    # altezza dell'accucciato VERO (pose 1-3, non la 0 che è a metà discesa), alla scala del gioco
    _cs = [Image.open(f'{out}/crouch_{i}.webp').height for i in (1, 2, 3) if os.path.exists(f'{out}/crouch_{i}.webp')]
    cr = sorted(_cs)[len(_cs)//2] if _cs else None
    gj = (J[0][0]['h'] * ref / cr) if cr else J[0][0]['h'] / .62   # accucciato: stessa altezza della posa accucciata attuale
    Dd = I; E = J; Ff = K; g0 = gi
    jobs = [('walk', I[0], gi), ('walkB', I[1], gi), ('cLK', J[0], gj), ('cHK', J[1], gj), ('koA', K[0], gk), ('koB', K[1], gk)]
    for s, fr, gh in jobs:
        sc = ref / gh
        for g in glob.glob(f'{out}/{s}_*.webp'): os.remove(g)
        cur[cid][s] = []
        for j, f in enumerate(fr):
            im = f['img']; im2 = im.resize((max(1, round(im.width * sc)), max(1, round(im.height * sc))), Image.LANCZOS)
            a = im2.getchannel('A'); rgb = im2.convert('RGB').filter(ImageFilter.UnsharpMask(1.4, 75, 2)); im2 = rgb.convert('RGBA'); im2.putalpha(a)
            im2.save(f'{out}/{s}_{j}.webp', lossless=True); fr_ = {'a': round(anchor(im2), 4), 'k': k}
            if j == 3 and s in ('cLK', 'cHK'): fr_['x'] = 1   # posa d'impatto
            cur[cid][s].append(fr_); prev.append(im2)
    print(cid, 'ok', round(ref / g0, 3), [len(r) for r in Dd + E + Ff], flush=True)
src = src[:st] + json.dumps(cur, separators=(',', ':')) + src[en:]; open(p, 'w', encoding='utf8').write(src)
th = 90; c = Image.new('RGB', (2400, 2400), (40, 40, 60)); x, y = 4, 4
for im in prev:
    t = im.resize((max(1, im.width * th // 504), max(1, im.height * th // 504)))
    if x + t.width > 2400: x = 4; y += th + 8
    c.paste(t, (x, y + th - t.height), t); x += t.width + 4
c.save('/tmp/lottaIJK.jpg', quality=75)
