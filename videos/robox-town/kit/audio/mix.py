import subprocess,numpy as np,json,re,sys
from scipy.signal import butter,sosfiltfilt
import os
CF=json.load(open("../cfg.json"))
SR=48000;DUR=int(float(re.search(r'DUR=([\d.]+)',open('../proj/src/words.js').read())[1])*30)/30;N=int(round(DUR*SR));K=1.04
INS=CF['INS']
T=lambda u:u/K+sum(d for a,d in INS if u>a)
def L(f,ch=2):
    a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac',str(ch),'-ar','48000','-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(float)
    return a.reshape(-1,ch)
db=lambda x:10**(x/20)
rms=lambda a:20*np.log10(np.sqrt((a**2).mean())+1e-9)
S={}
def load(n,f,on=0,end=None,pk=-6):
    a=L(f'sfx/{f}.mp3')[int(on*SR):int(end*SR) if end else None].copy()
    k=min(len(a),240);a[:k//2]*=np.linspace(0,1,k//2)[:,None]
    f_=min(len(a)//4,int(.3*SR));a[-f_:]*=np.linspace(1,0,f_)[:,None]
    S[n]=a/abs(a).max()*db(pk)
load('boom','240e5b47',.03);load('bigboom','d106e784',.04);load('pop','5c5c3085',.03,pk=-7);load('whA','558b9994');load('whB','f040a2a4',0,1,pk=-8);load('thump','8550de9e')
PEAK={'whA':1.38,'whB':.25,'riser':1.05}
def sub(f0,f1,d):
    t=np.arange(int(d*SR))/SR;f=f1+(f0-f1)*np.exp(-t*9);x=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*4.2/d)*np.minimum(1,t/.004)
    return np.repeat(np.tanh(1.6*x)[:,None],2,1)*db(-6)
S['thud']=sub(120,46,.55);S['deep']=sub(95,34,1.5)
C=[]
def c(u,n,g=0,pan=0,d=0):
    if (n=='whB' and g<=-9): return
    C.append((T(u)+d,n,g,pan))
exec(open('cues.py').read())
sfx=np.zeros((N+SR*30,2))
for t,n,g,p in C:
    a=S[n]*db(g)*np.array([min(1,1-p),min(1,1+p)]);i=int((t-PEAK.get(n,0))*SR)
    if i<0:a=a[-i:];i=0
    sfx[i:i+len(a)]+=a
sfx=sfx[:N]
vo=np.zeros((N,2));v=L('vo.wav',1)[:N];vo[:len(v)]=v
def bed(f,t0,t1,xf,off=0):
    a=L(f)[int(off*SR):];n=int((t1-t0)*SR);assert len(a)>=n,(f,len(a)/SR,n/SR)
    a=a[:n].copy();a*=db(-20-rms(a));k=int(xf*SR);a[:k]*=np.linspace(0,1,k)[:,None]**.5;a[-k:]*=np.linspace(1,0,k)[:,None]**.5
    o=np.zeros((N,2));i=int(t0*SR);o[i:i+n]=a[:N-i];return o
X=T(XB);Y=T(YB)
mus=bed('bedA.mp3',0,X+.6,.05)+bed('bedB.mp3',X-.3,Y+.4,.8)+bed('bedA.mp3',Y-.3,DUR,.5)
env=np.ones(N);tt=np.arange(N)/SR
DIPS=[(T(a)-.05+x0,T(a)+d-.02+x1) for a,d,x0,x1 in DP]
for a,b in DIPS: env=np.minimum(env,np.clip(np.maximum((a-tt)/.12,(tt-b)/.08),0,1))
fo=np.clip((DUR-tt)/.3,0,1)
def box(x,w):
    q=np.concatenate([[0],np.cumsum(np.pad(x,(w//2,w-w//2-1)))]);return np.maximum((q[w:]-q[:-w])/w,0)
w=int(.05*SR);pw=box(vo[:,0]**2,w)**.5;act=box((pw>db(-38)).astype(float),int(.3*SR))
gate=(pw>db(-46)).astype(float);wl=int(1.3*SR)
lv=10*np.log10(box(vo[:,0]**2*gate,wl)/(box(gate,wl)+1e-3)+1e-9)
g=np.where(box(gate,wl)>.08,np.clip((-20.4-lv)*.45,-2.5,6),np.nan);ix=np.arange(N)[::480];gg=g[::480];ok=~np.isnan(gg)
g=box(np.interp(np.arange(N),ix[ok],gg[ok]),int(.25*SR));print('vo gain',[(t,round(float(g[int(t*SR)]),1)) for t in range(5,int(DUR),12)])
vo=vo*db(g)[:,None]
act_db=20*np.log10(np.sqrt((vo[pw>db(-38)]**2).mean()))
mus=mus*db(act_db-13.5+20)*(1+.35*(1-act))[:,None]*env[:,None]*fo[:,None]
sfx=sfx*db(act_db+15.5)*(1-.3*act)[:,None]*(.2+.8*env)[:,None]*fo[:,None]
lo=sosfiltfilt(butter(3,220,fs=SR,output='sos'),sfx,axis=0);hi=sfx-lo
bp=butter(2,[300,4500],'band',fs=SR,output='sos')
bv=sosfiltfilt(bp,vo[:,0]);bs=sosfiltfilt(bp,sfx.mean(1))
W=json.loads(re.search(r'WORDS=(\[\[.*?\]\])',open('../proj/src/words.js').read())[1])
G=np.zeros(N)
for a,b,_ in W:
    i,j=int(a*SR),int(b*SR);need=rms(bs[i:j])-rms(bv[i:j])+7
    if need>0:
        i,j=max(0,i-1200),min(N,j+1200);G[i:j]=np.maximum(G[i:j],min(need,20))
G=box(G,2400);sfx=lo+hi*db(-G)[:,None];mix=vo+mus+sfx
print('cues',len(C),'per10s',round(len(C)/DUR*10,1),'vo',round(act_db,1),'thuds',sum(n in('thud','deep','boom','bigboom') for _,n,_,_ in C),'unused',set(S)-{n for _,n,_,_ in C})
for a,b in DIPS: print('dip',round(a,2),round(rms(mix[int((a+.15)*SR):int((b-.05)*SR)]),1))
for n,x in(('mix',mix),('mus',mus),('sfxbus',sfx),('vol',vo)):
    subprocess.run(['ffmpeg','-v','error','-y','-f','f64le','-ac','2','-ar','48000','-i','-','-c:a','pcm_f32le',n+'.wav'],input=x.tobytes(),check=True)
