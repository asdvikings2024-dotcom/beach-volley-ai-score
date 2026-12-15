"""Tavole mostri M (2x4) -> assets/spirits/{id}_m.webp (striscia di 8 pose, base allineata). Uso: importa_mostri_M.py <cartella> [id...]"""
import sys, os
import numpy as np
from PIL import Image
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
H0 = 520  # altezza della posa "in piedi che ruggisce" (posa 2)
prev = []
for cid in (sys.argv[2:] or list(F)):
    R = rows_of(D + F[cid] + '_M.png', [4, 4]); fr = R[0] + R[1]
    sc = H0 / fr[1]['h']
    ims = [f['img'].resize((max(1, round(f['img'].width * sc)), max(1, round(f['img'].height * sc))), Image.LANCZOS) for f in fr]
    cw = max(i.width for i in ims) + 8; ch = max(i.height for i in ims) + 4
    S = Image.new('RGBA', (cw * 4, ch * 2), (0, 0, 0, 0))
    for j, im in enumerate(ims):
        a = np.asarray(im.getchannel('A')).astype(float); cols = a.sum(0); cx = (cols * np.arange(len(cols))).sum() / max(1, cols.sum())
        S.paste(im, (int((j % 4) * cw + cw / 2 - cx), (j // 4) * ch + ch - im.height), im)
    S.save(f'{ROOT}/assets/spirits/{cid}_m.webp', quality=88, method=6); prev.append(S)
    print(cid, S.size, round(sc, 3), flush=True)
c = Image.new('RGB', (1800, 160 * len(prev)), (50, 50, 70))
for i, S in enumerate(prev):
    t = S.copy(); t.thumbnail((1800, 156)); c.paste(t, (0, i * 160), t)
c.save('/tmp/mostriM.jpg', quality=75)
