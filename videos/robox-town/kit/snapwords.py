# move words whose timestamp falls inside measured silence back into the speech before it
import json,subprocess,numpy as np
a=np.frombuffer(subprocess.run('ffmpeg -v error -i audio/vo_raw.mp3 -ac 1 -ar 16000 -f f32le -'.split(),capture_output=True).stdout,np.float32)
e=np.array([20*np.log10(np.sqrt((a[i:i+160]**2).mean())+1e-5) for i in range(0,len(a)-160,160)])
sil=[];st=None
for i,v in enumerate(list(e)+[0]):
    if v<-45 and st is None: st=i
    if v>=-45 and st is not None:
        if i-st>=9: sil.append((st/100,i/100))
        st=None
d=json.load(open('audio/words.json'));W=d['words'];sp=[];br=False
for x in W:
    t=x['text']
    if t.startswith('['): br=not t.endswith(']');continue
    if br: br=not t.endswith(']');continue
    sp.append(x)
n=0
for k,x in enumerate(sp):
    o=x['start']
    for s0,s1 in sil:
        if s0-.12<=x['start']<s1-.06 and (s1-x['start']>.12):
            nxt=sp[k+1]['start'] if k+1<len(sp) else 1e9
            if x['text'][-1] in '.,' and nxt>=s1-.15:   # last word before the pause
                prev=sp[k-1]; ln=min(.42,.09*len(x['text'].strip('.,'))+.05)
                x['start']=max(s0-ln,prev['start']+.1); x['end']=s0; prev['end']=min(prev['end'],x['start'])
            else: x['start']=s1-.02; x['end']=max(x['end'],s1+.1)
            break
    if abs(o-x['start'])>.05: n+=1; print(x['text'],round(o,2),'->',round(x['start'],2),end=' | ')
print('\nmoved',n,'monotonic',all(sp[i]['start']<=sp[i+1]['start'] for i in range(len(sp)-1)))
json.dump(d,open('audio/words_fixed.json','w'))
