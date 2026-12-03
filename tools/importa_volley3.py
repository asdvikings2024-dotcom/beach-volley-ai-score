"""Importa le 3 tavole extra del beach volley (Alzata, Muro, Bagher: 8 pose ciascuna, 2 righe da 4) per ogni personaggio.
Set nel gioco: vbG (alzata), vbM (muro), vbP (bagher). Scala: la prima posa (pronto) alta come la guardia * 0.94.
Uso: python3 tools/importa_volley3.py <cartella con sottocartelle per personaggio>"""
import sys, os, json, glob
from PIL import Image, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from importa_personaggio import figures, ROOT
from importa_extra import split_widest, anchor
from importa_lotta import cutout
DIR = {'Fonzie':'fonzie','Titanico':'titanico','Mirko':'mirko','Showbird':'showbird','Il_Re':'re','Iron_Hand':'ironhand','Mamba':'mamba',
       'Il_Principe':'principe','Il_Presidente':'presidente','Il_Coach':'coach','Il_DJ':'pask','Il_Bagheer':'bagheer','Cris':'cris','Blue_Ace':'blueace'}
SET = {'Preparazione_Alzata':'vbG', 'Preparazione_Muro':'vbM', 'Preparazione_Bagher':'vbP'}
def rows(path):
    im = cutout(path); w, h = im.size; out = []
    for r in range(2):
        tmp = f'/tmp/_v3_{os.getpid()}.png'; im.crop((0, r*h//2, w, (r+1)*h//2)).save(tmp); fr = figures(tmp)
        while len(fr) < 4: fr = split_widest(fr)
        if len(fr) > 4: print('  ATTENZIONE', path, r, len(fr)); fr = sorted(sorted(fr, key=lambda f: -f['area'])[:4], key=lambda f: 0)
        out += fr
    return out
p = f'{ROOT}/js/data.js'; src = open(p, encoding='utf8').read()
st = src.index('const ANIM=') + 11; en = src.index('};', st) + 1; cur = json.loads(src[st:en])
for d, cid in DIR.items():
    out = f'{ROOT}/assets/chars/{cid}/anim'; ref = Image.open(f'{out}/idle_0.webp').height; k = cur[cid]['idle'][0]['k']
    for fn, s in SET.items():
        path = f'{sys.argv[1]}/{d}/{fn}.png'
        if not os.path.exists(path): print('manca', path); continue
        fr = rows(path); sc = ref * .94 / fr[0]['h']
        for g in glob.glob(f'{out}/{s}_*.webp'): os.remove(g)
        cur[cid][s] = []
        for j, f in enumerate(fr):
            im = f['img']; im2 = im.resize((max(1, round(im.width*sc)), max(1, round(im.height*sc))), Image.LANCZOS)
            a = im2.getchannel('A'); rgb = im2.convert('RGB').filter(ImageFilter.UnsharpMask(1.4, 75, 2)); im2 = rgb.convert('RGBA'); im2.putalpha(a)
            im2.save(f'{out}/{s}_{j}.webp', lossless=True); cur[cid][s].append({'a': round(anchor(im2), 4), 'k': k})
    print(cid, 'ok')
src = src[:st] + json.dumps(cur, separators=(',', ':')) + src[en:]; open(p, 'w', encoding='utf8').write(src)
