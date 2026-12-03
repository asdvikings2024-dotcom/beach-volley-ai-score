"""Importa le tavole della camminata all'indietro in guardia (4 pose) come set 'walkB'.
Scala: la posa 4 (in guardia) alta come la guardia del gioco (idle_0). Uso: python3 tools/importa_indietro.py <cartella con <id>.png>"""
import sys, os, json, glob
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from importa_personaggio import figures, ROOT, SUP
from importa_extra import split_widest, anchor
from importa_lotta import cutout
p = f'{ROOT}/js/data.js'; src = open(p, encoding='utf8').read()
st = src.index('const ANIM=') + len('const ANIM='); en = src.index('};', st) + 1
cur = json.loads(src[st:en])
for path in sorted(glob.glob(f'{sys.argv[1]}/*.png')):
    cid = os.path.basename(path)[:-4]; outdir = f'{ROOT}/assets/chars/{cid}/anim'
    tmp = f'/tmp/_wb_{os.getpid()}.png'; cutout(path).save(tmp); fr = figures(tmp)
    while len(fr) < 4: fr = split_widest(fr)
    fr = fr[:4]
    ref = Image.open(f'{outdir}/idle_0.webp').height
    sc = sum(ref / f['img'].height for f in fr) / 4
    for g in glob.glob(f'{outdir}/walkB_*.webp'): os.remove(g)
    cur[cid]['walkB'] = []
    for j, f in enumerate(fr):
        im = f['img']; im2 = im.resize((round(im.width * sc), round(im.height * sc)), Image.LANCZOS)
        im2.save(f'{outdir}/walkB_{j}.webp', quality=86)
        cur[cid]['walkB'].append({'a': round(anchor(im2), 4), 'k': round(1 / SUP, 4)})
    print(cid, round(sc, 3), [f['img'].height for f in fr])
src = src[:st] + json.dumps(cur, separators=(',', ':')) + src[en:]
open(p, 'w', encoding='utf8').write(src)
