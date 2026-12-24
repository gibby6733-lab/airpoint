import subprocess,numpy as np,json,re,sys
from scipy.signal import butter,sosfiltfilt
SR=48000;DUR=3278/30;N=int(round(DUR*SR));K=1.04
INS=[(60.2,.65),(68.5,1.0),(79.3,.7),(100.05,.45),(100.85,.55),(106.2,.55)]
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
load('boing','02cdb2cf',.08,pk=-9);load('quack','5cbe9f2f',.22);load('moo','8baaa0dc',2.0,4.2,pk=-8);load('moo2','8baaa0dc',5.5,8.4,pk=-9)
load('pop','5c5c3085',.03,pk=-7);load('sleigh','2c03a95d',.08,1.5,pk=-9);load('sleigh2','2c03a95d',1.6,4.7,pk=-10);load('shim','11f6b5c0',.25,6,pk=-8)
load('bell','7308e2f0',.45,5,pk=-6);load('paper','e79678b6',.05,1.7,pk=-9);load('paper2','e79678b6',1.6,2.8,pk=-9);load('riser','34b7b0fb',0,2.2,pk=-7)
load('creak','753a6e24',2.6,4.4,pk=-8);load('creak2','753a6e24',9,10.6,pk=-8);load('creak3','753a6e24',14,17,pk=-6);load('ding','fc3cd76e',0,1.3,pk=-7);load('ding2','fc3cd76e',.5,1.6,pk=-8)
load('fly','cb0266c7',.9,1.7,pk=-7);load('fly2','cb0266c7',2.0,2.7,pk=-8);load('squish','1fbd4f9f',0,.3,pk=-7);load('squish2','1fbd4f9f',.95,1.4,pk=-7)
load('brick','05299c39',.55,3.9,pk=-6);load('munch','59a8948e',0,2.6,pk=-7);load('crunch','59a8948e',2.05,2.5,pk=-7);load('fan','646f8a55',2,4.2,pk=-10)
load('cheer','2017d450',.05,pk=-7);load('skid','ca723e33',.1,pk=-8);load('hoho','663a9e50',.12,1.98,pk=-3);load('click','20f56007',0,pk=-6);load('horn','c48a6013',.05,pk=-9)
load('glass','730863bd',.2,pk=-8);load('thump','8550de9e');load('rumble','7963f0f3',1.9,5.5);load('whA','558b9994');load('whB','f040a2a4',0,1,pk=-8)
PEAK={'whA':1.38,'whB':.25,'riser':1.05}
def sub(f0,f1,d):
    t=np.arange(int(d*SR))/SR;f=f1+(f0-f1)*np.exp(-t*9);x=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*4.2/d)*np.minimum(1,t/.004)
    return np.repeat(np.tanh(1.6*x)[:,None],2,1)*db(-6)
S['thud']=sub(120,46,.55);S['deep']=sub(95,34,1.5)
C=[]
def c(u,n,g=0,pan=0,d=0):
    if (n=='whB' and g<=-9): return
    C.append((T(u)+d,n,g,pan))
