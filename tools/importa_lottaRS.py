"""Tavole R (pugno leggero LP 8, calcio basso cLK 8, spazzata cHK 8) e S (due speciali per personaggio, sp_<tipo> 8+8).
Uso: python3 tools/importa_lottaRS.py <cartella> [id...]"""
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
SPX = {'fonzie': ('fireball', 'rising'), 'pask': ('fireball', 'rising'), 'presidente': ('fireball', 'rush'), 'mamba': ('rush', 'rising'),
       'ironhand': ('rush', 'rising'), 'showbird': ('fireball', 'rising'), 'titanico': ('grab', 'rush'), 'cris': ('rush', 'fireball'),
       're': ('fireball', 'counter'), 'mirko': ('fireball', 'rush'), 'principe': ('rush', 'counter'), 'bagheer': ('rush', 'dive'),
       'coach': ('rush', 'grab'), 'blueace': ('fireball', 'rush'), 'stallion': ('fireball', 'rush'), 'marco': ('fireball', 'rush'),
       'matteo': ('fireball', 'rush'), 'dante': ('fireball', 'rush')}
p = f'{ROOT}/js/data.js'; src = open(p, encoding='utf8').read()
st = src.index('const ANIM=') + 11; en = src.index('};', st) + 1; cur = json.loads(src[st:en])
prev = []
for cid in only:
    out = f'{ROOT}/assets/chars/{cid}/anim'
    ref = Image.open(f'{out}/idle_0.webp').height if not os.path.exists(f'{out}/.ref_h') else int(open(f'{out}/.ref_h').read())
    open(f'{out}/.ref_h', 'w').write(str(ref))   # altezza guardia originale: rilanciare non cambia la scala
    k = cur[cid]['idle'][0]['k']
    R = rows_of(D + F[cid] + '_R.png', [8, 8, 8])
    S = rows_of(D + F[cid] + '_S.png', [8, 8])
    gr = (R[0][0]['h'] + R[0][-1]['h']) / 2            # guardia in piedi della riga del pugno: scala anche le righe accucciate
    gs = (S[0][-1]['h'] + S[1][-1]['h']) / 2           # ultima posa di ogni speciale = guardia
    t1, t2 = SPX[cid]; g0 = gr
    jobs = [('LP', R[0], gr), ('cLK', R[1], gr), ('cHK', R[2], gr), ('sp_' + t1, S[0], gs), ('sp_' + t2, S[1], gs)]
    HIT = {'LP': 3, 'cLK': 3, 'cHK': 3, 'sp_fireball': 4, 'sp_rising': 3, 'sp_rush': 4, 'sp_grab': 2, 'sp_counter': 4, 'sp_dive': 3}
    for s, fr, gh in jobs:
        sc = ref / gh
        for g in glob.glob(f'{out}/{s}_*.webp'): os.remove(g)
        cur[cid][s] = []
        for j, f in enumerate(fr):
            im = f['img']; im2 = im.resize((max(1, round(im.width * sc)), max(1, round(im.height * sc))), Image.LANCZOS)
            a = im2.getchannel('A'); rgb = im2.convert('RGB').filter(ImageFilter.UnsharpMask(1.4, 75, 2)); im2 = rgb.convert('RGBA'); im2.putalpha(a)
            im2.save(f'{out}/{s}_{j}.webp', lossless=True); fr_ = {'a': round(anchor(im2), 4), 'k': k}
            if j == HIT[s]: fr_['x'] = 1   # posa d'impatto
            cur[cid][s].append(fr_); prev.append(im2)
    print(cid, 'ok', round(ref / g0, 3), [len(r) for r in R + S], flush=True)
src = src[:st] + json.dumps(cur, separators=(',', ':')) + src[en:]; open(p, 'w', encoding='utf8').write(src)
th = 90; c = Image.new('RGB', (2400, 2400), (40, 40, 60)); x, y = 4, 4
for im in prev:
    t = im.resize((max(1, im.width * th // 504), max(1, im.height * th // 504)))
    if x + t.width > 2400: x = 4; y += th + 8
    c.paste(t, (x, y + th - t.height), t); x += t.width + 4
c.save('/tmp/lottaRS.jpg', quality=75)
