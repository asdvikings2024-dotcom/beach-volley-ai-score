"""Crea un atleta dalle sue tavole standard (zip Lotta 1, Lotta 2, Beach Volley estratti in una cartella).
Uso: python3 tools/importa_atleta.py <id> <cartella> [tavola tecniche 6+6] [ritratto.png x0 y0 lato]
Es.: python3 tools/importa_atleta.py stallion /home/claude/stallion /mnt/.../fc86d1f9-image.png"""
import sys, os, json, glob
import numpy as np
from PIL import Image, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from importa_personaggio import figures, SUP, ROOT
from importa_extra import split_widest, anchor
from importa_lotta import cutout
CID = sys.argv[1]; S = sys.argv[2].rstrip('/') + '/'; TECHB = sys.argv[3] if len(sys.argv) > 3 else None
def holes(im):
    """Bianco di sfondo rimasto chiuso tra braccia e gambe: chiazze bianche piatte e grandi diventano trasparenti."""
    from scipy import ndimage
    a = np.array(im).astype(np.int16); rgb = a[:, :, :3]; mx, mn = rgb.max(2), rgb.min(2)
    flat = (a[:, :, 3] > 0) & (rgb.mean(2) > 244) & ((mx - mn) < 10)
    lab, n = ndimage.label(flat)
    if n:
        sz = ndimage.sum(flat, lab, range(1, n + 1)); big = np.isin(lab, [i + 1 for i in range(n) if sz[i] > 300])
        a[ndimage.binary_dilation(big, iterations=1), 3] = 0
    return Image.fromarray(a.astype(np.uint8))
