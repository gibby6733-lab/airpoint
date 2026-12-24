import subprocess,numpy as np,json,re,sys
from scipy.signal import butter,sosfiltfilt
SR=48000;DUR=3227/30;N=int(round(DUR*SR));K=1.04
INS=[(4.6,1.0),(62.25,.7),(70.7,1.0),(97.8,.6),(103.2,.9)]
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
load('boom','240e5b47',.03);load('bigboom','d106e784',.04)
load('boing','02cdb2cf',.08,pk=-9);load('quack','5cbe9f2f',.22);load('moo','8baaa0dc',1.0,3.4,pk=-8);load('moo2','8baaa0dc',5.5,8.4,pk=-9)
load('clink','4b3cd12d',.08,pk=-8);load('rat1','8e5b6963',.3,2.0,pk=-8);load('rat2','8e5b6963',3.5,5.2,pk=-7);load('rat3','8e5b6963',2.0,3.5,pk=-8)
load('sleigh','2c03a95d',.08,1.5,pk=-9);load('sleigh2','2c03a95d',2.0,4.7,pk=-10)
load('shim','11f6b5c0',.3,6,pk=-8);load('pop','e46407b9',0,pk=-9);load('thump','8550de9e',.02)
load('crank','12c5a9b3',0,.5,pk=-8);load('click','983026da',.22,pk=-6);load('wind','7c3d2edb',3.2,8,pk=-9);load('wind2','7c3d2edb',9,13.8,pk=-9)
load('bell','7308e2f0',.45,5,pk=-6);load('power','a6a9eef8',0,1.2,pk=-8);load('paper','e79678b6',.05,1.7,pk=-9);load('paper2','e79678b6',1.6,2.8,pk=-9)
load('rumble','7963f0f3',1.9,5.5);load('riser','34b7b0fb',0,2.2,pk=-7);load('snif','e0ecd5d3',39.6,41,pk=-9);load('snif2','e0ecd5d3',0,1.6,pk=-9)
load('fall','c598a1f2',pk=-10);load('kach','6caad476',pk=-9);load('whA','558b9994');load('whB','f040a2a4',0,1,pk=-8)
PEAK={'whA':1.38,'whB':.25,'riser':1.05}
def sub(f0,f1,d):
    t=np.arange(int(d*SR))/SR;f=f1+(f0-f1)*np.exp(-t*9);x=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*4.2/d)*np.minimum(1,t/.004)
    return np.repeat(np.tanh(1.6*x)[:,None],2,1)*db(-6)
S['thud']=sub(120,46,.55);S['deep']=sub(95,34,1.5)
C=[]
def c(u,n,g=0,pan=0,d=0):
    if (n=='whB' and g<=-8) or (n=='thud' and g<=-7) or (n=='pop' and g<=-8): return
    C.append((T(u)+d,n,g,pan))
