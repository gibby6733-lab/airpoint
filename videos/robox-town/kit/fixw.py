import json
d=json.load(open('audio/words_fixed.json'));w=d['words']
for i in range(1,len(w)):
    if w[i]['start']<w[i-1]['start']+.06: w[i]['start']=round(w[i-1]['start']+.06,2)
for i,x in enumerate(w):
    nx=w[i+1]['start'] if i+1<len(w) else 1e9
    x['end']=round(max(min(x['end'],nx),min(x['start']+.22,nx)),2)
json.dump(d,open('audio/words_fixed.json','w'))
print('monotonic',all(w[i]['start']<w[i+1]['start'] for i in range(len(w)-1)))
L='';t0=None
for i,x in enumerate(w):
    if t0 is None: t0=x['start']
    L+=x['text']+' '
    if x['text'][-1] in '.?,' : print(f"{t0:.2f}-{x['end']:.2f} {L}",end=f" |gap {w[i+1]['start']-x['end']:.2f}\n" if i+1<len(w) else '\n');L='';t0=None
