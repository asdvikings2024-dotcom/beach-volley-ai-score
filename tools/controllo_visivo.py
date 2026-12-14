"""Crea un'immagine di controllo con tutte le pose animate di un personaggio, alla scala del gioco.
Uso: python3 tools/controllo_visivo.py <id> <file_png_di_uscita>"""
import sys, json, os
from PIL import Image, ImageDraw
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
cid,out=sys.argv[1],sys.argv[2]
src=open(f'{ROOT}/js/data.js').read();st=src.index('const ANIM=')+len('const ANIM=');en=src.index('};',st)+1
anim=json.loads(src[st:en])[cid]
orig=Image.open(f'{ROOT}/assets/chars/{cid}/0.webp')
cell=170;S=Image.new('RGB',(cell*7,len(anim)*300),(32,34,48));d=ImageDraw.Draw(S)
for r,(s,frames) in enumerate(anim.items()):
    y=r*300+285;d.line([(0,y),(S.width,y)],fill=(90,90,110));d.line([(0,y-orig.height),(S.width,y-orig.height)],fill=(255,80,80))
    S.paste(orig,(10,y-orig.height),orig);d.text((10,r*300+4),s,fill=(255,255,0))
    for i,fr in enumerate(frames):
        im=Image.open(f'{ROOT}/assets/chars/{cid}/anim/{s}_{i}.webp');im=im.resize((int(im.width*fr['k']),int(im.height*fr['k'])))
        cx=cell*(i+1)+cell//2;x=int(cx-fr['a']*im.width);S.paste(im,(x,y-im.height),im)
        d.line([(cx,y-270),(cx,y)],fill=(255,207,46) if fr.get('x') else (80,160,255))
S.save(out)