def rows_of(path, ns):
    im = holes(cutout(path)); w, h = im.size; out = []; nr = len(ns)
    for r, n in enumerate(ns):
        tmp = f'/tmp/_st_{os.getpid()}.png'; im.crop((0, r * h // nr, w, (r + 1) * h // nr)).save(tmp); fr = figures(tmp)
        while len(fr) < n: fr = split_widest(fr)
        if len(fr) > n: print('ATTENZIONE', path, r, len(fr), n); fr = sorted(sorted(fr, key=lambda f: -f['area'])[:n], key=lambda f: 0)
        out.append(fr)
    return out
L = lambda n: S + 'Lotta/' + n + '.png'; B = lambda n: S + 'Beach_Volley/' + n + '.png'
# tavola: (file, pose per riga, riferimento guardia (riga, posa) o None)
BOARDS = {'idlewalk': (L('01_Guardia_Camminata'), [4, 4], (0, 0)), 'runjump': (L('02_Corsa_Salto'), [4, 4], None),
  'punch': (L('03_Pugni_Base'), [3, 4], (0, 0)), 'kick': (L('04_Calci_Base'), [3, 4], (1, 3)), 'hitfall': (L('05_Colpito_Caduta'), [3, 4], None),
  'risewin': (L('06_Rialzata_Vittoria'), [3, 4], None), 'crouch': (L('07_Accovacciato_Parata'), [4, 3], None),
  'grabsup': (L('08_Presa_Super'), [4, 4], (1, 3)), 'spectaunt': (L('09_Speciale_Provocazione'), [4, 3], (0, 3)),
  'punch2': (L('13_Pugni'), [3, 4], (0, 0)), 'drive': (L('17_Drive'), [3, 4], (1, 3)), 'walkB': (L('18_Camminata_Indietro'), [4], None),
  'part': (L('19_Attacchi_Particolari'), [4, 4], (0, 3)), 'air': (L('20_Combo_Aerea'), [4, 4], (0, 3)),
  'ric': (B('01_Ricezione'), [4], None), 'bat': (B('02_Battuta'), [4], None), 'esu': (B('03_Esultanza'), [4], None),
  'att': (B('04_Attesa_Bagher'), [4], None), 'rin': (B('05_Rincorsa_Stacco'), [4], None), 'vol': (B('06_Volo_Atterraggio'), [4], None),
  'sch': (B('07_Schiacciata'), [4], None), 'spc': (B('08_Colpo_Speciale'), [4], None),
  'vbP': (B('09_Preparazione_Bagher'), [4, 4], (0, 0)), 'vbM': (B('10_Preparazione_Muro'), [4, 4], (0, 0)), 'vbG': (B('11_Alzata_Chiusura'), [4, 4], (0, 0))}
R = {k: rows_of(f, ns) for k, (f, ns, g) in BOARDS.items()}
TARGET = 252 * SUP   # altezza della guardia come tutti gli altri
K = {k: TARGET / R[k][g[0]][g[1]]['h'] for k, (f, ns, g) in BOARDS.items() if g}
med = float(np.median(list(K.values())))
# tavole senza una guardia: stessa scala della tavola "fratella" o la mediana
K.setdefault('runjump', med); K['hitfall'] = K.get('hitfall', K['punch']); K['risewin'] = K['punch']; K['crouch'] = K['punch']; K['walkB'] = TARGET / R['walkB'][0][1]['h'] * .97
for k in ('ric', 'bat', 'esu', 'att', 'rin', 'vol', 'sch', 'spc'): K[k] = TARGET / R['esu'][0][0]['h']   # il volley: esultanza in piedi come la guardia
K['vbG'] = K['vbM'] = K['vbP'] = K['vbP'] * .94
print({k: round(v, 3) for k, v in K.items()})
F = lambda k, r, i: (k, r, i)
rowall = lambda k, r: [F(k, r, i) for i in range(len(R[k][r]))]
SETS = {'idle': rowall('idlewalk', 0), 'walk': rowall('idlewalk', 1), 'walkB': rowall('walkB', 0),
 'LP': rowall('punch', 0), 'HP': rowall('punch', 1), 'LK': rowall('kick', 0), 'HK': rowall('kick', 1),
 'jump': rowall('runjump', 1), 'hit': rowall('hitfall', 0), 'fall': rowall('hitfall', 1), 'upper': rowall('punch2', 1),
 'fireball': rowall('spectaunt', 0), 'win': rowall('risewin', 1), 'rise': rowall('risewin', 0), 'crouch': rowall('crouch', 0), 'block': rowall('crouch', 1),
 'throw': rowall('grabsup', 0), 'super': rowall('grabsup', 1), 'special': rowall('part', 1), 'taunt': rowall('spectaunt', 1),
 'parry': rowall('drive', 0), 'drive': rowall('drive', 1),
 'vbA': rowall('ric', 0), 'vbB': rowall('bat', 0), 'vbC': rowall('esu', 0), 'vbD': rowall('att', 0), 'vbE': rowall('rin', 0), 'vbF': rowall('vol', 0),
 'vbS': rowall('sch', 0), 'vbX': rowall('spc', 0), 'vbG': rowall('vbG', 0) + rowall('vbG', 1), 'vbM': rowall('vbM', 0) + rowall('vbM', 1),
 'vbP': rowall('vbP', 0) + rowall('vbP', 1), 'tA': rowall('air', 0), 'tB': rowall('part', 0)}
if TECHB:
    R['tech'] = rows_of(TECHB, [6, 6]); K['tech'] = TARGET / R['tech'][0][5]['h']; K['tech2'] = TARGET / R['tech'][1][5]['h']
    SETS['tA'] = rowall('tech', 0); SETS['tB'] = rowall('tech', 1)
ACT = {'LP': 1, 'HP': 2, 'LK': 1, 'HK': 2, 'upper': 2, 'fireball': 2, 'special': 2, 'drive': 2}
cdir = f'{ROOT}/assets/chars/{CID}'; out = f'{cdir}/anim'; os.makedirs(out, exist_ok=True)
for g in glob.glob(out + '/*'): os.remove(g)
anim = {}; k0 = round(1 / SUP, 4)
for s, lst in SETS.items():
    anim[s] = []
    for j, (k, r, i) in enumerate(lst):
        im = R[k][r][i]['img']; sc = K['tech2'] if k == 'tech' and r == 1 else K[k]
        im2 = im.resize((max(1, round(im.width * sc)), max(1, round(im.height * sc))), Image.LANCZOS)
        a = im2.getchannel('A'); rgb = im2.convert('RGB').filter(ImageFilter.UnsharpMask(1.4, 75, 2)); im2 = rgb.convert('RGBA'); im2.putalpha(a)
        im2.save(f'{out}/{s}_{j}.webp', lossless=True)
        d = {'a': round(anchor(im2), 4), 'k': k0}
        if ACT.get(s) == j: d['x'] = 1
        anim[s].append(d)
g0 = Image.open(f'{out}/idle_0.webp'); base = g0.resize((g0.width // SUP, g0.height // SUP), Image.LANCZOS)
for i in range(24): base.save(f'{cdir}/{i}.webp', quality=86)
# ritratto: testa e spalle della guardia su fondo giallo-blu
if len(sys.argv) > 7:
    x0, y0, L = map(int, sys.argv[5:8]); Image.open(sys.argv[4]).convert('RGB').crop((x0, y0, x0 + L, y0 + L)).resize((400, 400), Image.LANCZOS).save(f'{cdir}/portrait.webp', quality=88)
else:
    big = R['esu'][0][0]['img']; pw = big.width; top = big.crop((0, 0, pw, int(pw * 1.0))).convert('RGBA')
    bg = Image.new('RGBA', top.size, (24, 40, 110, 255)); bg.alpha_composite(top); bg.convert('RGB').resize((400, 400), Image.LANCZOS).save(f'{cdir}/portrait.webp', quality=88)
p = f'{ROOT}/js/data.js'; src = open(p, encoding='utf8').read()
st = src.index('const ANIM=') + len('const ANIM='); en = src.index('};', st) + 1
cur = json.loads(src[st:en]); cur[CID] = anim
src = src[:st] + json.dumps(cur, separators=(',', ':')) + src[en:]
open(p, 'w', encoding='utf8').write(src); print('ok', len(anim))
