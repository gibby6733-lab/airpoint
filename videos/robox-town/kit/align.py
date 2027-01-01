"""Run in an episode folder: free word times. Aligns script.txt to audio/vo_raw.mp3 (pip install pocketsphinx), writes audio/words.json.
Use instead of a paid transcript, then run snapwords.py and timing.py."""
import json,os,re,subprocess,sys
sys.path.append(os.environ.get('ALIGN_LIB',''))
from pocketsphinx import Decoder
txt=re.sub(r'\[.*?\]','',open('script.txt').read());W=[w for w in txt.split() if re.search(r'\w',w)]
pcm=subprocess.run(['ffmpeg','-v','error','-i','audio/vo_raw.mp3','-ac','1','-ar','16000','-f','s16le','-'],capture_output=True).stdout
dec=Decoder(samprate=16000,beam=1e-80,wbeam=1e-60,pbeam=1e-80,loglevel='FATAL')
EXTRA={"baker's":'B EY K ER Z',"mayor's":'M EY ER Z',"doug's":'D AH G Z',"duck's":'D AH K S','shrugged':'SH R AH G D','waffles':'W AA F AH L Z','milo':'M AY L OW','pip':'P IH P'}
n=[]
for w in W:
    q=re.sub(r"[^a-z'-]",'',w.lower()).strip("'-")
    if '-' in q:   # fifty-nine: join the parts' sounds
        ph=' '.join(dec.lookup_word(p) for p in q.split('-'));q=q.replace('-','')
        if dec.lookup_word(q) is None: dec.add_word(q,ph,True)
    elif dec.lookup_word(q) is None and q in EXTRA: dec.add_word(q,EXTRA[q],True)
    n.append(q)
miss=[w for w in n if dec.lookup_word(w) is None]
if miss: sys.exit(f'add these to EXTRA: {miss}')
dec.set_align_text(' '.join(n));dec.start_utt();dec.process_raw(pcm,full_utt=True);dec.end_utt()
s=[x for x in dec.seg() if not re.match(r'<|\[|\+',x.word)];assert len(s)==len(W),(len(s),len(W))
json.dump({'words':[{'text':w,'start':round(x.start_frame/100+.12,2),'end':round(x.end_frame/100+.05,2)} for w,x in zip(W,s)]},open('audio/words.json','w'))
print(len(W),'words, last ends',round(s[-1].end_frame/100,2))
