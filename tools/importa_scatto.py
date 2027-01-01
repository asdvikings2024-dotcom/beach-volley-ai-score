"""Tavole 'scatto e recupero' (2 righe da 4): riga 1 -> set 'dash', riga 2 -> set 'roll'.
Scala: la prima posa (guardia) alta come la guardia del gioco. Uso: python3 tools/importa_scatto.py <cartella> [id...]"""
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
F = {'re': 'Scatto e recupero del Re-7', 'ironhand': 'Iron Hand_ scatto e recupero-6', 'showbird': 'Showbird con paraginocchi uniformi-23',
     'mamba': 'Scatto e recupero di Mamba-4', 'fonzie': 'Scatto e recupero di Fonzie-3', 'pask': 'Scatto e recupero di Il Dj-2',
     'presidente': 'Scatto e recupero di Il Presidente-1', 'cris': 'Cris in otto pose con ginocchiere nere-22', 'blueace': 'Otto pose di scatto e recupero-13',
     'stallion': 'Scatto e recupero in otto pose-14', 'marco': 'Scatto e recupero di Marco-18', 'matteo': 'Matteo in scatto e recupero-17',
     'dante': 'Scatto e recupero di Dante-16', 'coach': 'Scatto e recupero del Coach-15', 'mirko': 'Mirko_ scatto e recupero in otto pose-12',
     'principe': 'Il Principe_ scatto e recupero-11', 'bagheer': 'Il Bagheer_ scatto e recupero-10', 'titanico': 'Titanico_ scatto e recupero-9'}
only = sys.argv[2:] or list(F)
p = f'{ROOT}/js/data.js'; src = open(p, encoding='utf8').read()
st = src.index('const ANIM=') + 11; en = src.index('};', st) + 1; cur = json.loads(src[st:en])
prev = []
for cid in only:
    R = rows_of(D + F[cid] + '.png', [4, 4]); out = f'{ROOT}/assets/chars/{cid}/anim'
    ref = Image.open(f'{out}/idle_0.webp').height; k = cur[cid]['idle'][0]['k']; sc = ref / R[0][0]['h']
    for s, fr in zip(('dash', 'roll'), R):
        for g in glob.glob(f'{out}/{s}_*.webp'): os.remove(g)
        cur[cid][s] = []
        for j, f in enumerate(fr):
            im = f['img']; im2 = im.resize((max(1, round(im.width * sc)), max(1, round(im.height * sc))), Image.LANCZOS)
            a = im2.getchannel('A'); rgb = im2.convert('RGB').filter(ImageFilter.UnsharpMask(1.4, 75, 2)); im2 = rgb.convert('RGBA'); im2.putalpha(a)
            im2.save(f'{out}/{s}_{j}.webp', lossless=True); cur[cid][s].append({'a': round(anchor(im2), 4), 'k': k}); prev.append(im2)
    print(cid, 'ok', [len(r) for r in R], round(sc, 3))
src = src[:st] + json.dumps(cur, separators=(',', ':')) + src[en:]; open(p, 'w', encoding='utf8').write(src)
th = 90; c = Image.new('RGB', (2400, 1400), (40, 40, 60)); x, y = 4, 4
for im in prev:
    t = im.resize((max(1, im.width * th // 504), max(1, im.height * th // 504)))
    if x + t.width > 2400: x = 4; y += th + 8
    c.paste(t, (x, y + th - t.height), t); x += t.width + 4
c.save('/tmp/scatto.jpg', quality=75)
