from PIL import Image, ImageDraw, ImageFont
import numpy as np, glob, os
F='/usr/share/fonts/truetype/freefont/FreeSansBold.ttf'
os.makedirs('capt',exist_ok=True)
words=['FAST','CUTS','AND','STICK','FIGURES','IN','3D','CITY','STYLE','TEST']
CUTS=[45,90]
def hblur(im,px):
    a=np.asarray(im).astype(np.float32); out=np.zeros_like(a)
    n=max(1,px//2)
    for s in range(-n,n+1): out+=np.roll(a,s*2,axis=1)
    return Image.fromarray((out/(2*n+1)).astype(np.uint8))
for i,p in enumerate(sorted(glob.glob('frames/f_*.png'))):
    im=Image.open(p).convert('RGB'); W,H=im.size
    # whip-pan blur on the last 3 frames before each cut, flash on the first 2 frames after
    for c in CUTS:
        if c-3<=i<c: im=hblur(im,[10,22,40][i-(c-3)])
        if c<=i<c+2:
            a=.5 if i==c else .22; im=Image.blend(im,Image.new('RGB',im.size,'white'),a)
    w=words[(i//15)%len(words)]; k=(i%15)/15; sz=int(88*(1+max(0,.25-k)*1.2))
    f=ImageFont.truetype(F,sz); d=ImageDraw.Draw(im)
    d.text((W/2,H*.8),w,font=f,anchor='mm',fill='white',stroke_width=9,stroke_fill='black')
    im.save(f'capt/c_{i:04d}.png')
