from PIL import Image, ImageDraw
import math
S=3; BW,BH=512,1024; W,H=BW*S,BH*S
K=(24,22,30,255); WHITE=(255,255,255,255)
def P(x,y): return (x*S,y*S)
def limb(d,pts,col,w,ol=8):
    for width,c in ((w+2*ol,K),(w,col)):
        d.line([P(*p) for p in pts],fill=c,width=int(width*S),joint='curve')
        for p in (pts[0],pts[-1]) if c==K else pts:
            r=width/2; d.ellipse([ (p[0]-r)*S,(p[1]-r)*S,(p[0]+r)*S,(p[1]+r)*S],fill=c)
def circ(d,x,y,r,fill,ol=8,out=K):
    d.ellipse([(x-r)*S,(y-r)*S,(x+r)*S,(y+r)*S],fill=fill,outline=out,width=ol*S)
def fig(name,hair=None,cap=False,vest=False,shades=False,mouth='flat',sweat=False,angry=False,shirt=(70,100,170),pants=(55,60,85),tie=None,walk=0,brows=True,smirk=False):
    im=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(im)
    cx=256; hy=215
    # legs (walk: 0 neutral, 1/-1 stride)
    sw=walk*55
    for sx,off in ((-1,-sw),(1,sw)):
        hip=(cx+sx*34,650); knee=(cx+sx*34+off*.5,820); foot=(cx+sx*40+off,975)
        limb(d,[hip,knee,foot],pants,34)
        # shoe
        d.ellipse([ (foot[0]-32+ (14 if sx>0 else -14)*0)*S,(foot[1]-12)*S,(foot[0]+46)*S,(foot[1]+30)*S],fill=(30,28,36,255),outline=K,width=6*S) if sx>0 else d.ellipse([(foot[0]-46)*S,(foot[1]-12)*S,(foot[0]+32)*S,(foot[1]+30)*S],fill=(30,28,36,255),outline=K,width=6*S)
    # arms
    sl=(60,66,90) if vest else shirt
    for sx,off in ((-1,sw),(1,-sw)):
        sh=(cx+sx*82,435); el=(cx+sx*112+off*.3,560); hd=(cx+sx*120+off*.7,665)
        limb(d,[sh,el,hd],sl,30)
        circ(d,hd[0],hd[1]+8,24,WHITE,7)
    # torso
    tc=(198,255,42,255) if vest else shirt+(255,)
    d.rounded_rectangle([P(cx-88,395),P(cx+88,670)],radius=34*S,fill=(sl+(255,)) if vest else tc,outline=K,width=8*S)
    if vest:
        d.polygon([P(cx-88,430),P(cx-30,395),P(cx,470),P(cx+30,395),P(cx+88,430),P(cx+88,670),P(cx-88,670)],fill=tc,outline=K)
        d.line([P(cx,470),P(cx,670)],fill=K,width=6*S)
        for y in (520,590):
            d.rectangle([P(cx-88,y),P(cx+88,y+22)],fill=(235,235,235,255),outline=K,width=4*S)
    else:
        d.polygon([P(cx-34,396),P(cx,450),P(cx+34,396),P(cx+18,392),P(cx,420),P(cx-18,392)],fill=WHITE,outline=K)
        if tie: d.polygon([P(cx-9,435),P(cx+9,435),P(cx+15,560),P(cx,585),P(cx-15,560)],fill=tie,outline=K)
    d.rectangle([P(cx-88,640),P(cx+88,672)],fill=(35,30,40,255),outline=K,width=5*S)
    d.rectangle([P(cx-14,644),P(cx+14,668)],fill=(220,190,60,255),outline=K,width=3*S)
    # neck
    d.rectangle([P(cx-22,345),P(cx+22,400)],fill=WHITE,outline=K,width=6*S)
    # ears
    for sx in (-1,1): circ(d,cx+sx*136,hy+10,26,WHITE,7)
    # head
    d.ellipse([P(cx-140,hy-135),P(cx+140,hy+135)],fill=WHITE,outline=K,width=9*S)
    # hair
    if hair:
        d.pieslice([P(cx-146,hy-146),P(cx+146,hy+110)],185,355,fill=hair,outline=K,width=8*S)
    if cap:
        navy=(38,52,108,255)
        d.pieslice([P(cx-150,hy-190),P(cx+150,hy+30)],180,360,fill=navy,outline=K,width=9*S)
        d.rounded_rectangle([P(cx-152,hy-84),P(cx+152,hy-52)],radius=10*S,fill=(25,32,70,255),outline=K,width=7*S)
        circ(d,cx,hy-120,17,(235,200,70,255),5)
    # face
    ey=hy+5; ex=52
    if shades:
        for sx in (-1,1):
            d.rounded_rectangle([P(cx+sx*ex-52,ey-30),P(cx+sx*ex+52,ey+34)],radius=22*S,fill=(18,18,24,255),outline=K,width=6*S)
            d.line([P(cx+sx*ex-34,ey-16),P(cx+sx*ex-6,ey-16)],fill=(120,130,160,255),width=6*S)
        d.line([P(cx-8,ey-8),P(cx+8,ey-8)],fill=K,width=7*S)
    else:
        for sx in (-1,1):
            x=cx+sx*ex
            d.ellipse([P(x-17,ey-24),P(x+17,ey+24)],fill=K)
            d.ellipse([P(x-6+sx*0,ey-16),P(x+8,ey-3)],fill=WHITE)
        if brows:
            by=ey-52
            if angry:
                d.line([P(cx-ex-36,by-14),P(cx-ex+34,by+16)],fill=K,width=11*S); d.line([P(cx+ex+36,by-14),P(cx+ex-34,by+16)],fill=K,width=11*S)
            elif mouth=='worry':
                d.line([P(cx-ex-30,by+14),P(cx-ex+30,by-12)],fill=K,width=9*S); d.line([P(cx+ex+30,by+14),P(cx+ex-30,by-12)],fill=K,width=9*S)
            else:
                d.arc([P(cx-ex-32,by-10),P(cx-ex+32,by+24)],200,340,fill=K,width=8*S); d.arc([P(cx+ex-32,by-10),P(cx+ex+32,by+24)],200,340,fill=K,width=8*S)
    # cheeks + nose
    for sx in (-1,1): d.ellipse([P(cx+sx*92-24,ey+42),P(cx+sx*92+24,ey+72)],fill=(255,205,205,255))
    d.arc([P(cx-12,ey+22),P(cx+12,ey+50)],20,160,fill=K,width=6*S)
    my=hy+92
    if mouth=='smile': d.arc([P(cx-56,my-52),P(cx+56,my+26)],15,165,fill=K,width=9*S)
    elif mouth=='grin':
        d.pieslice([P(cx-62,my-40),P(cx+62,my+44)],0,180,fill=(60,20,30,255),outline=K,width=8*S); d.rectangle([P(cx-52,my+2),P(cx+52,my+12)],fill=WHITE)
    elif mouth=='worry': d.arc([P(cx-46,my+6),P(cx+46,my+60)],195,345,fill=K,width=9*S)
    elif smirk: d.arc([P(cx-20,my-24),P(cx+60,my+20)],10,150,fill=K,width=9*S)
    else: d.line([P(cx-36,my+10),P(cx+36,my+10)],fill=K,width=9*S)
    if sweat:
        sx,sy=cx+118,hy-95
        d.polygon([P(sx,sy-44),P(sx-24,sy+8),P(sx+24,sy+8)],fill=(120,205,255,255),outline=K)
        circ(d,sx,sy+10,24,(120,205,255,255),6)
        d.ellipse([P(sx-10,sy-2),P(sx-1,sy+14)],fill=WHITE)
    im=im.resize((BW,BH),Image.LANCZOS); im.save(f'figs/{name}.png')
B=(70,50,40,255); BL=(30,28,36,255); R=(120,70,40,255)
fig('officer',cap=True,vest=True,mouth='flat',angry=True,walk=0)
fig('officer_a',cap=True,vest=True,mouth='flat',angry=True,walk=1)
fig('officer_b',cap=True,vest=True,mouth='flat',angry=True,walk=-1)
fig('officer_smile',cap=True,vest=True,mouth='smile')
fig('driver_worry',hair=B,mouth='worry',sweat=True,shirt=(70,100,170),tie=(180,40,50,255))
fig('driver_shades',hair=BL,shades=True,mouth='smile',shirt=(70,150,170),smirk=False)
fig('driver_cap',hair=R,mouth='flat',sweat=True,shirt=(130,90,50))
fig('driver_grin',hair=B,mouth='grin',shirt=(220,170,40))
fig('reporter',hair=(150,60,40,255),mouth='smile',shirt=(190,40,50))
print('ok')
