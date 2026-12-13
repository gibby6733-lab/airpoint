import json, os
S='/tmp/claude-0/s/552804862114/scratchpad'
log=json.load(open(os.environ.get('LOGF',S+'/logF.json'))); import os; FPS=int(os.environ.get('FPS','24'))
W=[l.split() for l in open(S+'/words.txt')]
hot={'secret','envelope','envelopes','blank','him','silent','nothing'}
F='/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'
THIN=os.environ.get('THIN')=='1'  # THIN=1: small, quiet captions (reference-video style)
STYLE='fontsize=64:borderw=4:bordercolor=black@0.85:' if THIN else 'fontsize=92:borderw=9:bordercolor=black:shadowx=3:shadowy=4:shadowcolor=black@0.6:'
out=[]
for i,(w,a,b) in enumerate(W):
    a=float(a); b=float(b); nxt=float(W[i+1][1]) if i+1<len(W) else b+.3
    t0=a; t1=max(b+.06,min(nxt-.01,b+.4)) 
    fr=log[int(t0*FPS):int(t1*FPS)+1] or [log[-1]]
    ymax=max(l['ymax'] for l in fr); ymin=min(l['ymin'] for l in fr)
    top=0.5-ymax/2; bot=0.5+ymin/2
    if bot>=top and bot>0.17: yc=1-bot/2
    elif top>0.17: yc=top/2
    else: yc=0.5
    yc=min(max(yc,0.11),0.89)
    clean=w.strip('.,?!').lower(); col='0xffd23a' if clean in hot else 'white'
    tx=w.replace("'","’").replace(',','\\,').replace('...','…').replace(':','\\:')
    out.append(f"drawtext=fontfile={F}:text='{tx}':fontcolor={col}:{STYLE}x=(w-text_w)/2:y=h*{yc:.4f}-text_h/2:enable='between(t,{t0:.2f},{t1:.2f})'")
open(S+'/vfE.txt','w').write(','.join(out)); print(len(out))
