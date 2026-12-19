from PIL import Image, ImageDraw
import math
S=2; W,H=512*S,1024*S
def fig(name, hat=None, vest=False, shades=False, mouth='flat', sweat=False, angry=False, shirt=(70,100,170), walk=False, cap=False):
    im=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(im)
    lw=9*S; K=(17,17,17,255)
    cx,cy,r=256*S,210*S,135*S
    # legs/arms
    ls=40*S if walk else 12*S
    d.line([(cx-30*S,640*S),(cx-30*S-ls,1000*S)],fill=K,width=lw,joint='curve')
    d.line([(cx+30*S,640*S),(cx+30*S+ls,1000*S)],fill=K,width=lw)
    d.line([(cx-70*S,420*S),(cx-150*S,640*S)],fill=K,width=lw); d.line([(cx+70*S,420*S),(cx+150*S,640*S)],fill=K,width=lw)
    # body
    bc=(198,255,42,255) if vest else shirt+(255,)
    d.rounded_rectangle([cx-75*S,340*S,cx+75*S,650*S],radius=22*S,fill=bc,outline=K,width=lw)
    if vest:
        for y in (470,540): d.line([(cx-75*S,y*S),(cx+75*S,y*S)],fill=(230,230,230,255),width=14*S)
    # head
    d.ellipse([cx-r,cy-r,cx+r,cy+r],fill=(255,255,255,255),outline=K,width=lw)
    if hat:
        d.pieslice([cx-r,cy-r*1.0,cx+r,cy+r*0.9],180,360,fill=hat,outline=K,width=lw)
        d.rounded_rectangle([cx-r*1.05,cy-r*0.42,cx+r*1.05,cy-r*0.28],radius=6*S,fill=K)
    ey=cy-5*S; ex=48*S
    if shades: d.rounded_rectangle([cx-r*.72,ey-22*S,cx+r*.72,ey+26*S],radius=10*S,fill=K)
    else:
        for sx in (-1,1): d.ellipse([cx+sx*ex-9*S,ey-13*S,cx+sx*ex+9*S,ey+13*S],fill=K)
        if angry:
            d.line([(cx-ex-25*S,ey-38*S),(cx-ex+22*S,ey-14*S)],fill=K,width=lw); d.line([(cx+ex+25*S,ey-38*S),(cx+ex-22*S,ey-14*S)],fill=K,width=lw)
    my=cy+65*S
    if mouth=='smile': d.arc([cx-48*S,my-45*S,cx+48*S,my+30*S],15,165,fill=K,width=lw)
    elif mouth=='worry': d.arc([cx-40*S,my,cx+40*S,my+60*S],195,345,fill=K,width=lw)
    else: d.line([(cx-34*S,my+8*S),(cx+34*S,my+8*S)],fill=K,width=lw)
    if sweat:
        sx,sy=cx+r*.8,cy-r*.35; d.polygon([(sx,sy-34*S),(sx-18*S,sy+8*S),(sx+18*S,sy+8*S)],fill=(108,200,255,255),outline=K); d.ellipse([sx-18*S,sy-6*S,sx+18*S,sy+30*S],fill=(108,200,255,255),outline=K,width=5*S)
    im=im.resize((W//S,H//S),Image.LANCZOS); im.save(f'figs/{name}.png')
fig('officer',hat=(40,55,110,255),vest=True,mouth='flat',angry=True,walk=True)
fig('officer_smile',hat=(40,55,110,255),vest=True,mouth='smile')
fig('driver_worry',mouth='worry',sweat=True)
fig('driver_shades',shades=True,mouth='smile',shirt=(110,170,190))
fig('driver_cap',hat=(120,90,50,255),mouth='flat',sweat=True,shirt=(110,70,40))
fig('driver_grin',mouth='smile')
fig('reporter',mouth='flat',shirt=(190,40,40))
print('ok')
