import json,sys
story=sys.argv[1]
cast={'beer':[['barmaid','drinker'],['brewer','owner'],['woman','man'],['coroner','juror'],['clerk','brewerO']],
'arsenic':[['lady','lord'],['scheele','assistant'],['shopkeeper','customer'],['doctor','patient']],
'prohib':[['flapper','guy'],['chemist','workerP'],['boss','runnerB'],['official','agent'],['norris','assistantM']]}[story]
NSC={'beer':[0,1,2,2,3,4,0],'arsenic':[0,1,2,3,0,3],'prohib':[3,1,2,3,4,4,0]}[story]
box={('beer',0):"b:0,7.0,-9.5,6,2.8,.2"}
out=[]
for n,s in enumerate(NSC):
    c=['c:'+k for k in cast[s]]
    a=c+([box[(story,s)]] if (story,s) in box and n==0 else [])
    sg=1 if n%2==0 else -1
    A={"s":a,"az":9*sg,"el":3,"fov":56 if n%3==0 else 46,"mx":.07}
    B={"s":c,"az":-9*sg,"el":2,"fov":40,"mx":.07}
    out.append({"n":n,"A":A,"B":B})
json.dump(out,open(f'specs_{story}.json','w'))
