import json, numpy as np
from PIL import Image
from scipy import ndimage
files={'win':'691c3572','fireball':'82569216','fall':'0cde7ac9','upper':'e0dce799','hit':'cefd22a5','jump':'bf1f674c','HK':'efb0bbe0','LK':'e987bc8c','HP':'c9ff8a60','LP':'2784bdae','walk':'b9825dfc','idle':'544ba0ed'}
expect={'win':3,'fireball':4,'fall':4,'upper':4,'hit':3,'jump':4,'HK':6,'LK':3,'HP':4,'LP':4,'walk':6,'idle':4}
# superficie di riferimento: posa 0 originale di Fonzie
o=np.array(Image.open('/home/claude/kotc-sf/assets/chars/fonzie/0.webp').convert('RGBA'))[:,:,3]>40
ref_area=o.sum(); ref_h=o.shape[0]
print('posa originale: area',ref_area,'altezza',ref_h)
meta={}
for k,f in files.items():
    im=Image.open(f'/mnt/user-data/uploads/{f}-image.png').convert('RGBA'); a=np.array(im)
    al=a[:,:,3]>40
    lab,n=ndimage.label(al,structure=np.ones((3,3)))
    sizes=ndimage.sum(al,lab,range(1,n+1))
    objs=ndimage.find_objects(lab)
    big=[i for i in range(n) if sizes[i]>20000]
    big.sort(key=lambda i:objs[i][1].start)
    groups=[[i] for i in big]
    # pezzetti staccati: assegnali alla figura più vicina in orizzontale
    for i in range(n):
        if i in big or sizes[i]<30: continue
        cx=(objs[i][1].start+objs[i][1].stop)/2
        best=min(range(len(groups)),key=lambda g:min(abs(cx-(objs[j][1].start+objs[j][1].stop)/2) for j in groups[g]))
        groups[best].append(i)
    frames=[]
    for gi,g in enumerate(groups):
        mask=np.isin(lab,[j+1 for j in g])
        ys,xs=np.nonzero(mask); y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1
        out=a.copy(); out[~mask]=0
        crop=Image.fromarray(out[y0:y1,x0:x1])
        area=mask.sum()
        frames.append({'img':crop,'area':int(area),'h':int(y1-y0),'w':int(x1-x0),'bottom':int(y1),'mask':mask[y0:y1,x0:x1]})
    meta[k]=frames
    print(f"{k:9s} figure {len(frames)} (attese {expect[k]}) aree {[fr['area'] for fr in frames]}")
import pickle;pickle.dump({k:[{kk:vv for kk,vv in fr.items() if kk!='img'} for fr in v] for k,v in meta.items()},open('/tmp/meta.pkl','wb'))
for k,v in meta.items():
    for i,fr in enumerate(v): fr['img'].save(f'/home/claude/fonzie_anim/{k}_{i}.png')