# hook + first shake
c(0,'boom',-1);c(0,'thud',-2);c(1.7,'shim',-11);c(2.62,'whB',-4);c(2.95,'clink',-5);c(3.1,'thud',-5)
c(3.65,'whB',-6,-.4);c(3.85,'whB',-6,.4);c(4.05,'rat3',-9);c(4.6,'bigboom',0);c(4.6,'deep',0);c(4.6,'rat2',-3,d=.02);c(4.6,'whA',-4,d=.75);c(4.6,'moo',-9,.3,d=.2);c(4.6,'thud',-1,d=.45)
c(5.1,'pop',-6);c(5.2,'pop',-6,.3);c(6.05,'whB',-10);c(7.15,'whB',-9);c(8.48,'boom',0);c(8.48,'thud',0);c(8.48,'deep',-3)
c(9.35,'whB',-8);c(9.35,'sleigh',-9)
for i in range(4): c(11.26+i*.29,'crank',-5+(i%2),.2);c(11.26+i*.29,'thud',-11)
c(12.9,'moo2',-9);c(13.45,'click',0);c(13.45,'thud',-8);c(14.6,'whB',-9);c(15.12,'clink',-2);c(15.12,'thud',-7);c(15.5,'click',-5)
c(16.36,'pop',-5);c(16.36,'thud',-7);c(17.85,'whA',-3,d=.12);c(17.85,'boing',-8);c(18.7,'wind',-9);c(19.05,'thud',-5);c(20.6,'boing',-12)
c(21.04,'whB',-8);c(21.6,'pop',-7);c(22.95,'quack',-3);c(23.65,'whB',-9);c(24.6,'crank',-6);c(25.4,'click',-4)
c(26.0,'rat1',-7);c(26.78,'boom',-1);c(26.78,'thud',0);c(27.1,'boing',-10);c(27.7,'whB',-8);c(28.9,'wind2',-13);c(29.45,'pop',-8)
c(29.8,'kach',-6);c(31.2,'thud',-6);c(32.7,'whB',-7);c(33.1,'thud',-3);c(33.1,'boom',-8)
c(33.8,'whA',-5);c(34.4,'rat3',-9);c(35.6,'whB',-9);c(36.45,'crank',-1);c(36.45,'thud',-4);c(36.75,'sleigh',-9)
# christmas problem
c(37.28,'sleigh2',-8);c(38.5,'thud',-6);c(39.65,'deep',-1);c(39.65,'boom',-5);c(40.6,'whA',-5);c(41.05,'thud',0);c(41.05,'boom',-3);c(41.05,'sleigh',-6)
for i in range(5): c(42.01+i*.1,'pop',-4,-.4+i*.2)
c(42.72,'clink',-8);c(43.12,'whB',-4);c(43.2,'fall',-13);c(43.7,'paper',-4);c(45.42,'paper2',-4);c(45.42,'whB',-10);c(49.0,'pop',-8);c(49.7,'boing',-13)
c(49.93,'deep',-4);c(49.93,'whB',-7);c(51.6,'pop',-9);c(52.4,'whB',-9);c(52.95,'power',-5);c(52.95,'pop',-3);c(53.1,'thud',-5)
for i in range(6): c(53.9+i*.33,'clink',-12+i*.4,(-1)**i*.4)
c(55.5,'thud',-6);c(56.2,'whB',-10);c(56.9,'clink',-9)
c(57.2,'sleigh2',-10);c(58.64,'whB',-8);c(59.2,'power',-9);c(60.64,'thud',0);c(60.64,'power',-3);c(60.64,'boom',-4);c(61.6,'thud',0);c(61.6,'power',-3,.2);c(61.6,'boom',-3)
# midnight
c(62.25,'bell',-2,d=.72);c(62.25,'deep',-4,d=.72);c(63.3,'rumble',-6);c(64.0,'deep',-1);c(64.65,'whB',-9);c(65.5,'moo',-15,.4);c(66.32,'whB',-10);c(67.0,'quack',-9)
c(67.86,'rumble',-7);c(68.0,'clink',-6);c(68.72,'deep',-3);c(69.22,'whB',-9);c(70.24,'shim',-11);c(70.24,'thud',-5)
c(70.96,'snif2',-6);c(72.3,'snif',-5);c(72.46,'whB',-13);c(74.1,'whB',-12);c(75.05,'shim',-11);c(75.7,'wind',-13);c(77.2,'snif2',-9)
c(77.6,'whA',-5);c(78.4,'sleigh',-8);c(80.08,'power',-6);c(80.08,'thud',-2);c(80.4,'power',-6,.2);c(80.4,'thud',-1);c(80.45,'shim',-8);c(80.6,'sleigh2',-9)
c(82.2,'thump',-7);c(83.3,'clink',-10);c(83.5,'wind2',-15);c(84.7,'shim',-13);c(85.42,'whB',-12);c(87.4,'sleigh',-12)
c(88.3,'whB',-10);c(88.64,'pop',-3);c(88.64,'thud',-5);c(89.1,'fall',-6);c(90.0,'thump',0);c(90.0,'thud',0);c(90.0,'boom',-5)
c(90.95,'shim',-9);c(92.8,'thud',-8);c(93.5,'whB',-9);c(94.4,'whB',-9);c(95.23,'rumble',-8);c(96.7,'deep',-3);c(97.28,'bigboom',-1);c(97.28,'deep',0)
c(97.8,'whA',-5,d=.6);c(98.35,'whB',-7,d=.35);c(98.92,'thud',-3);c(99.84,'riser',-11,d=1.0);c(100.4,'whA',-6);c(100.9,'deep',-3);c(101.9,'rumble',-13)
c(103.2,'clink',-12,d=-.5);c(104.4,'rat1',-12)
e=T(102.85)+2.35/K; C+= [(e,'bigboom',1,0),(e,'deep',0,0),(e,'rat2',-3,0),(e+.25,'whA',-3,0),(e+.35,'quack',-1,.3),(e+.6,'moo',-9,-.3),(e+.75,'thud',-1,0)]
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
X=T(62.25)+.35;Y=T(90.95)
mus=bed('bedA.mp3',0,X+.3,.05)+bed('bedB.mp3',X-.3,Y+.5,.6)+bed('bedB.mp3',Y-.5,DUR,1.0,off=69.5-(DUR-Y+.5))
env=np.ones(N);tt=np.arange(N)/SR
DIPS=[(T(62.25)+.02,T(62.25)+.70),(T(70.7),T(70.7)+.95),(T(97.8)-.15,T(97.8)+.5),(T(103.2)+.05,T(103.2)+.95)]
for a,b in DIPS: env=np.minimum(env,np.clip(np.maximum((a-tt)/.12,(tt-b)/.08),0,1))
fo=np.clip((DUR-tt)/.3,0,1)
def box(x,w):
    q=np.concatenate([[0],np.cumsum(np.pad(x,(w//2,w-w//2-1)))]);return np.maximum((q[w:]-q[:-w])/w,0)
w=int(.05*SR);pw=box(vo[:,0]**2,w)**.5;act=box((pw>db(-38)).astype(float),int(.3*SR))
gate=(pw>db(-46)).astype(float);wl=int(1.3*SR)
lv=10*np.log10(box(vo[:,0]**2*gate,wl)/(box(gate,wl)+1e-3)+1e-9)
g=np.where(box(gate,wl)>.08,np.clip((-20.4-lv)*.45,-2.5,6),np.nan);ix=np.arange(N)[::480];gg=g[::480];ok=~np.isnan(gg)
g=box(np.interp(np.arange(N),ix[ok],gg[ok]),int(.25*SR));print('vo gain',[(t,round(float(g[int(t*SR)]),1)) for t in(5,30,60,66,75,90,100,104.5)])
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
