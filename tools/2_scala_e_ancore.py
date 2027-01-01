import json, pickle, numpy as np
from PIL import Image, ImageDraw
meta=pickle.load(open('/tmp/meta.pkl','rb'))
ORIG_H=255  # altezza della posa di guardia originale (px)
guard={'idle':0,'walk':0,'LP':0,'HP':1,'LK':2,'HK':0,'hit':2,'fireball':3}
k={}
for s,i in guard.items(): k[s]=ORIG_H/meta[s][i]['h']
# fogli senza guardia: scala dalla superficie del corpo rispetto al foglio della guardia
ga=meta['idle'][0]['area']; kidle=k['idle']
for s in ['win','jump','upper','fall']:
    med=float(np.median([fr['area'] for fr in meta[s]]))
    if s=='fall': med=max(fr['area'] for fr in meta[s])
    k[s]=kidle*np.sqrt(ga/med)
print({s:round(v,3) for s,v in k.items()})
SUP=2  # salvo a doppia risoluzione rispetto alle pose originali
out={}
for s,frames in meta.items():
    out[s]=[]
    for i,fr in enumerate(frames):
        im=Image.open(f'/home/claude/fonzie_anim/{s}_{i}.png')
        sc=k[s]*SUP; W=max(1,round(im.width*sc)); H=max(1,round(im.height*sc))
        im2=im.resize((W,H),Image.LANCZOS)
        m=np.array(im2)[:,:,3]>40; h,w=m.shape
        top=np.nonzero(m.any(axis=1))[0].min()
        head=np.nonzero(m[top:top+max(2,int(h*.2))])[1]; hips=np.nonzero(m[int(h*.48):int(h*.62)])[1]
        anc=float((np.median(head)+np.median(hips))/2/w) if len(hips) else 0.5
        if s=='fall' and i in (1,2): anc=0.5
        im2.save(f'/home/claude/kotc-sf/assets/chars/fonzie/anim/{s}_{i}.webp',quality=86)
        out[s].append({'a':round(anc,4),'k':round(1/SUP,4)})
json.dump(out,open('/tmp/fonzie_anim.json','w'))
# controllo visivo: tutte le pose in fila alla scala del gioco, con la guardia originale come riferimento
orig=Image.open('/home/claude/kotc-sf/assets/chars/fonzie/0.webp')
rows=list(out.keys()); cell=170
S=Image.new('RGB',(cell*7,len(rows)*300),(32,34,48)); d=ImageDraw.Draw(S)
for r,s in enumerate(rows):
    y=r*300+285
    d.line([(0,y),(S.width,y)],fill=(90,90,110)); d.line([(0,y-255),(S.width,y-255)],fill=(255,80,80))
    S.paste(orig,(10,y-orig.height),orig); d.text((10,r*300+4),s,fill=(255,255,0))
    for i,fr in enumerate(out[s]):
        im=Image.open(f'/home/claude/kotc-sf/assets/chars/fonzie/anim/{s}_{i}.webp'); im=im.resize((im.width//2,im.height//2))
        cx=cell*(i+1)+cell//2; x=int(cx-fr['a']*im.width)
        S.paste(im,(x,y-im.height),im); d.line([(cx,y-270),(cx,y)],fill=(80,160,255))
S.save('/home/claude/shots/fonzie_lineup.png'); print(S.size)
