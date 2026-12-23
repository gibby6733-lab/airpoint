import json
w=json.load(open('audio/words.json'))['words']
K=1.08
INS=[(119.7,0.6),(131.6,0.8)]
def M(t): return t/K+sum(d for a,d in INS if t>a)
out=[];inbr=False
for x in w:
    s=x['text']
    if x.get('type')!='word':continue
    if s.startswith('['): inbr=not s.endswith(']'); continue
    if inbr:
        if s.endswith(']'): inbr=False
        continue
    out.append([round(M(x['start']),3),round(M(x['end']),3),s.strip('"')])
DUR=round(M(133.88)+2.2,2)
open('proj/src/words.js','w').write('export const DUR=%s;export const K=%s;export const INS=%s;export const WORDS=%s;'%(DUR,K,json.dumps(INS),json.dumps(out)))
print(DUR,len(out),out[:12])
import subprocess
p=[(0,119.7,.6),(119.7,131.6,.8),(131.6,134,2.2)]
f=''.join(f'[0:a]atrim={a}:{b},asetpts=PTS-STARTPTS,atempo={K},apad=pad_dur={d}[s{i}];' for i,(a,b,d) in enumerate(p))
subprocess.run(['ffmpeg','-y','-v','error','-i','audio/vo_raw.mp3','-filter_complex',f+'[s0][s1][s2]concat=n=3:v=0:a=1,aresample=48000[o]','-map','[o]','-ac','1','audio/vo.wav'],check=True)
