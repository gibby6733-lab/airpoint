import json,subprocess
w=json.load(open('audio/words_fixed.json'))['words']
K=1.04;END=104.8;TAIL=2.6
INS=[(4.6,1.0),(62.25,.7),(70.7,1.0),(97.8,.6),(103.2,.9)]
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
