"""Importa le tavole extra di un personaggio:
  07_Accovacciato_Parata  riga 1 = crouch (4 pose), riga 2 = block (3 pose)
  08_Presa_Super          riga 1 = throw  (4 pose), riga 2 = super (4 pose)
Aggiunge le pose ad ANIM senza toccare quelle già importate.
Uso: python3 tools/importa_extra.py <id> <cartella>   poi: python3 tools/crea_atlanti.py"""
import sys, os, glob, json, re
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from importa_personaggio import figures, ROOT, SUP

ROWS = {7: ('crouch', 'block'), 8: ('throw', 'super'), 9: ('special', 'taunt'), 10: ('vbA', 'vbB'), 11: ('vbC', 'vbD'), 12: ('vbE', 'vbF')}
EXPECT = {'crouch': 4, 'block': 3, 'throw': 4, 'super': 4, 'special': 4, 'taunt': 3, 'vbA': 4, 'vbB': 4, 'vbC': 4, 'vbD': 4, 'vbE': 4, 'vbF': 4}


def split_widest(frames):
    """Due figure attaccate (aura, mantello): taglio la più larga dove c'è meno colore."""
    i = max(range(len(frames)), key=lambda k: frames[k]['img'].width / max(1, frames[k]['h']))
    im = frames[i]['img']; a = np.array(im)[:, :, 3] > 40; w = a.shape[1]
    col = a.sum(0); lo, hi = int(w * .3), int(w * .7); cut = lo + int(np.argmin(col[lo:hi]))
    out = []
    for x0, x1 in ((0, cut), (cut, w)):
        part = im.crop((x0, 0, x1, im.height)); m = np.array(part)[:, :, 3] > 40
        ys, xs = np.nonzero(m)
        part = part.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
        out.append({'img': part, 'h': part.height, 'area': int(m.sum())})
    return frames[:i] + out + frames[i + 1:]


def anchor(im2):
    m = np.array(im2)[:, :, 3] > 40; h, w = m.shape
    top = np.nonzero(m.any(axis=1))[0].min()
    head = np.nonzero(m[top:top + max(2, int(h * .2))])[1]; hips = np.nonzero(m[int(h * .48):int(h * .62)])[1]
    return float((np.median(head) + np.median(hips)) / 2 / w) if len(hips) and len(head) else 0.5


def main(cid, folder):
    boards = {}
    for f in glob.glob(os.path.join(folder, '*.png')) + glob.glob(os.path.join(folder, '*.webp')):
        m = re.match(r'0?(\d+)', os.path.basename(f))
        if m and int(m.group(1)) in ROWS: boards[int(m.group(1))] = f
    if not boards: sys.exit('Servono le tavole 07 e/o 08')
    ref_h = Image.open(f'{ROOT}/assets/chars/{cid}/0.webp').height
    data = {}
    for n, f in sorted(boards.items()):
        im = Image.open(f).convert('RGBA'); w, h = im.size
        for r, s in enumerate(ROWS[n]):
            tmp = f'/tmp/_kotc_{cid}_{s}.png'; im.crop((0, r * h // 2, w, (r + 1) * h // 2)).save(tmp)
            fr = figures(tmp)
            while len(fr) < EXPECT[s]: fr = split_widest(fr)
            if len(fr) > EXPECT[s]: print(f'ATTENZIONE {cid} {s}: {len(fr)} figure, attese {EXPECT[s]}')
            data[s] = fr
    # scala: la prima posa di accovacciato/parata/presa è (quasi) in piedi; la super usa la scala della presa
    k = {}
    if 'crouch' in data: k['crouch'] = ref_h / (data['crouch'][0]['h'] / .97)
    if 'block' in data: k['block'] = ref_h / data['block'][0]['h']
    if 'throw' in data: k['throw'] = ref_h / data['throw'][0]['h']
    if 'super' in data: k['super'] = k.get('throw') or ref_h / (data['super'][3]['h'] * .92)
    if 'special' in data:
        k['special'] = k['taunt'] = ref_h / (sorted(fr['h'] for fr in data['special'] + data['taunt'])[-2] * .97) * float(os.environ.get('KMUL', 1))
    if 'vbB' in data:
        k['vbA'] = k['vbB'] = ref_h / (data['vbB'][0]['h'] * .9) * float(os.environ.get('KMUL', 1))
    if 'vbC' in data:
        k['vbC'] = k['vbD'] = ref_h / data['vbC'][0]['h'] * float(os.environ.get('KMUL', 1))
    if 'vbE' in data:
        k['vbE'] = k['vbF'] = ref_h / (data['vbE'][0]['h'] / .96) * float(os.environ.get('KMUL', 1))
    outdir = f'{ROOT}/assets/chars/{cid}/anim'; os.makedirs(outdir, exist_ok=True)
    p = f'{ROOT}/js/data.js'; src = open(p, encoding='utf8').read()
    st = src.index('const ANIM=') + len('const ANIM='); en = src.index('};', st) + 1
    cur = json.loads(src[st:en]); anim = cur.setdefault(cid, {})
    for s, frames in data.items():
        for f in glob.glob(f'{outdir}/{s}_*.webp'): os.remove(f)
        anim[s] = []
        for i, fr in enumerate(frames):
            im = fr['img']; sc = k[s] * SUP
            im2 = im.resize((max(1, round(im.width * sc)), max(1, round(im.height * sc))), Image.LANCZOS)
            im2.save(f'{outdir}/{s}_{i}.webp', quality=86)
            anim[s].append({'a': round(anchor(im2), 4), 'k': round(1 / SUP, 4)})
            if s == 'special' and i == 2: anim[s][-1]['x'] = 1
    src = src[:st] + json.dumps(cur, separators=(',', ':')) + src[en:]
    open(p, 'w', encoding='utf8').write(src)
    print(cid, {s: len(v) for s, v in data.items()}, 'scale', {s: round(v, 3) for s, v in k.items()})


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
