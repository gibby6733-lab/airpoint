from PIL import Image, ImageDraw, ImageFont
import glob, os
F='/usr/share/fonts/truetype/freefont/FreeSansBold.ttf'
words=['FAST','CUTS','AND','STICK','FIGURES','IN','3D','CITY','STYLE','TEST']
for i,p in enumerate(sorted(glob.glob('frames/f_*.png'))):
    im=Image.open(p).convert('RGB'); W,H=im.size
    w=words[(i//15)%len(words)]; k=(i%15)/15; sz=int(88*(1+max(0,.25-k)*1.2))
    f=ImageFont.truetype(F,sz); d=ImageDraw.Draw(im)
    d.text((W/2,H*.8),w,font=f,anchor='mm',fill='white',stroke_width=9,stroke_fill='black')
    im.save(f'capt/c_{i:04d}.png')
