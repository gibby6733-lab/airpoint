#!/usr/bin/env python3
"""Dark comedy #3 (Mummy Brown) SFX + VO mix. usage: mix_dark.py <vo.mp3> <warp.json> <out.wav>
SFX are placed on STORYBOARD times (u) and mapped to voice-over time via comet/warp.json (same warp as the renderer)."""
import sys, json, subprocess, numpy as np
vo_path, warp_path, out_path = sys.argv[1:4]
SR = 44100; rng = np.random.default_rng(7)

def T(u): return u
DUR = 32.0; N = int(DUR*SR)
vo = np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',vo_path,'-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True).stdout, dtype=np.float32).astype(np.float64)
vo = np.pad(vo, (0, max(0, N-len(vo))))[:N]
def noise(n): return rng.standard_normal(n)
def bp(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1/SR); m = np.clip((f-lo)/max(1,lo*.3),0,1)*np.clip((hi-f)/max(1,hi*.3),0,1); return np.fft.irfft(X*m, len(x))
def fade(n, a=.3, b=.5):
    e = np.ones(n); na, nb = min(n, int(a*SR)), min(n, int(b*SR)); e[:na] = np.linspace(0,1,na)**1.5; e[n-nb:] *= np.linspace(1,0,nb)**1.5; return e
def lfo(n, hz, depth, ph=0): return 1 - depth + depth*(.5+.5*np.sin(2*np.pi*hz*np.arange(n)/SR+ph))
def place(buf, sig, t0, g=1.0):
    i = int(t0*SR)
    if i >= len(buf): return
    j = min(len(buf), i+len(sig)); buf[max(0,i):j] += sig[max(0,-i):j-i]*g
sfx = np.zeros(N); hit = np.zeros(N); bed = np.zeros(N)   # sfx = ducked under VO; hit = never ducked
def wind(t0,t1,g):
    n=int((t1-t0)*SR); s=bp(noise(n),120,900)*lfo(n,.23,.5)+bp(noise(n),900,2600)*.25*lfo(n,.4,.6,1.3); place(sfx,s*fade(n,.6,.8)/np.std(s),t0,g*.2)
def jet(t0,t1,g,f0,f1):
    n=int((t1-t0)*SR); tt=np.arange(n)/SR; f=np.linspace(f0,f1,n); ph=2*np.pi*np.cumsum(f)/SR
    s=bp(noise(n),250,2600)*.6/np.std(bp(noise(n),250,2600))+.35*np.sin(ph)+.15*np.sin(2*ph)+bp(noise(n),40,150)*.8/ .5
    place(sfx,s/np.std(s)*fade(n,.4,.6),t0,g*.2)
def whoosh(t,g,dur=.4):
    n=int(dur*SR); e=np.sin(np.linspace(0,np.pi,n))**2; s=bp(noise(n),500,5000)*e; place(sfx,s/np.std(s+1e-9)*.5,t-dur*.4,g*.18)
def paper(t,g):
    for k in range(7):
        n=int(rng.uniform(.015,.04)*SR); s=bp(noise(n),2500,9000)*np.hanning(n); place(sfx,s/np.std(s+1e-9),t+k*rng.uniform(.03,.08),g*.1*rng.uniform(.5,1))
def boom(t,g):
    n=int(4.0*SR); tt=np.arange(n)/SR
    sub=np.sin(2*np.pi*np.cumsum(28+90*np.exp(-tt*5))/SR)*np.exp(-tt*1.4)
    burst=bp(noise(n),60,1800)*np.exp(-tt*4.0)
    crack=noise(n)*np.exp(-tt*60)
    rumble=bp(noise(n),30,220)*np.exp(-tt*.9)*lfo(n,7,.4)
    sc=bp(noise(n),1500,5000)*np.sin(2*np.pi*np.cumsum(2200+900*np.sin(tt*21))/SR)*np.exp(-tt*2.2)*.5   # metal rending
    s=sub*1.2+burst*1.3/np.std(burst+1e-9)*.4+crack*.9+rumble*1.1/np.std(rumble+1e-9)*.3+sc*.5
    place(hit,s/np.max(np.abs(s)),t,g)
    for k in range(70):   # crackle fire
        i=int((rng.uniform(.1,3.2)**1.0)*SR); m=int(rng.uniform(.002,.012)*SR); c=noise(m)*np.hanning(m)*np.exp(-i/SR*.9)
        place(hit,c/np.std(c+1e-9),t+i/SR,g*.04)
