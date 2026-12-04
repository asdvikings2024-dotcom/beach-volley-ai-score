"""Mostri in schiacciata (beach volley): tavola 2x4 -> assets/spirits/<id>_vb.webp (8 celle in fila, altezza 420).
Pose: 0 pronto, 1 rincorsa, 2 carica, 3 stacco, 4 braccio armato, 5 colpo, 6 discesa, 7 atterraggio."""
import sys, os
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from importa_personaggio import figures, ROOT
from importa_extra import split_widest
from importa_lotta import cutout
U = '/mnt/user-data/uploads/'
B = {'re':'ffcd5dc7','mamba':'45c89769','presidente':'399577c1','principe':'848b5417','bagheer':'7343a9fb','cris':'861dad48','mirko':'314926d0',
     'marco':'67687b71','coach':'694e0215','showbird':'4060cc12','stallion':'c21d0828','blueace':'33b08ecb','fonzie':'397fddad','titanico':'230844e6',
     'ironhand':'92e5b786','pask':'d5fb5c3e'}
H = 420
for cid, f in B.items():
    if len(sys.argv) > 1 and cid not in sys.argv[1:]: continue
    im = cutout(f'{U}{f}-image.png'); w, h = im.size; fr = []
    for r in range(2):
        tmp = f'/tmp/_mvb_{os.getpid()}.png'; im.crop((0, r*h//2, w, (r+1)*h//2)).save(tmp); x = figures(tmp)
        while len(x) < 4: x = split_widest(x)
        if len(x) > 4: x = sorted(sorted(x, key=lambda q: -q['area'])[:4], key=lambda q: 0)
        fr += x
    ref = max(q['h'] for q in fr); k = H / ref   # scala comune: le pose restano proporzionate tra loro
    ims = [q['img'].resize((max(1, round(q['img'].width*k)), max(1, round(q['img'].height*k))), Image.LANCZOS) for q in fr]
    cw = max(i.width for i in ims); s = Image.new('RGBA', (cw*8, H))
    for j, i in enumerate(ims): s.alpha_composite(i, (j*cw + (cw - i.width)//2, H - i.height))
    s.save(f'{ROOT}/assets/spirits/{cid}_vb.webp', quality=86); print(cid, s.size)
