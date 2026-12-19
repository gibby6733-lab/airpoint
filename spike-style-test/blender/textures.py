from PIL import Image, ImageDraw
def facade(name, base, win, trim):
    S=256; im=Image.new('RGB',(S,S),base); d=ImageDraw.Draw(im)
    for i in range(2):
        for j in range(2):
            x=14+i*128; y=22+j*128
            d.rectangle([x-4,y-4,x+96+4,y+84+4],fill=trim)
            d.rectangle([x,y,x+96,y+84],fill=win)
            d.rectangle([x,y,x+96,y+30],fill=tuple(min(255,c+40) for c in win))
            d.line([(x+48,y),(x+48,y+84)],fill=trim,width=4)
    d.rectangle([0,S-10,S,S],fill=trim)
    im.save(f'tex_{name}.png')
facade('teal',(31,160,138),(40,70,95),(235,240,230))
facade('brick',(181,69,47),(45,55,85),(240,225,200))
facade('cream',(232,205,160),(60,85,110),(150,95,60))
facade('glass',(80,140,190),(35,70,120),(150,190,220))
