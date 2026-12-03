"""Importa le tavole di lotta (pugni, calci, colpito/caduta, rialzata/vittoria, drive) per tutti i personaggi.
Le tavole hanno sfondo bianco: lo tolgo riempiendo dai bordi (le magliette bianche restano, chiuse dal contorno).
Uso: python3 tools/importa_lotta.py <cartella_tavole> [solo_stampa]"""
import sys, os, json, glob
import numpy as np
from PIL import Image
from scipy import ndimage
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from importa_personaggio import figures, ROOT, SUP
from importa_extra import split_widest, anchor

# tavola: (riga1, n1, riga2, n2)
KIND = {'P': ('LP', 3, 'HP', 4), 'K': ('LK', 3, 'HK', 4), 'H': ('hit', 3, 'fall', 4), 'R': ('rise', 3, 'win', 4), 'D': ('parry', 3, 'drive', 4)}
ACT = {'LP': 1, 'HP': 2, 'LK': 1, 'HK': 1, 'drive': 2}

def cutout(path):
    im = Image.open(path).convert('RGBA'); a = np.array(im).astype(np.int16)
    if (a[:, :, 3] < 200).mean() > .05:   # già trasparente
        return Image.fromarray(a.astype(np.uint8))
    rgb = a[:, :, :3]; dist = (255 - rgb).max(2)
    near = dist < 34
    lab, n = ndimage.label(near)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(edge))
    # bordo morbido: pixel di figura vicini allo sfondo e chiari diventano semitrasparenti
    ring = ndimage.binary_dilation(bg, iterations=2) & ~bg
    alpha = np.where(bg, 0, 255).astype(np.float32)
    soft = np.clip((dist - 10) / 70, 0, 1) * 255
    alpha[ring] = np.minimum(alpha[ring], soft[ring])
    a[:, :, 3] = alpha.astype(np.int16)
    return Image.fromarray(a.astype(np.uint8))

def rows(path):
    im = cutout(path); w, h = im.size; out = []
    for r in range(2):
        tmp = f'/tmp/_lotta_{os.getpid()}_{r}.png'; im.crop((0, r * h // 2, w, (r + 1) * h // 2)).save(tmp)
        out.append(figures(tmp))
    return out

MAP = {'coach': (56, 51, 13, 38, 0), 'bagheer': (1, 55, 68, 81, 12), 'cris': (48, 40, 4, 3, 77), 'presidente': (60, 50, 5, 46, 53),
       'mamba': (27, 6, 26, 63, 28), 'showbird': (66, 45, 70, 67, 7), 'principe': (57, 18, 8, 86, 64), 'fonzie': (58, 41, 9, 11, 10),
       'ironhand': (24, 84, 83, 78, 21), 'pask': (61, 85, 69, 79, 76), 'mirko': (59, 44, 30, 31, 75), 're': (62, 47, 52, 42, 49), 'titanico': (90, 43, 87, 80, 54)}

def main(folder, listfile, only=None):
    fs = open(listfile).read().split('\n')[:-1]
    p = f'{ROOT}/js/data.js'; src = open(p, encoding='utf8').read()
    st = src.index('const ANIM=') + len('const ANIM='); en = src.index('};', st) + 1
    cur = json.loads(src[st:en])
    for cid, ids in MAP.items():
        if only and cid not in only: continue
        ref_h = Image.open(f'{ROOT}/assets/chars/{cid}/0.webp').height
        anim = cur[cid]; outdir = f'{ROOT}/assets/chars/{cid}/anim'
        for kind, i in zip('PKHRD', ids):
            s1, n1, s2, n2 = KIND[kind]
            r1, r2 = rows(os.path.join(folder, fs[i]))
            for fr, n, s in ((r1, n1, s1), (r2, n2, s2)):
                while len(fr) < n: fr[:] = split_widest(fr)
                if len(fr) > n: print('ATTENZIONE', cid, s, len(fr)); del fr[n:]
            # scala: la posa "in guardia" alta quanto la guardia del gioco
            if kind == 'R': k = ref_h * 1.08 / r2[2]['h']      # braccia incrociate, in piedi dritto
            else: k = ref_h / r1[2]['h']                      # LP/LK/parata/barcollante tornano in guardia
            for s, frames in ((s1, r1), (s2, r2)):
                for f in glob.glob(f'{outdir}/{s}_*.webp'): os.remove(f)
                anim[s] = []
                for j, fr in enumerate(frames):
                    im = fr['img']; sc = k * SUP
                    im2 = im.resize((max(1, round(im.width * sc)), max(1, round(im.height * sc))), Image.LANCZOS)
                    im2.save(f'{outdir}/{s}_{j}.webp', quality=86)
                    d = {'a': round(anchor(im2), 4), 'k': round(1 / SUP, 4)}
                    if ACT.get(s) == j: d['x'] = 1
                    anim[s].append(d)
        print(cid, 'ok')
    src = src[:st] + json.dumps(cur, separators=(',', ':')) + src[en:]
    open(p, 'w', encoding='utf8').write(src)

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], sys.argv[3:] or None)
