import sys,json,re
# usage: mkcap.py words.json out.json dur   (words: [[text,start,end],...])
ws=json.load(open(sys.argv[1])); dur=float(sys.argv[3]); MAXC=16
ch=[];cur=[]
def flush():
    global cur
    if cur: ch.append(cur); cur=[]
for w in ws:
    t=' '.join(x[0] for x in cur+[w])
    if cur and (len(t)>MAXC or len(cur)>=3): flush()
    cur.append(w)
    if re.search(r'[.,?!]$',w[0]): flush()
flush()
out=[]
for c in ch:
    txt=' '.join(x[0] for x in c).upper().rstrip('.,')
    out.append([txt,c[0][1],0])
for i in range(len(out)): out[i][2]=out[i+1][1] if i+1<len(out) else dur
out[0][1]=0
json.dump([[t,round(a,2),round(b,2)] for t,a,b in out],open(sys.argv[2],'w'))
print(len(out),max(len(t) for t,_,_ in out))
