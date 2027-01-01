"""Importa le 12 tavole di animazione di un personaggio nel gioco.

Uso:  python3 tools/importa_personaggio.py <id_personaggio> <cartella_con_le_12_tavole>
Le tavole devono contenere le pose in fila, su sfondo trasparente, nell'ordine:
01 guardia, 02 camminata, 03 pugno leggero, 04 pugno forte, 05 calcio leggero,
06 calcio alto, 07 salto, 08 colpito, 09 caduta, 10 montante, 11 energia, 12 vittoria.
Il nome dei file conta solo per il numero iniziale (01..12); se i file non hanno
numero, vengono presi in ordine alfabetico.

Lo script: separa le figure, le porta alla scala delle pose base (altezza in
guardia uguale alla posa 0), calcola l'ancora orizzontale, salva i fotogrammi in
assets/chars/<id>/anim/ e aggiorna ANIM in js/data.js.
"""
import sys, os, re, json, glob
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SETS = ['idle', 'walk', 'LP', 'HP', 'LK', 'HK', 'jump', 'hit', 'fall', 'upper', 'fireball', 'win']
EXPECT = {'idle': 4, 'walk': 6, 'LP': 4, 'HP': 4, 'LK': 3, 'HK': [5, 6], 'jump': 4, 'hit': 3,
          'fall': 4, 'upper': 4, 'fireball': 4, 'win': 3}
# quale figura di ogni tavola è "in guardia" (serve per la scala); None = usa la superficie del corpo
GUARD = {'idle': 0, 'walk': 0, 'LP': 0, 'HP': -1, 'LK': -1, 'HK': 0, 'hit': -1, 'fireball': -1,
         'win': None, 'jump': None, 'upper': None, 'fall': None}
SUP = 2  # risoluzione doppia rispetto alle pose base


def figures(path):
    im = Image.open(path).convert('RGBA'); a = np.array(im)
    al = a[:, :, 3] > 40
    lab, n = ndimage.label(al, structure=np.ones((3, 3)))
    sizes = ndimage.sum(al, lab, range(1, n + 1)); objs = ndimage.find_objects(lab)
    thr = max(sizes) * 0.25
    big = sorted([i for i in range(n) if sizes[i] > thr], key=lambda i: objs[i][1].start)
    groups = [[i] for i in big]
    for i in range(n):  # pezzetti staccati (capelli, dita): alla figura più vicina
        if i in big or sizes[i] < 20: continue
        cx = (objs[i][1].start + objs[i][1].stop) / 2
        g = min(range(len(groups)), key=lambda g: min(abs(cx - (objs[j][1].start + objs[j][1].stop) / 2) for j in groups[g]))
        top = min(objs[j][0].start for j in groups[g]); bot = max(objs[j][0].stop for j in groups[g])
        if objs[i][0].stop < top - 25 or objs[i][0].start > bot - 4: continue  # pezzo lontano o sotto i piedi: appartiene ad altro
        groups[g].append(i)
    out = []
    for g in groups:
        m = np.isin(lab, [j + 1 for j in g]); ys, xs = np.nonzero(m)
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        b = a.copy(); b[~m] = 0
        out.append({'img': Image.fromarray(b[y0:y1, x0:x1]), 'h': int(y1 - y0), 'area': int(m.sum())})
    return out


def mark_active(cid, anim, outdir):
    """Segna con x=1 il fotogramma in cui il colpo è pieno."""
    for s in ['LP', 'HP', 'LK', 'HK', 'fireball', 'upper']:
        if s not in anim: continue
        dims = [Image.open(f'{outdir}/{s}_{i}.webp').size for i in range(len(anim[s]))]
        mh = min(d[1] for d in dims)
        if s == 'upper': vals = [d[1] for d in dims]
        elif s == 'HK': vals = [d[0] + 2 * (d[1] - mh) for d in dims]  # più esteso e più alto
        else: vals = [d[0] for d in dims]
        act = int(np.argmax(vals))
        for fr in anim[s]: fr.pop('x', None)
        anim[s][act]['x'] = 1