c(0,'boom',-1);c(0,'thud',-2);c(0,'sleigh',-9);c(.95,'thump',-4);c(1.2,'thump',-6);c(2.36,'whB',-5);c(3.1,'fly',-6);c(3.62,'thud',-2);c(3.62,'boom',-5)
c(4.55,'whB',-5);c(4.83,'bigboom',0);c(4.83,'thud',0);c(4.83,'deep',-2);c(4.95,'brick',-6);c(5.74,'whB',-8);c(7.46,'whB',-7);c(7.9,'thump',-5);c(8.25,'thud',-6)
c(8.84,'paper',-5);c(9.78,'whB',-8);c(10.75,'thud',-3);c(10.8,'pop',-6);c(11.2,'crunch',-8);c(11.78,'whB',-7);c(12.7,'boing',-12);c(13.5,'pop',-6);c(13.9,'thud',-5)
c(14.68,'whB',-6);c(15.0,'thump',-6);c(15.63,'click',0);c(15.63,'thud',-4);c(15.63,'shim',-15);c(16.2,'whB',-8);c(17.9,'click',-8)
c(18.54,'deep',-8);[c(20.42+i*.3,'thud',-4+i) for i in range(3)];[c(20.42+i*.3,'pop',-9,-.3+i*.3) for i in range(3)]
c(21.88,'whB',-6);c(22.4,'thud',-7);c(23.02,'whB',-8);c(24.3,'quack',-3);c(24.68,'fan',-9);c(24.68,'whB',-8);c(26.76,'whB',-7);c(27.15,'pop',-6);c(27.15,'thud',-5)
c(29.05,'horn',-6);c(29.1,'cheer',-10);c(29.1,'thud',-3);c(29.88,'whB',-9);c(31.72,'paper2',-7);c(32.5,'pop',-9);c(33.1,'whB',-6);c(33.2,'thud',-5);c(34.52,'boom',-2);c(34.52,'thud',0)
c(35.42,'whB',-8.9);c(36.6,'thud',-5);c(37.1,'deep',-3);c(37.86,'whA',-9);c(39.2,'sleigh2',-14);c(40.04,'deep',-5);c(41.4,'boom',-4);c(41.4,'thud',-2)
c(42.2,'creak',-5);c(42.2,'whB',-6);c(43.7,'thud',0);c(43.7,'boom',-3);c(43.78,'thump',-3);c(44.45,'creak2',-5);c(45.0,'moo',-8,.2);c(45.74,'thud',0);c(45.74,'bigboom',-6)
c(46.44,'whB',-7);c(46.98,'squish',-3);c(46.98,'thud',-4);c(47.6,'squish2',-5);c(48.1,'squish',-7);c(48.68,'whB',-8);c(49.05,'munch',-9);c(49.4,'moo2',-14,.3)
c(50.3,'paper',-8);c(51.45,'thump',-9);c(52.1,'whB',-9);c(53.48,'paper2',-8);c(56.5,'shim',-16);c(57.5,'thump',-6);c(57.75,'thump',-8);c(58.1,'deep',-7);c(60.45,'deep',-6,d=-.03)
c(61.7,'thud',-3);c(61.7,'boom',-7);c(62.2,'whB',-6);c(62.3,'ding',-4,-.2);c(62.95,'ding2',-4,.2);c(63.65,'ding',-4);c(62.92,'thud',-7);c(63.62,'thud',-6)
c(64.36,'whA',-5);c(64.5,'rumble',-9);c(65.48,'whB',-6);c(65.5,'creak',-5);c(66.76,'thud',-1);c(66.8,'creak2',-6);c(67.46,'thud',0);c(67.5,'creak',-6);c(68.12,'thud',0);c(68.12,'boom',-4);c(68.2,'creak3',-1)
p0=T(68.12)+1.22/K; C+=[(p0,'pop',3,0),(p0,'bigboom',1,0),(p0,'deep',0,0),(p0+.02,'boing',-6,0),(p0+.1,'brick',-5,0)]
c(68.95,'thud',-3);c(69.3,'cheer',-13);c(69.92,'whB',-7);c(70.45,'shim',-12);c(70.45,'sleigh',-9);c(71.16,'whB',-8);c(71.95,'boing',-13);c(72.3,'horn',-12)
c(72.88,'bell',-3);c(72.88,'deep',-5);c(74.48,'whB',-6);c(74.8,'thud',-4);c(74.8,'sleigh',-9);c(75.4,'whB',-8);c(75.75,'thud',-4);c(76.44,'whB',-9);c(77.83,'whB',-6);c(78.72,'thud',-4)
c(79.3,'quack',0,d=.52)
c(79.48,'whA',-2);c(79.52,'sleigh2',-6);c(80.2,'shim',-10);c(80.2,'boom',-4);c(80.2,'thud',-2);c(80.9,'fly',-6);c(81.6,'thud',-4);c(82.12,'whB',-6);c(82.45,'thud',0);c(82.45,'brick',-8);c(83.27,'whB',-8);c(83.5,'munch',-6)
c(84.6,'whA',-6);c(85.04,'thud',-2);c(85.2,'quack',-3);c(85.64,'skid',-6);c(85.64,'boom',-2);c(85.7,'fly',-6,-.4);c(86.3,'fly2',-5,.4);c(86.6,'glass',-10);c(86.6,'thud',0);c(86.62,'bigboom',-4)
c(87.24,'shim',-10);c(88.3,'sleigh',-14);c(89.0,'whB',-10+1.5);c(90.3,'pop',-10);c(91.3,'whB',-7);c(91.45,'pop',-3);c(91.45,'thud',-3);c(92.45,'thud',-2);c(92.96,'paper2',-7);c(94.7,'shim',-16)
c(95.3,'whB',-8);[c(95.4+i*.35,'thump',-9) for i in range(3)];c(96.44,'whB',-6);c(96.95,'bigboom',-3);c(96.95,'thud',0);c(98.02,'whB',-7);c(98.9,'thud',-6);c(99.4,'boing',-13)
c(100.24,'riser',-12,d=.2);c(100.35,'thud',-3)
c(101.1,'click',0);[c(101.13+i*.32,'thud',-3+i) for i in range(3)];[c(101.13+i*.32,'pop',-8,-.3+i*.3) for i in range(3)];c(102.78,'boom',-3);c(102.78,'thud',-1)
c(103.48,'whA',-12);c(103.6,'deep',-6);c(105.3,'thump',-3);c(105.4,'rumble',-13);c(106.3,'whB',-10+1.5);c(106.8,'squish',-7)
e=T(106.3)+1.35/K; C+=[(e,'thud',0,0),(e,'boom',-3,0),(e+.03,'hoho',5,0),(e+.46,'thump',-5,0),(e+.72,'thump',-6,0)]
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
X=T(50.0);Y=T(95.3)
mus=bed('bedA.mp3',0,X+.6,.05)+bed('bedB.mp3',X-.3,Y+.4,.8)+bed('bedA.mp3',Y-.3,DUR,.5)
env=np.ones(N);tt=np.arange(N)/SR
DIPS=[(T(60.2)+.0,T(60.2)+.64),(T(68.5)+.12,T(68.12)+1.2/K),(T(79.3)-.1,T(79.3)+.5),(T(100.85)-.05,T(100.85)+.55),(T(106.2)-.05,T(106.2)+.55)]
for a,b in DIPS: env=np.minimum(env,np.clip(np.maximum((a-tt)/.12,(tt-b)/.08),0,1))
fo=np.clip((DUR-tt)/.3,0,1)
def box(x,w):
    q=np.concatenate([[0],np.cumsum(np.pad(x,(w//2,w-w//2-1)))]);return np.maximum((q[w:]-q[:-w])/w,0)
w=int(.05*SR);pw=box(vo[:,0]**2,w)**.5;act=box((pw>db(-38)).astype(float),int(.3*SR))
gate=(pw>db(-46)).astype(float);wl=int(1.3*SR)
lv=10*np.log10(box(vo[:,0]**2*gate,wl)/(box(gate,wl)+1e-3)+1e-9)
g=np.where(box(gate,wl)>.08,np.clip((-20.4-lv)*.45,-2.5,6),np.nan);ix=np.arange(N)[::480];gg=g[::480];ok=~np.isnan(gg)
g=box(np.interp(np.arange(N),ix[ok],gg[ok]),int(.25*SR));print('vo gain',[(t,round(float(g[int(t*SR)]),1)) for t in(5,30,50,58,66,75,90,100,106.3)])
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
