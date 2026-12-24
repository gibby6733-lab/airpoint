import json,sys,subprocess
def look(bg,hemi,key,rim,exp,bloom,fog=(34,90)):
    return "{ bg: '%s', fog: ['%s', %d, %d], hemi: %s, key: %s, rim: %s, exp: %s, bloom: %s, env: .1 }"%(bg,bg,fog[0],fog[1],hemi,key,rim,exp,bloom)
WARM=lambda bg,e=.85: look(bg,"['#fff0d8', '#2a2018', .4]","['#ffe8c0', 1.0, [-3, 7, 6]]","['#ffb070', .6, [4, 3, -3]]",e,"[.3, .8, 1.2]")
COOL=lambda bg,e=.85: look(bg,"['#e8fff8', '#1c2c30', .4]","['#d8fff0', .8, [3, 7, 7]]","['#7affc0', .5, [-4, 3, -3]]",e,"[.2, .8, 1.3]")
NIGHT=lambda bg,e=1.2: look(bg,"['#c8d8ff', '#101420', .3]","['#c8d8ff', .8, [-3, 7, 6]]","['#ffb060', .6, [4, 3, -3]]",e,"[.4, .8, 1.1]")
def build(story,alias,file,dur,sets,NB,shots,words,cast_keys,gk,labels):
    # sets: [(fn,label,lookfn)], shots: [(setIdx,(eA,gA),(eB,gB))], cast_keys: per set [keyA,keyB]
    NSC=[s[0] for s in shots]; tl={}
    for n,(k,a,b) in enumerate(shots):
        for ci,key in enumerate(cast_keys[k]):
            e,gs=(a,b)[ci]; tl.setdefault(k,{}).setdefault(key,[]).append((NB[n],e,gs))
    NTL={}
    for k,d in tl.items():
        NTL[str(k)]="{ "+", ".join("%s: [%s]"%(key,", ".join("[%s, '%s', '%s', null, {}]"%(round(t,2),e,g) for t,e,g in ev)) for key,ev in d.items())+" }"
    cfg={"story":story,"alias":alias,"file":file,"dur":dur,
     "sets":[{"fn":f,"look":f,"label":l} for f,l,_ in sets],
     "looks":{f:lk for f,_,lk in sets},
     "skies":{f:[c]*3 for f,_,lk in sets for c in [lk.split("bg: '")[1].split("'")[0]]},
     "NB":NB,"NSC":NSC,"NTL":NTL,"caps":"/tmp/ncap_%s.json"%story,"labels":labels,"inroom":{},"gk":gk,"nan2":None}
    json.dump(cfg,open('cfg_%s.json'%story,'w'),indent=1)
    subprocess.run(['python3','mkcap.py',words,'/tmp/ncap_%s.json'%story,str(dur)],check=True)
P=('proud','present');S=('smug','point');W=('worry','rest');SH=('shock','stop');D=('deadpan','cross');SD=('sad','rest');AW=('awe','present');G=('grit','present');H=('happy','cheer');TH=('think','chin')

import sys
which=sys.argv[1:] 
if 'dance' in which:
  build('dance','DN','scenes_dance.js',33.0,
   [('dstreet','DSTREET',WARM('#1c1610')),('dsquare','DSQUARE',WARM('#1a1410')),('dphys','DPHYS',WARM('#16120e')),('dshrine','DSHRINE',WARM('#161412'))],
   [0,2.8,6.0,9.6,12.8,16.0,19.5,21.0,25.7,28.2,30.7,33.0],
   [(1,AW,SH),(0,H,W),(0,H,SH),(1,SH,SH),(2,S,W),(1,D,SD),(1,SH,SD),(0,SD,SH),(2,S,W),(3,D,SD),(1,D,SD)],'/tmp/vw/w16.json',
   [['troff','burgher'],['dancerA','musician'],['doctor','clerk'],['monk','dancerB']],{"DSTREET":.3,"DSQUARE":.3,"DPHYS":.3,"DSHRINE":.3},["DSTREET","DSQUARE","DPHYS","DSHRINE"])