def whistle(t,g,dur,f0,f1):
    n=int(dur*SR); f=np.linspace(f0,f1,n); s=np.sin(2*np.pi*np.cumsum(f)/SR)*np.sin(np.linspace(0,np.pi,n))**1.5; place(sfx,s,t,g*.06)
def bubbles(t0,t1,g,rate):
    for _ in range(int((t1-t0)*rate)):
        n=int(rng.uniform(.03,.09)*SR); f=rng.uniform(250,900); tt=np.arange(n)/SR; s=np.sin(2*np.pi*(f*tt+f*6*tt**2))*np.exp(-tt*45); place(sfx,s,rng.uniform(t0,t1),g*rng.uniform(.03,.09))
def water(t0,t1,g):
    n=int((t1-t0)*SR); s=bp(noise(n),200,1500)*lfo(n,.6,.4); place(sfx,s/np.std(s)*fade(n,.4,.6),t0,g*.1)
def thump(t,g):
    n=int(.35*SR); tt=np.arange(n)/SR; s=np.sin(2*np.pi*np.cumsum(70*np.exp(-tt*7))/SR)*np.exp(-tt*9)+bp(noise(n),1500,6000)*np.exp(-tt*14)*.2; place(sfx,s,t,g*.35)
def tick(t,g,f=1900):
    n=int(.012*SR); tt=np.arange(n)/SR; place(sfx,np.sin(2*np.pi*f*tt)*np.exp(-tt*500),t,g*.2)
def creak(t,dur,g):
    n=int(dur*SR); tt=np.arange(n)/SR; f=95+40*np.sin(tt*9)+30*tt/dur; s=np.sin(2*np.pi*np.cumsum(f)/SR)*bp(noise(n),300,1400)*3*np.sin(np.linspace(0,np.pi,n)); place(sfx,s/np.std(s+1e-9),t,g*.12)
def crack(t,g):
    n=int(1.2*SR); tt=np.arange(n)/SR; s=noise(n)*np.exp(-tt*90)+bp(noise(n),200,3000)*np.exp(-tt*9)*.5+np.sin(2*np.pi*np.cumsum(60*np.exp(-tt*6))/SR)*np.exp(-tt*5); place(hit,s/np.max(np.abs(s)),t,g)
def drone(t0,t1,g,f0,f1):
    n=int((t1-t0)*SR); f=np.linspace(f0,f1,n); ph=2*np.pi*np.cumsum(f)/SR; s=np.sin(ph)+.5*np.sin(2*ph+.3)+.25*np.sin(3*ph)+.3*np.sin(ph*1.5); s*=lfo(n,3.3,.35); place(sfx,s/np.std(s)*fade(n,.8,.8),t0,g*.12)
def chime(t,g):
    n=int(2.2*SR); tt=np.arange(n)/SR; s=(np.sin(2*np.pi*880*tt)+.5*np.sin(2*np.pi*1318*tt))*np.exp(-tt*2.6); place(sfx,s,t,g*.12)
def hum(t0,t1,g):
    n=int((t1-t0)*SR); tt=np.arange(n)/SR; s=bp(noise(n),60,320)+.5*np.sin(2*np.pi*118*tt)+.3*np.sin(2*np.pi*236*tt); place(sfx,s/np.std(s)*fade(n,.4,.5),t0,g*.12)


def bell(t,g,hits=1,gap=.35,pitch=1.0):
    for h in range(hits):
        n=int(2.4*SR); tt=np.arange(n)/SR; s=sum(a*np.sin(2*np.pi*f*pitch*tt)*np.exp(-tt*d) for f,a,d in [(520,1,2.2),(1040,.6,3),(1560,.4,4),(2210,.3,5.5),(3050,.2,7)])+noise(n)*np.exp(-tt*120)*.4; place(hit,s/np.max(np.abs(s)),t+h*gap,g*.5)
def doorbell(t,g):
    for k,f in enumerate([660,523]):
        n=int(1.4*SR); tt=np.arange(n)/SR; s=(np.sin(2*np.pi*f*tt)+.4*np.sin(2*np.pi*f*2*tt)+.2*np.sin(2*np.pi*f*3.01*tt))*np.exp(-tt*2.6); place(hit,s/np.max(np.abs(s)),t+k*.55,g*.5)
