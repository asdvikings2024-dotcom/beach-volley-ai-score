"""Sostituisce un set di pose di un personaggio con una tavola nuova (stesse pose, disegno corretto).
La scala si prende dalle pose vecchie dello stesso set, così la misura in gioco non cambia.
Uso: python3 tools/reimporta_set.py <id> <cartella con <set>.png>"""
import sys, os, json, glob
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from importa_personaggio import figures, ROOT, SUP
from importa_extra import split_widest, anchor
from importa_lotta import cutout

def main(cid, folder):
    p = f'{ROOT}/js/data.js'; src = open(p, encoding='utf8').read()
    st = src.index('const ANIM=') + len('const ANIM='); en = src.index('};', st) + 1
    cur = json.loads(src[st:en]); outdir = f'{ROOT}/assets/chars/{cid}/anim'
    for path in sorted(glob.glob(f'{folder}/*.png')):
        s = os.path.basename(path)[:-4]; old = cur[cid][s]; n = len(old)
        tmp = f'/tmp/_re_{os.getpid()}.png'; cutout(path).save(tmp); fr = figures(tmp)
        while len(fr) < n: fr = split_widest(fr)
        if len(fr) > n: print('ATTENZIONE', s, len(fr), n); fr = fr[:n]
        oh = [Image.open(f'{outdir}/{s}_{j}.webp').height for j in range(n)]
        ratios = sorted(oh[j] / fr[j]['img'].height for j in range(n)); sc = ratios[len(ratios) // 2]
        for j, f in enumerate(fr):
            im = f['img']; im2 = im.resize((max(1, round(im.width * sc)), max(1, round(im.height * sc))), Image.LANCZOS)
            im2.save(f'{outdir}/{s}_{j}.webp', quality=86)
            d = {'a': round(anchor(im2), 4), 'k': round(1 / SUP, 4)}
            if old[j].get('x'): d['x'] = old[j]['x']
            cur[cid][s][j] = d
        print(s, n, round(sc, 3), [round(oh[j] / fr[j]['img'].height, 2) for j in range(n)])
    src = src[:st] + json.dumps(cur, separators=(',', ':')) + src[en:]
    open(p, 'w', encoding='utf8').write(src)

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
