import subprocess,numpy as np,json
SR=48000;DUR=127.56667;N=int(round(DUR*SR))
T=lambda u:u/1.08+(.6 if u>119.7 else 0)+(.8 if u>131.6 else 0)
def L(f,ch=2):
    a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac',str(ch),'-ar','48000','-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(float)
    return a.reshape(-1,ch)
db=lambda x:10**(x/20)
rms=lambda a:20*np.log10(np.sqrt((a**2).mean())+1e-9)
S={}
def load(n,f,on=0,end=None,pk=-6):
    a=L(f'sfx/{f}.mp3')[int(on*SR):int(end*SR) if end else None].copy()
    k=min(len(a),240);a[:k//2]*=np.linspace(0,1,k//2)[:,None]
    f_=min(len(a)//4,int(.25*SR));a[-f_:]*=np.linspace(1,0,f_)[:,None]
    S[n]=a/abs(a).max()*db(pk)
load('boom','240e5b47',.02);load('bigboom','d106e784',.03)
load('boing','02cdb2cf',.08,pk=-9);load('quack','5cbe9f2f',.2);load('pillow','147b0577',.03)
load('pop','5c5c3085',.03,pk=-9);load('shim','bf81899c');load('fall','6d0524e5',pk=-9);load('rip','5c6bc8c9',.08)
load('rumble','7963f0f3',1.3);load('baa','16c85bfe',.08,pk=-9);load('jet','82feb1ea',8,14.5)
load('bell','69eb16b8',.18,1.9);load('cric','7f3d4ae0');load('creak','5ba87644',.12,2.6)
load('whA','558b9994');load('whB','36d506f7');load('riser','c36576a8')
load('snore','db351ed8',.45,3.2);load('snore2','db351ed8',9.4,13);load('snore3','db351ed8',19.3,22.4)
PEAK={'whA':1.38,'whB':.91,'riser':1.47}
def sub(f0,f1,d):
    t=np.arange(int(d*SR))/SR;f=f1+(f0-f1)*np.exp(-t*9);x=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*4.2/d)*np.minimum(1,t/.004)
    return np.repeat(np.tanh(1.6*x)[:,None],2,1)*db(-6)
S['thud']=sub(120,46,.55);S['deep']=sub(95,34,1.5)
C=[] # (video time, sound, gain dB, pan)
def c(u,n,g=0,pan=0,d=0): C.append((T(u)+d,n,g,pan))
# hook
c(0,'boom',0);c(.0,'thud',-2);c(1.95,'whB',-3);c(3.82,'whA',-2);c(4.74,'shim',-6);c(4.74,'thud',-6)
c(6.12,'whB',-6);c(6.57,'thud',0);c(6.57,'boom',-5);c(9.12,'thud',-3);c(9.12,'whA',-7);c(10.92,'boing',-9)
c(12.4,'whB',-6);c(12.9,'creak',-9);c(14.12,'pop',-5,d=.02);c(15.22,'pop',-3);c(15.22,'thud',-7);c(16.2,'whB',-8);c(16.65,'pop',-2);c(16.65,'thud',-3)
c(17.55,'pop',-6);c(18.6,'boing',-8);c(19.35,'quack',-8);c(20.27,'whA',-3)
c(22.9,'shim',-5);c(24.5,'whB',-5);c(26.12,'jet',-1,d=-.1);c(26.72,'whA',-2);c(26.72,'thud',-3)
for u in(27.56,29.3,31.14): c(u,'whB',-9)
c(27.84,'pillow',-3);c(29.58,'pillow',-3);c(30.12,'pillow',-3)
for q in(31.42,31.96,32.29):c(q,'pillow',-1);c(q,'thud',-5)
c(33.28,'bell',-7);c(33.28,'whB',-8);c(35.5,'pop',-7);c(37.18,'pop',-7);c(38.9,'pillow',-3);c(38.9,'thud',-7)
c(40.38,'whB',-6);c(40.9,'baa',-6);c(42.44,'pillow',-5);c(43.2,'pillow',-6);c(43.9,'pillow',-6)
for i in range(4):c(44.62+i*.5,'pop',-6-i*.5)
c(46.6,'baa',-9);c(47.72,'whB',-6);c(48.2,'creak',-8);c(50.78,'boing',-13)
c(52.84,'cric',-5);c(52.84,'whB',-9);c(55.42,'deep',-5);c(57.2,'rumble',-10);c(57.2,'deep',-4);c(58.3,'deep',-7)
c(59.02,'pop',-6);c(60.44,'boing',-10);c(62.4,'whB',-8);c(63.45,'pillow',-4);c(64.3,'pillow',-5)
c(65.05,'fall',-5);c(65.05,'boing',-8);c(66.24,'whA',-4);c(67.3,'quack',-10)
c(68.26,'creak',-5);c(70.08,'whA',-2,-.4);c(70.98,'whA',-2,.4);c(71.2,'baa',-12,.3);c(71.95,'whA',-2,-.4)
c(73.0,'thud',0);c(73.0,'boom',-4);c(75.66,'creak',-8);c(78.22,'shim',-6);c(79.4,'pop',-8)
c(81.75,'rip',-1);c(81.75,'thud',-5);c(82.62,'whB',-8);c(85.5,'shim',-9);c(87.6,'deep',-6);c(89.76,'deep',-7)
c(92.5,'rumble',-3);c(92.85,'deep',0);c(94.3,'deep',-1);c(94.3,'creak',-8)
c(96.25,'pillow',-7);c(99.02,'snore',-4,d=-.1);c(100.5,'whB',-4);c(100.5,'deep',-5);c(102.24,'riser',-3)
c(102.24,'bigboom',1);c(102.24,'deep',0);c(104.9,'snore2',-7,d=.1);c(107.36,'whB',-7);c(108.16,'thud',1);c(108.16,'boom',-1);c(109.0,'pop',-8);c(109.0,'deep',-6)
c(109.55,'whB',-8);c(110.3,'pillow',-5);c(110.9,'pillow',-6);c(111.7,'pillow',-4);c(112.4,'snore3',-14)
for i in range(4):c(113.72+i*.33,'pop',-14)
for i in range(3):c(115.0+i*.02,'thud',-7,d=i*.35)
c(117.66,'creak',-10);c(120.3,'boing',-13)
c(122.12,'quack',4);c(122.12,'bigboom',0);c(122.12,'thud',0);c(122.12,'boing',-8)
c(123.42,'whA',-3);c(123.42,'boom',-6);c(125.6,'whB',-5);c(126.6,'deep',-7);c(129.4,'snore',-10);c(129.4,'cric',-9)
c(132.5,'deep',-13);c(132.5,'rumble',-14);c(133.58,'bigboom',2);c(133.58,'thud',0);c(133.58,'riser',-6)
sfx=np.zeros((N+SR*60,2))
for t,n,g,p in C:
    a=S[n]*db(g)*np.array([min(1,1-p),min(1,1+p)]);
    if n=='cric':a=a[:int((5.2 if t<100 else 2.8)*SR)].copy();k=SR//2;a[:k]*=np.linspace(0,1,k)[:,None];a[-k:]*=np.linspace(1,0,k)[:,None];a*=.35
    if n=='rumble':a=a[:int((3.6 if t>100 else 3))*SR].copy();a[-SR:]*=np.linspace(1,0,SR)[:,None]
    i=int((t-PEAK.get(n,0))*SR)
    if i<0:a=a[-i:];i=0
    sfx[i:i+len(a)]+=a
sfx=sfx[:N]
vo=np.zeros((N,2));v=L('vo.wav',1)[:N];vo[:len(v)]=v
# music
def bed(f,t0,t1,xf):
    a=L(f);n=int((t1-t0)*SR);
    while len(a)<n:
        k=2*SR;j=a.copy();h=np.linspace(0,1,k)[:,None];a=np.vstack([a[:-k],a[-k:]*(1-h)+j[:k]*h,j[k:]])
    a=a[:n]*db(-20-rms(a));k=int(xf*SR);a[:k]*=np.linspace(0,1,k)[:,None]**.5;a[-k:]*=np.linspace(1,0,k)[:,None]**.5
    o=np.zeros((N,2));i=int(t0*SR);o[i:i+n]=a[:N-i];return o
X=T(73)
mus=bed('bedA.mp3',0,X+.6,.05)*1 + bed('bedB.mp3',X-.6,DUR,.6)
env=np.ones(N);tt=np.arange(N)/SR
DIPS=[(85.30,85.92),(T(119.45),T(120.2)),(T(131.0),T(131.65)+.75-.75+.7)]
for a,b in DIPS:
    e=np.clip(np.maximum((a-tt)/.12,(tt-b)/.08),0,1);env=np.minimum(env,e)
fo=np.clip((DUR-tt)/.35,0,1)
# voice-activity ducking
def box(x,w):
    q=np.concatenate([[0],np.cumsum(np.pad(x,(w//2,w-w//2-1)))]);return np.maximum((q[w:]-q[:-w])/w,0)
w=int(.05*SR);pw=box(vo[:,0]**2,w)**.5;act=(pw>db(-38)).astype(float);w2=int(.3*SR);act=box(act,w2)
gate=(pw>db(-46)).astype(float);wl=int(1.3*SR)
lv=10*np.log10(box(vo[:,0]**2*gate,wl)/(box(gate,wl)+1e-3)+1e-9)
g=np.where(box(gate,wl)>.08,np.clip((-20.4-lv)*.7,-2.5,11),np.nan);ix=np.arange(N)[::480];gg=g[::480];ok=~np.isnan(gg)
g=box(np.interp(np.arange(N),ix[ok],gg[ok]),int(.25*SR));print('vo gain at',[(t,round(float(g[int(t*SR)]),1)) for t in(5,30,60,90,112.1,113.2,121.7,124.4,124.8)])
vo=vo*db(g)[:,None]
act_db=20*np.log10(np.sqrt((vo[pw>db(-38)]**2).mean()))
mg=act_db-12.5+20
mus=mus*db(mg)*(1+.35*(1-act))[:,None]*env[:,None]*fo[:,None]
# sidechain SFX a little under words
sfx=sfx*db(act_db+17-1)*(1-.3*act)[:,None]*fo[:,None]
from scipy.signal import butter,sosfiltfilt
import re
lo=sosfiltfilt(butter(3,220,fs=SR,output='sos'),sfx,axis=0);hi=sfx-lo
bp=butter(2,[300,4500],'band',fs=SR,output='sos')
bv=sosfiltfilt(bp,vo[:,0]);bs=sosfiltfilt(bp,sfx.mean(1))
W=json.loads(re.search(r'WORDS=(\[\[.*?\]\])',open('../proj/src/words.js').read())[1])
G=np.zeros(N)
for a,b,_ in W:
    i,j=int(a*SR),int(b*SR);need=rms(bs[i:j])-rms(bv[i:j])+7
    if need>0:
        i,j=max(0,i-1200),min(N,j+1200);G[i:j]=np.maximum(G[i:j],min(need,20))
G=box(G,2400);sfx=lo+hi*db(-G)[:,None]
mix=vo+mus+sfx
print('cues',len(C),'per10s',len(C)/12.76,'vo rms',act_db,'music under',rms(mus[int(5*SR):int(50*SR)]),'thuds',sum(n in('thud','deep','boom','bigboom') for _,n,_,_ in C))
for n,x in(('mix',mix),('mus',mus),('sfxbus',sfx),('vol',vo)):
    subprocess.run(['ffmpeg','-v','error','-y','-f','f64le','-ac','2','-ar','48000','-i','-','-c:a','pcm_f32le',n+'.wav'],input=x.tobytes(),check=True)
np.save('dips.npy',np.array(DIPS))
