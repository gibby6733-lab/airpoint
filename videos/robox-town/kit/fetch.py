"""Run in an episode folder: download this episode's voice, music, word times and sound effects.

The signed links are read from this session's own transcript, so nothing has to be retyped. First call the
ElevenLabs status tool (voice, bedA, bedB, transcript) and the Higgs download_sound_effect tool (every id in
cfg "sfx"), then run this. Links expire: call the tools again if a download fails.
cfg.json: sp, tr, A, B = ElevenLabs generation ids; sfx = first 8 characters of each effect id.
"""
import glob,json,os,re,subprocess
import numpy as np
c=json.load(open('cfg.json'));os.makedirs('audio/sfx',exist_ok=True)
L=[l for p in glob.glob(os.path.expanduser('~/.claude/projects/**/*.jsonl'),recursive=True) for l in open(p,errors='ignore') if 'elevenlabsusercontent' in l or 'spoken_duration_secs' in l or 'pdn.epidemicsound' in l]
s=''.join(L)
for _ in range(3): s=s.replace('\\\\','\\')
s=s.replace('\\"','"').replace('\\u0026','&')
get=lambda u,o:subprocess.run(['curl','-sSf','--retry','3','-o',o,u]).returncode
for i,n in((c['sp'],'vo_raw'),(c['A'],'bedA'),(c['B'],'bedB')):
    if os.path.exists(f'audio/{n}.mp3'): continue
    m=re.findall(r'"(https://elevenlabsusercontent[^"\\]+/'+i+r'/content\.mp3\?[^"\\]+)"',s);print(n,get(m[-1],f'audio/{n}.mp3') if m else 'NO LINK YET')
if not os.path.exists('audio/words.json'):
    best=[None]
    def walk(o):
        if isinstance(o,dict): [walk(v) for v in o.values()]
        elif isinstance(o,list): [walk(v) for v in o]
        elif isinstance(o,str) and 'spoken_duration_secs' in o and c['tr'] in o:
            try: best[0]=json.loads(o)['transcripts'][0]['words']
            except Exception: pass
    for l in L:
        if 'spoken_duration_secs' in l and c['tr'] in l: walk(json.loads(l))
    if best[0]: json.dump({'words':best[0]},open('audio/words.json','w'))
    print('words',len(best[0] or []))
J={m[1][:8]:m[2] for m in re.finditer(r'"id":"epidemic_sound:([0-9a-f-]{36})"[^{}]*?"url":"(https://pdn[^"\\]+)"',s)}
for a in c['sfx']:
    f=f'audio/sfx/{a}.mp3'
    if not os.path.exists(f) and a in J: get(J[a],f)
    if not os.path.exists(f): print('MISSING sfx',a);continue
    x=np.abs(np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','8000','-f','f32le','-'],capture_output=True).stdout,np.float32));w=400
    e=np.array([x[i:i+w].max() for i in range(0,len(x)-w,w)]);e/=e.max();on=next(i for i,q in enumerate(e) if q>.12)
    print(a,'length',round(len(x)/8000,1),'starts',round(on*.05,2),'peak',round(int(e.argmax())*.05,2))
