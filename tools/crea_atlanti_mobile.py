# Atlanti leggeri per telefoni: metà risoluzione (1/4 della memoria).
# Uso: python3 tools/crea_atlanti_mobile.py
import glob
from PIL import Image
for f in sorted(glob.glob('assets/chars/*/anim.webp')):
    im=Image.open(f).convert('RGBA');w,h=im.size
    m=im.resize((w//2+w%2,h//2+h%2),Image.LANCZOS)
    out=f.replace('anim.webp','anim_m.webp');m.save(out,'WEBP',quality=84,method=6)
    print(out,m.size)