def main(cid, folder):
    files = sorted(glob.glob(os.path.join(folder, '*.png')) + glob.glob(os.path.join(folder, '*.webp')))
    numbered = {}
    for f in files:
        m = re.match(r'(\d{1,2})', os.path.basename(f))
        if m: numbered[int(m.group(1))] = f
    if numbered:
        missing = [SETS[i - 1] for i in range(1, 13) if i not in numbered]
        if missing: print('Tavole mancanti (resteranno le pose base):', missing)
        pairs = [(SETS[i - 1], numbered[i]) for i in range(1, 13) if i in numbered]
    else:
        if len(files) != 12: sys.exit(f'Servono 12 tavole numerate o 12 file in ordine, ne ho trovate {len(files)}')
        pairs = list(zip(SETS, files))
    if 'idle' not in dict(pairs): sys.exit('Serve almeno la tavola 01 (guardia) per la scala')
    base = np.array(Image.open(f'{ROOT}/assets/chars/{cid}/0.webp').convert('RGBA'))[:, :, 3] > 40
    ref_h = base.shape[0]
    data = {s: figures(f) for s, f in pairs}
    problems = []
    for s in data:
        e = EXPECT[s]; ok = len(data[s]) in (e if isinstance(e, list) else [e])
        if not ok: problems.append(f'{s}: trovate {len(data[s])} figure, attese {e}')
    if problems: print('ATTENZIONE:\n  ' + '\n  '.join(problems))
    k = {}
    def guard_index(frames):
        # la figura in guardia è quella (tra prima e ultima) più simile alla prima posa di guardia
        ref = data['idle'][0]; rr = ref['h'] / ref['img'].width
        cands = [0, len(frames) - 1]
        return min(cands, key=lambda i: abs(frames[i]['h'] / frames[i]['img'].width - rr) + abs(frames[i]['area'] / ref['area'] - 1))
    for s, gi in GUARD.items():
        if s not in data: continue
        if gi is not None:
            gi = 0 if s == 'idle' else guard_index(data[s])
            k[s] = ref_h / data[s][gi]['h']
            if s == 'hit' and gi == 0 and len(data[s]) > 1:  # la guardia va in fondo (ritorno)
                data[s] = data[s][1:] + data[s][:1]
    kidle = k['idle']; ga = data['idle'][0]['area']
    for s, gi in GUARD.items():
        if s not in data: continue
        if gi is None:
            areas = [fr['area'] for fr in data[s]]
            med = max(areas) if s == 'fall' else float(np.median(areas))
            k[s] = kidle * np.sqrt(ga / med)
    outdir = f'{ROOT}/assets/chars/{cid}/anim'; os.makedirs(outdir, exist_ok=True)
    for f in glob.glob(outdir + '/*'): os.remove(f)
    if 'fall' in data and len(data['fall']) >= 4:
        # la posa sdraiata (la più bassa e larga) va al terzo posto (a terra), quella dopo è la rialzata
        fr = data['fall']; ly = min(range(len(fr)), key=lambda i: fr[i]['h'] / fr[i]['img'].width)
        if ly != 2:
            lying = fr.pop(ly); fr.insert(2, lying)
    anim = {}
    for s in SETS:
        if s not in data: continue
        anim[s] = []
        for i, fr in enumerate(data[s]):
            im = fr['img']; sc = k[s] * SUP
            im2 = im.resize((max(1, round(im.width * sc)), max(1, round(im.height * sc))), Image.LANCZOS)
            m = np.array(im2)[:, :, 3] > 40; h, w = m.shape
            top = np.nonzero(m.any(axis=1))[0].min()
            head = np.nonzero(m[top:top + max(2, int(h * .2))])[1]; hips = np.nonzero(m[int(h * .48):int(h * .62)])[1]
            anc = float((np.median(head) + np.median(hips)) / 2 / w) if len(hips) and len(head) else 0.5
            if s == 'fall' and (i == 2 or (i == 1 and im.height < im.width * .75)): anc = 0.5
            im2.save(f'{outdir}/{s}_{i}.webp', quality=86)
            anim[s].append({'a': round(anc, 4), 'k': round(1 / SUP, 4)})
    mark_active(cid, anim, outdir)
    p = f'{ROOT}/js/data.js'; src = open(p, encoding='utf8').read()
    st = src.index('const ANIM=') + len('const ANIM='); en = src.index('};', st) + 1
    cur = json.loads(src[st:en]); cur[cid] = anim
    src = src[:st] + json.dumps(cur, separators=(',', ':')) + src[en:]
    open(p, 'w', encoding='utf8').write(src)
    print(f'{cid}: {sum(len(v) for v in anim.values())} pose importate', {s: len(v) for s, v in anim.items()})
    print('scale:', {s: round(v, 3) for s, v in k.items()})


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
