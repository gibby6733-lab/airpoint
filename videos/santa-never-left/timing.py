import json,subprocess
w=json.load(open('audio/words_fixed.json'))['words']
w2={(20.73):20.46}
for i,x in enumerate(w):
    if x['text']=='ho' and abs(x['start']-20.73)<.01: x['start']=20.46;x['end']=20.68
    if x['text']=='black': x['start']=92.12;x['end']=92.38
    if x['text']=='boot.': x['start']=92.4
K=1.04;END=107.2;TAIL=2.3
INS=[(60.2,.65),(68.5,1.0),(79.3,.7),(100.05,.45),(100.85,.55),(106.2,.55)]
def M(t): return t/K+sum(d for a,d in INS if t>a)
out=[];br=False
for x in w:
    s=x['text']
    if s.startswith('['): br=not s.endswith(']'); continue
    if br: br=not s.endswith(']'); continue
    out.append([round(M(x['start']),3),round(M(x['end']),3),s])
DUR=round(M(END)+TAIL,2)
open('proj/src/words.js','w').write('export const DUR=%s;export const K=%s;export const INS=%s;export const WORDS=%s;'%(DUR,K,json.dumps(INS),json.dumps(out)))
c=[0]+[a for a,_ in INS]+[END];d=[x for _,x in INS]+[TAIL]
f=''.join(f'[0:a]atrim={c[i]}:{c[i+1]},asetpts=PTS-STARTPTS,atempo={K},afade=t=in:d=0.01,apad=pad_dur={d[i]}[s{i}];' for i in range(len(d)))
subprocess.run(['ffmpeg','-y','-v','error','-i','audio/vo_raw.mp3','-filter_complex',f+''.join(f'[s{i}]' for i in range(len(d)))+f'concat=n={len(d)}:v=0:a=1,aresample=48000[o]','-map','[o]','-ac','1','audio/vo.wav'],check=True)
print(DUR,int(DUR*30),len(out),[round(M(a),2) for a,_ in INS])
