"""Mostro (spirito) di un personaggio: immagine singola 600x900 e striscia di 4 pose di rabbia (altezza 560).
Uso: python3 tools/importa_mostro.py <id> <immagine_singola.png> <tavola_4_pose.png>"""
import sys, os
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from importa_personaggio import figures, ROOT
from importa_extra import split_widest
from importa_lotta import cutout
cid, single, board = sys.argv[1:4]
im = cutout(single); im = im.crop(im.getchannel('A').getbbox())
k = min(600 / im.width, 900 / im.height); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
c = Image.new('RGBA', (600, 900)); c.alpha_composite(im, ((600 - im.width) // 2, 900 - im.height)); c.save(f'{ROOT}/assets/spirits/{cid}.webp', quality=88)
tmp = f'/tmp/_mo_{os.getpid()}.png'; cutout(board).save(tmp); fr = figures(tmp)
while len(fr) < 4: fr = split_widest(fr)
fr = fr[:4]; H = max(f['h'] for f in fr); k = 560 / H
ims = [f['img'].resize((round(f['img'].width * k), round(f['img'].height * k)), Image.LANCZOS) for f in fr]
cw = max(i.width for i in ims); s = Image.new('RGBA', (cw * 4, 560))
for j, i in enumerate(ims): s.alpha_composite(i, (j * cw + (cw - i.width) // 2, 560 - i.height))
s.save(f'{ROOT}/assets/spirits/{cid}_rage.webp', quality=88); print(cid, s.size)