def scratch(t,dur,g):
    n=int(dur*SR); s=bp(noise(n),900,4500)*lfo(n,9,.7)*np.hanning(n); place(sfx,s/np.std(s+1e-9),t,g*.12)
def knock(t,g):
    for k in range(3):
        n=int(.09*SR); tt=np.arange(n)/SR; s=np.sin(2*np.pi*140*tt)*np.exp(-tt*55)+bp(noise(n),300,1200)*np.exp(-tt*70)*.4; place(sfx,s,t+k*.22,g*.5)

def inflate(t0,t1,g):
    n=int((t1-t0)*SR); tt=np.arange(n)/SR; k=tt/(t1-t0)
    s=bp(noise(n),300,1800)*(.3+k)+np.sin(2*np.pi*np.cumsum(220+520*k)/SR)*.2*lfo(n,11,.5); place(sfx,s/np.std(s)*fade(n,.2,.2),t0,g*.12)
def applause(t0,t1,g):
    for _ in range(int((t1-t0)*260)):
        n=int(rng.uniform(.004,.02)*SR); c=bp(noise(n),1200,7000)*np.hanning(n); k=np.sin(np.pi*min(1,(_*.004)/(t1-t0)))**.5; place(sfx,c/np.std(c+1e-9),rng.uniform(t0,t1),g*.05*k)
def roll(t0,t1,g):
    n=int((t1-t0)*SR); s=bp(noise(n),80,420)*lfo(n,14,.7); place(sfx,s/np.std(s)*fade(n,.1,.3),t0,g*.18)
def plop(t,g):
    n=int(.2*SR); tt=np.arange(n)/SR; s=np.sin(2*np.pi*np.cumsum(260*np.exp(-tt*14))/SR)*np.exp(-tt*16); place(sfx,s,t,g*.5)
n=N; tt=np.arange(n)/SR; pad=sum(np.sin(2*np.pi*f*tt+i)*lfo(n,.06+i*.03,.5,i) for i,f in enumerate([49,73.4,98,116.5]))*fade(n,2,3); bed+=pad/np.std(pad)*.035
for u in [3.0,5.8,8.1,10.8,13.0,15.2,18.9,21.3,23.0,26.7,29.0]: whoosh(u,1)
# studio: quiet room tone, painter's brush scratches
hum(0,3.0,.15); scratch(.4,.5,.6); scratch(1.6,.4,.5)
# tube shot: tube squeak + cap pop
tick(3.6,.6,1500); plop(4.0,.5)
# mill: fire crackle bed, grinding stone, pitch bubbles
hum(5.8,10.8,.3); roll(5.9,10.7,.9); bubbles(7.0,10.7,5.0,12)
# gallery: murmur-ish soft chimes, footsteps ticks
hum(10.8,15.2,.2)
for k in range(5): tick(11.2+k*.5,.3,900)
chime(13.2,.5)
# studio shock: gasp-ish whistle sting and drop
whistle(16.5,1.0,.5,900,300); thump(17.0,.4)
# garden: night wind, crickets, digging scrapes, thud
wind(18.9,21.3,.5)
for k in range(14): tick(19.0+k*.16,.25,3300+(k%3)*200)
scratch(19.4,.5,.9); scratch(20.0,.5,.9); thump(20.9,.7)
# shop: bell on door, till ding
doorbell(21.35,.8); chime(24.9,.6)
# mill again: low drone, grinding
drone(26.7,29.0,.7,60,52); roll(26.8,28.9,.7)
# palette: sting
chime(30.6,.7); thump(31.1,.4)
hum(29.0,32.0,.2)
env = np.convolve(np.abs(vo), np.ones(int(.12*SR))/int(.12*SR), 'same'); env = np.clip(env/(np.percentile(env,95)+1e-9),0,1); duck = 1-.55*env
r=lambda x:20*np.log10(np.sqrt(np.mean(x**2))+1e-12)
print('rms dB vo %.1f sfx %.1f bed %.1f hit %.1f'%(r(vo),r(sfx*duck*.2),r(bed*duck*.6),r(hit*.55)))
mix = vo*1.0 + sfx*duck*.25 + bed*duck*.6 + hit*.6
mix *= fade(N,.01,1.2)
mix = np.tanh(mix*1.1)/np.tanh(1.1)
import wave; pcm=(np.clip(mix/np.max(np.abs(mix))*.95,-1,1)*32767).astype('<i2')
with wave.open(out_path,'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print('wrote',out_path,DUR)
