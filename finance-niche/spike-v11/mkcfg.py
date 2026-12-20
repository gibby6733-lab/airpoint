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
# 12 molasses
build('molasses','ML','scenes_molasses.js',27.9,
 [('nend','NEND',WARM('#1c1610')),('tank','TANK',WARM('#16120e')),('surge','SURGE',WARM('#1a1410')),('mop','MOP',WARM('#1a1612'))],
 [0,3.4,9.2,13.2,17.7,21.4,23.2,27.9],
 [(0,AW,W),(1,P,W),(2,SH,SH),(2,SH,W),(0,SD,SD),(3,G,D),(2,SH,D)],'/tmp/words12.json',
 [['newsboy','woman'],['foreman','worker'],['runner','runnerW'],['mopper','boss']],{"NEND":.3,"TANK":.3,"SURGE":.3,"MOP":.3},["NEND","TANK","SURGE","MOP"])
# 13 beer
build('beer','BR','scenes_beer.js',28.8,
 [('pub','PUB',WARM('#1a100a')),('brewery','BREWERY',WARM('#18100a')),('giles','GILES',WARM('#1a1410')),('inquest','INQUEST',WARM('#141010')),('taxoff','TAXOFF',WARM('#141812'))],
 [0,2.9,10.2,14.4,17.9,20.9,24.0,28.8],
 [(0,P,S),(1,W,S),(2,SH,SH),(2,SH,SD),(3,D,W),(4,D,S),(0,H,P)],'/tmp/words13.json',
 [['barmaid','drinker'],['brewer','owner'],['woman','man'],['coroner','juror'],['clerk','brewerO']],{"PUB":.3,"BREWERY":.3,"GILES":.3,"INQUEST":.3,"TAXOFF":.3},["PUB","BREWERY","GILES","INQUEST","TAXOFF"])
# 14 arsenic
build('arsenic','AR','scenes_arsenic.js',30.3,
 [('parlour','GRNRM',WARM('#1a1610')),('slab','SLAB',WARM('#14100c')),('goods','GOODS',WARM('#1a1812')),('surgery','SURGERY',COOL('#101a18'))],
 [0,3.3,9.8,15.0,19.6,25.3,30.3],
 [(0,P,S),(1,P,AW),(2,P,AW),(3,W,SD),(0,S,P),(3,W,SD)],'/tmp/words14.json',
 [['lady','lord'],['scheele','assistant'],['shopkeeper','customer'],['doctor','patient']],{"GRNRM":.3,"SLAB":.3,"GOODS":.3,"SURGERY":.3},["GRNRM","SLAB","GOODS","SURGERY"])
# 15 prohibition
build('prohib','PH','scenes_prohib.js',28.7,
 [('speak','SPEAK',WARM('#140c0a')),('plant','PLANT',COOL('#101614')),('ware','WARE',NIGHT('#0a0c12')),('office','OFFICE',WARM('#14140e')),('morgue','MORGUE',COOL('#10181a'))],
 [0,3.9,8.5,12.0,15.3,21.1,24.5,28.7],
 [(3,S,D),(1,P,D),(2,S,G),(3,S,D),(4,G,W),(4,G,SD),(0,S,W)],'/tmp/words15.json',
 [['flapper','guy'],['chemist','workerP'],['boss','runnerB'],['official','agent'],['norris','assistantM']],{"SPEAK":.3,"PLANT":.3,"WARE":.3,"OFFICE":.3,"MORGUE":.3},["SPEAK","PLANT","WARE","OFFICE","MORGUE"])
