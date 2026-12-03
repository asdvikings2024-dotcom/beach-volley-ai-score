"""Importa le tavole dei colpi speciali del beach volley (4 pose: carica, stacco, colpo, atterraggio) come set 'vbX'.
Scala: la stessa delle tavole della schiacciata (vbS) dello stesso personaggio, perché le tavole sono disegnate alla stessa misura.
Uso: python3 tools/importa_speciale.py <cartella con <id>.png> <cartella tavole schiacciata> [id ...]"""
import sys, os, json, glob
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from importa_personaggio import figures, ROOT, SUP
from importa_extra import split_widest, anchor
from importa_lotta import cutout

def four(path):
    tmp = f'/tmp/_spc_{os.getpid()}.png'; cutout(path).save(tmp); fr = figures(tmp)
    while len(fr) < 4: fr = split_widest(fr)
    return fr[:4]

def main(folder, ref, only=None):
    p = f'{ROOT}/js/data.js'; src = open(p, encoding='utf8').read()
    st = src.index('const ANIM=') + len('const ANIM='); en = src.index('};', st) + 1
    cur = json.loads(src[st:en])
    for path in sorted(glob.glob(f'{folder}/*.png')):
        cid = os.path.basename(path)[:-4]
        if only and cid not in only: continue
        outdir = f'{ROOT}/assets/chars/{cid}/anim'
        rf = four(f'{ref}/{cid}.png')
        sc = sum(Image.open(f'{outdir}/vbS_{j}.webp').height / rf[j]['img'].height for j in range(4)) / 4
        fr = four(path)
        for f in glob.glob(f'{outdir}/vbX_*.webp'): os.remove(f)
        cur[cid]['vbX'] = []
        for j, f in enumerate(fr):
            im = f['img']; im2 = im.resize((max(1, round(im.width * sc)), max(1, round(im.height * sc))), Image.LANCZOS)
            im2.save(f'{outdir}/vbX_{j}.webp', quality=86)
            cur[cid]['vbX'].append({'a': round(anchor(im2), 4), 'k': round(1 / SUP, 4)})
        print(cid, round(sc, 3), [f['img'].size for f in fr])
    src = src[:st] + json.dumps(cur, separators=(',', ':')) + src[en:]
    open(p, 'w', encoding='utf8').write(src)

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], sys.argv[3:] or None)
