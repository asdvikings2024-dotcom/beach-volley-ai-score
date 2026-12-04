"""Importa le tavole delle 2 tecniche (ispirate a Tekken 3) per ogni personaggio: 2 righe da 6 pose.
Riga 1 -> set 'tA', riga 2 -> set 'tB'. Nelle prese il manichino grigio viene tolto.
Scala: l'ultima posa di ogni riga (ritorno in guardia) alta come la guardia del gioco.
Uso: python3 tools/importa_tecniche.py [solo_anteprima]"""
import sys, os, json, glob
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from importa_personaggio import figures, ROOT
from importa_extra import split_widest, anchor
from importa_lotta import cutout
U = '/mnt/user-data/uploads/'
BOARDS = {'bagheer': '86053454', 'principe': 'b4002c17', 'coach': '2ce7ab4c', 'cris': '27aaa4c5', 'blueace': 'e00b4877',
          'presidente': '629afbe7', 're': '1e3060de', 'mirko': '399ca9ef', 'showbird': '454e16f2', 'pask': '63b194de',
          'titanico': '1fc88819', 'fonzie': '2985a73a', 'mamba': '099224f9', 'ironhand': '17075234'}
GRAB = {'bagheer', 're', 'pask', 'titanico'}

def no_dummy(im, st=.14):
    """Toglie il manichino grigio: nucleo grigio medio-chiaro, poi crescita nelle sue ombre (mai nei grigi scuri dei vestiti)."""
    a = np.array(im).astype(np.int16); rgb = a[:, :, :3]; vis = a[:, :, 3] > 0
    mx, mn = rgb.max(2), rgb.min(2); lum = rgb.mean(2); sat = (mx - mn) / np.maximum(mx, 1)
    grey = vis & (sat < st)
    core = grey & (lum >= 105) & (lum < 236)
    core = ndimage.binary_opening(core, iterations=1)
    lab, n = ndimage.label(core); sz = ndimage.sum(core, lab, range(1, n + 1))
    seed = np.isin(lab, [i + 1 for i in range(n) if sz[i] > 500])
    grow = grey & (lum >= 78)
    kill = ndimage.binary_propagation(seed, mask=grow | seed)
    # le linee scure interne del manichino: chiuse dentro la zona tolta
    kill = ndimage.binary_closing(kill, iterations=4) & (grey | kill)
    kill = ndimage.binary_fill_holes(kill) & (grey | kill)
    # contorno del manichino e bianco di sfondo rimasto chiuso tra le figure
    edge = ndimage.binary_dilation(kill, iterations=3) & (sat < .2)
    kill |= edge
    white = vis & (lum > 236) & (sat < .06)
    wl, wn = ndimage.label(white)
    touch = np.unique(wl[ndimage.binary_dilation(kill, iterations=3) & white])
    kill |= np.isin(wl, [t for t in touch if t])
    a[kill, 3] = 0
    # sfondo bianco rimasto chiuso tra gambe e manichino: chiazze bianche piatte e grandi
    flat = (a[:, :, 3] > 0) & (lum > 246) & (sat < .03)
    fl, fn = ndimage.label(flat)
    if fn:
        fs = ndimage.sum(flat, fl, range(1, fn + 1))
        a[np.isin(fl, [i + 1 for i in range(fn) if fs[i] > 350]), 3] = 0
    al = a[:, :, 3] > 40; lab, n = ndimage.label(al); sz = ndimage.sum(al, lab, range(1, n + 1))
    if n:
        keep = np.isin(lab, [i + 1 for i in range(n) if sz[i] > max(sz) * .03]); a[~keep, 3] = 0
    return Image.fromarray(a.astype(np.uint8))

def rows(cid):
    im = cutout(f'{U}{BOARDS[cid]}-image.png'); w, h = im.size; out = []
    for r in range(2):
        part = im.crop((0, r * h // 2, w, (r + 1) * h // 2))
        if cid in GRAB: part = no_dummy(part, .24 if cid == 're' else .14)
        tmp = f'/tmp/_tec_{os.getpid()}.png'; part.save(tmp); fr = figures(tmp)
        while len(fr) < 6: fr = split_widest(fr)
        if len(fr) > 6: print('  ATTENZIONE', cid, r, len(fr)); fr = sorted(sorted(fr, key=lambda f: -f['area'])[:6], key=lambda f: 0)
        if cid in GRAB: fr = [solid(f) for f in fr]
        out.append(fr)
    return out

def solid(f):
    """Tiene il corpo principale e i pezzi attaccati (capelli, dita); via i resti staccati del manichino."""
    a = np.array(f['img']); al = a[:, :, 3] > 40
    lab, n = ndimage.label(al, structure=np.ones((3, 3)))
    if n <= 1: return f
    sz = ndimage.sum(al, lab, range(1, n + 1)); main = lab == (int(np.argmax(sz)) + 1)
    near = ndimage.binary_dilation(main, iterations=6)
    keep = main | np.isin(lab, [i + 1 for i in range(n) if (near & (lab == i + 1)).any() and sz[i] < sz.max() * .5])
    a[~keep] = 0; ys, xs = np.nonzero(keep)
    im = Image.fromarray(a).crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    return {'img': im, 'h': im.height, 'area': int(keep.sum())}

def preview(cid, R):
    th = 220; ims = []
    for fr in R:
        row = [f['img'].resize((max(1, int(f['img'].width * th / max(f['h'], 1) * f['h'] / R[0][5]['h'])), max(1, int(th * f['h'] / R[0][5]['h'])))) for f in fr]
        ims.append(row)
    W = max(sum(i.width + 20 for i in r) for r in ims) + 20; H = 2 * (th * 2 + 20)
    c = Image.new('RGBA', (W, H), (40, 40, 60, 255)); y = 10
    for r in ims:
        x = 10
        for i in r: c.alpha_composite(i, (x, y + th * 2 - i.height)); x += i.width + 20
        y += th * 2 + 20
    c.convert('RGB').save(f'/home/claude/tec/{cid}.jpg', quality=80)

if __name__ == '__main__':
    only = sys.argv[1:] or list(BOARDS)
    p = f'{ROOT}/js/data.js'; src = open(p, encoding='utf8').read()
    st = src.index('const ANIM=') + 11; en = src.index('};', st) + 1; cur = json.loads(src[st:en])
    for cid in only:
        R = rows(cid); preview(cid, R)
        out = f'{ROOT}/assets/chars/{cid}/anim'; ref = Image.open(f'{out}/idle_0.webp').height; k = cur[cid]['idle'][0]['k']
        for s, fr in zip(('tA', 'tB'), R):
            sc = ref / fr[5]['h']
            for g in glob.glob(f'{out}/{s}_*.webp'): os.remove(g)
            cur[cid][s] = []
            for j, f in enumerate(fr):
                im = f['img']; im2 = im.resize((max(1, round(im.width * sc)), max(1, round(im.height * sc))), Image.LANCZOS)
                a = im2.getchannel('A'); rgb = im2.convert('RGB').filter(ImageFilter.UnsharpMask(1.4, 75, 2)); im2 = rgb.convert('RGBA'); im2.putalpha(a)
                im2.save(f'{out}/{s}_{j}.webp', lossless=True); cur[cid][s].append({'a': round(anchor(im2), 4), 'k': k})
        print(cid, 'ok', [len(r) for r in R])
    src = src[:st] + json.dumps(cur, separators=(',', ':')) + src[en:]; open(p, 'w', encoding='utf8').write(src)
