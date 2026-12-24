# usage: mkplan.py <story> <plan.json>   plan: [[n,recipe,[subjects],(opt) {"mx":..,"roll":..}],...]  -> specs_<story>.json, runs framer, mknan -> nan2_<story>.json
import json,sys,subprocess,os
R={'wide':((12,4,60),(-4,3,48)),'push':((8,2,56),(0,1,42)),'low':((8,-6,52),(-6,-8,42)),'high':((-10,16,56),(4,12,48)),
 'macro':((12,0,26),(3,0,17)),'dutch':((10,-3,46),(-5,-3,40)),'sym':((0,0,50),(0,0,50)),'close':((10,2,30),(-4,2,24)),'pull':((0,1,28),(10,4,56))}
R['dutchw']=((10,-3,58,.15),(-5,-3,52,.15))
R['dutch']=((10,-3,46,.15),(-5,-3,40,.15))
TALL="b:0,5.2,-4.5,2,1,1"
story,pf=sys.argv[1],sys.argv[2]; plan=json.load(open(pf)); specs=[]
for e in plan:
    n,r,subs=e[0],e[1],e[2]; ex=e[3] if len(e)>3 else {}
    a,b=R[r]; mk=lambda t,sx:dict(s=sx,az=t[0],el=t[1],fov=t[2],mx=ex.get('mx',.07),**({'roll':t[3]} if len(t)>3 else {}))
    tl=[TALL] if r=='low' else []; subs=subs+tl; sa=subs+ex.get('extraA',[]); specs.append({"n":n,"A":mk(a,sa),"B":mk(b,subs)})
json.dump(specs,open('specs_%s.json'%story,'w'))
env=dict(os.environ,QS='&story=%s&real=1'%story)
subprocess.run(['node','framer.js','specs_%s.json'%story,'anchors_%s.json'%story],env=env,check=True)
f=json.load(open('anchors_%s.json'%story)); o=[None]*(max(e['n'] for e in f)+1)
an=lambda x:dict({"p":x["p"],"l":x["l"],"fov":x["fov"]},**({'roll':x['roll']} if 'roll' in x else {}))
for e in f: o[e['n']]={"a":an(e['A']),"b":an(e['B'])}
json.dump(o,open('nan2_%s.json'%story,'w')); print('nan2 ok',len(o))
