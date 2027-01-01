"""Importa le tavole della schiacciata (4 pose in fila: arco, frusta, impatto, chiusura) come set 'vbS'.
Uso: python3 tools/importa_schiacciata.py <cartella con <id>.png> [id ...]
Scala: le pose nuove alte come le vecchie pose in volo (vbF) dello stesso personaggio."""
import sys, os, json, glob
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from importa_personaggio import figures, ROOT, SUP
from importa_extra import split_widest, anchor
from importa_lotta import cutout

def main(folder, only=None):
    p = f'{ROOT}/js/data.js'; src = open(p, encoding='utf8').read()
    st = src.index('const ANIM=') + len('const ANIM='); en = src.index('};', st) + 1
    cur = json.loads(src[st:en])
    for path in sorted(glob.glob(f'{folder}/*.png')):
        cid = os.path.basename(path)[:-4]
        if only and cid not in only: continue
        tmp = f'/tmp/_sch_{os.getpid()}.png'; cutout(path).save(tmp)
        fr = figures(tmp)
        while len(fr) < 4: fr = split_widest(fr)
        if len(fr) > 4: print('ATTENZIONE', cid, len(fr)); fr = sorted(fr, key=lambda f: -f['img'].width * f['img'].height)[:4]; fr.sort(key=lambda f: f.get('x', 0))
        outdir = f'{ROOT}/assets/chars/{cid}/anim'
        h1 = Image.open(f'{outdir}/vbF_1.webp').height; h2 = Image.open(f'{outdir}/vbF_2.webp').height
        sc = ((h1 / fr[1]['img'].height) + (h2 / fr[3]['img'].height)) / 2
        for f in glob.glob(f'{outdir}/vbS_*.webp'): os.remove(f)
        cur[cid]['vbS'] = []
        for j, f in enumerate(fr):
            im = f['img']; im2 = im.resize((max(1, round(im.width * sc)), max(1, round(im.height * sc))), Image.LANCZOS)
            im2.save(f'{outdir}/vbS_{j}.webp', quality=86)
            cur[cid]['vbS'].append({'a': round(anchor(im2), 4), 'k': round(1 / SUP, 4)})
        print(cid, len(fr), round(sc, 3), [f['img'].size for f in fr])
    src = src[:st] + json.dumps(cur, separators=(',', ':')) + src[en:]
    open(p, 'w', encoding='utf8').write(src)

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2:] or None)
