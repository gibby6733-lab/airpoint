import json,sys
f=json.load(open(sys.argv[1])); o=[None]*(max(e['n'] for e in f)+1)
an=lambda x:{"p":x["p"],"l":x["l"],"fov":x["fov"]}
for e in f: o[e['n']]={"a":an(e['A']),"b":an(e['B'])}
json.dump(o,open(sys.argv[2],'w'))