if 'synod' in which:
  build('synod','SY','scenes_synod.js',32.15,
   [('shall','SHALL',WARM('#1c1610')),('scrypt','SCRYPT',WARM('#14110c')),('sjail','SJAIL',NIGHT('#0c0e14',1.1)),('scouncil','SCOUNCIL',WARM('#1a1610'))],
   [0,3.3,6.4,9.2,12.9,15.2,18.9,22.2,25.4,30.0,32.15],
   [(0,S,W),(1,G,SH),(1,G,SH),(0,S,W),(0,W,W),(0,S,W),(0,D,W),(2,SD,D),(3,P,S),(3,P,S)],'/tmp/vw/w17.json',
   [['stephen','deacon'],['stephen','digger'],['stephenJ','jailer'],['pope2','pope3']],{"SHALL":.3,"SCRYPT":.3,"SJAIL":.3,"SCOUNCIL":.3},["SHALL","SCRYPT","SJAIL","SCOUNCIL"])
if 'emu' in which:
  build('emu','EM','scenes_emu.js',32.9,
   [('efield','EFIELD',WARM('#16120a',.62)),('ecamp','ECAMP',WARM('#16160c')),('ebarn','EBARN',WARM('#1a1208')),('eoffice','EOFFICE',WARM('#14140e'))],
   [0,3.3,7.2,11.2,15.6,19.5,23.8,28.0,29.6,32.9],
   [(0,G,SH),(1,P,SH),(2,W,W),(0,SH,W),(3,D,W),(3,D,W),(1,P,SH),(2,W,G),(0,G,W)],'/tmp/vw/w18.json',
   [['gunnerF','farmerF'],['meredith','gunner'],['farmer','sergeant'],['minister','clerk']],{"EFIELD":.12,"ECAMP":.3,"EBARN":.3,"EOFFICE":.3},["EFIELD","ECAMP","EBARN","EOFFICE"])
if 'urine' in which:
  build('urine','UR','scenes_urine.js',33.45,
   [('ufullery','UFULLERY',WARM('#1a140e')),('upalace','UPALACE',WARM('#18120e',.58)),('uforum','UFORUM',WARM('#1a1610',.7)),('utax','UTAX',WARM('#16120c'))],
   [0,2.9,6.6,10.4,13.8,17.4,20.4,25.0,28.4,31.2,33.45],
   [(0,P,S),(0,P,S),(0,P,S),(1,S,SH),(1,S,SH),(1,S,SH),(1,S,SH),(2,W,D),(3,S,SD),(3,S,SD)],'/tmp/vw/w19.json',
   [['fuller','tanner'],['vesp','titus'],['citizen','senator'],['collector','payer']],{"UFULLERY":.3,"UPALACE":.3,"UFORUM":.2,"UTAX":.3},["UFULLERY","UPALACE","UFORUM","UTAX"])
if 'pigwar' in which:
  build('pigwar','PW','scenes_pigwar.js',33.0,
   [('pgarden','PGARDEN',WARM('#16120c')),('pcompany','PCOMPANY',WARM('#1a1008')),('pcamp','PCAMP',WARM('#12140e')),('pship','PSHIP',WARM('#14100a'))],
   [0,3.9,7.2,10.6,13.0,16.3,19.0,21.8,24.3,27.9,31.0,33.0],
   [(0,AW,SH),(0,G,SH),(0,G,SH),(1,G,W),(1,G,W),(2,G,SH),(3,S,W),(2,G,SH),(3,S,W),(0,SD,SH),(0,SD,SH)],'/tmp/vw/w20.json',
   [['cutlar','griffin'],['griffinC','clerkC'],['pickett','soldier'],['captain','sailor']],{"PGARDEN":.3,"PCOMPANY":.3,"PCAMP":.3,"PSHIP":.3},["PGARDEN","PCOMPANY","PCAMP","PSHIP"])
