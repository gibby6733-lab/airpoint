from PIL import Image, ImageDraw, ImageFont
import numpy as np, os, shutil
F='/usr/share/fonts/truetype/freefont/FreeSansBold.ttf'
shutil.rmtree('capt3',ignore_errors=True); os.makedirs('capt3')
a=lambda i: f'frames/f_{i:04d}.png'; b=lambda i: f'frames2/f_{i:04d}.png'
seq=[a(i) for i in range(0,90)]+[b(i) for i in range(0,45)]+[a(i) for i in range(90,150)]+[b(i) for i in range(45,225)]
CUTS=[45,90,135,195,240,285,330]
words=['FAST','CUTS','AND','STICK','FIGURES','IN','A','3D','CITY','STYLE','TEST','CLIP']
def hblur(im,px):
    x=np.asarray(im).astype(np.float32); out=np.zeros_like(x); n=max(1,px//2)
    for s in range(-n,n+1): out+=np.roll(x,s*2,axis=1)
    return Image.fromarray((out/(2*n+1)).astype(np.uint8))
for i,p in enumerate(seq):
    im=Image.open(p).convert('RGB'); W,H=im.size
    for c in CUTS:
        if c-3<=i<c: im=hblur(im,[10,22,40][i-(c-3)])
        if c<=i<c+2: im=Image.blend(im,Image.new('RGB',im.size,'white'),.5 if i==c else .22)
    w=words[(i//15)%len(words)]; k=(i%15)/15; sz=int(88*(1+max(0,.25-k)*1.2))
    d=ImageDraw.Draw(im); d.text((W/2,H*.8),w,font=ImageFont.truetype(F,sz),anchor='mm',fill='white',stroke_width=9,stroke_fill='black')
    im.save(f'capt3/c_{i:04d}.png')
print(len(seq))
