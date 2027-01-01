"""Raccoglie tutte le pose animate di ogni personaggio in un unico foglio (atlante).
Uso: python3 tools/crea_atlanti.py   (da lanciare dopo importa_personaggio.py)
Scrive assets/chars/<id>/anim.webp e aggiunge a ogni posa di ANIM il rettangolo r=[x,y,w,h]."""
import json, os, glob, sys
from PIL import Image
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
p=f'{ROOT}/js/data.js';src=open(p,encoding='utf8').read()
st=src.index('const ANIM=')+len('const ANIM=');en=src.index('};',st)+1
anim=json.loads(src[st:en])
for cid,sets in anim.items():
    if len(sys.argv)>1 and cid not in sys.argv[1:]: continue
    frames=[]
    for s,lst in sets.items():
        for i,fr in enumerate(lst):
            f=f'{ROOT}/assets/chars/{cid}/anim/{s}_{i}.webp'
            if os.path.exists(f): frames.append((s,i,Image.open(f).convert('RGBA')))
    if not frames: continue
    # impaginazione a scaffali, larghezza massima 4096
    MAXW=4096;x=y=rowh=0;place=[]
    for s,i,im in sorted(frames,key=lambda t:-t[2].height):
        if x+im.width>MAXW:x=0;y+=rowh+2;rowh=0
        place.append((s,i,im,x,y));x+=im.width+2;rowh=max(rowh,im.height)
    H=y+rowh;A=Image.new('RGBA',(MAXW if y else x,H),(0,0,0,0))
    for s,i,im,px,py in place:
        A.paste(im,(px,py));sets[s][i]['r']=[px,py,im.width,im.height]
    A.save(f'{ROOT}/assets/chars/{cid}/anim.webp',quality=88,method=6)
    print(cid,A.size,len(place),'pose',round(os.path.getsize(f'{ROOT}/assets/chars/{cid}/anim.webp')/1e6,2),'MB')
src=src[:st]+json.dumps(anim,separators=(',',':'))+src[en:]
open(p,'w',encoding='utf8').write(src)
