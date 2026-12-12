#!/usr/bin/env python3
"""Procedural SFX + VO mix for the Comet short. usage: mix_audio.py <vo.mp3> <warp.json> <out.wav>
SFX are placed on STORYBOARD times (u) and mapped to voice-over time via comet/warp.json (same warp as the renderer)."""
import sys, json, subprocess, numpy as np
vo_path, warp_path, out_path = sys.argv[1:4]
SR = 44100; rng = np.random.default_rng(7)

def T(u): return u
DUR = 31.6; N = int(DUR*SR)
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

n=N; tt=np.arange(n)/SR; pad=sum(np.sin(2*np.pi*f*tt+i)*lfo(n,.07+i*.03,.5,i) for i,f in enumerate([73.4,110,146.8,174.6]))*fade(n,2,3); bed+=pad/np.std(pad)*.035
for u in [3.28,6.4,8.8,12.3,17.8,19.25,21.2,23.4,26.05,28.2]: whoosh(u,1)
# bedroom: low battery beeps, sigh
for k in range(3): tick(1.55+k*.0,1.0,1100); 
chime(1.7,.6); tick(2.4,.8,700)
# charge cafe: soft electric hum + plug clicks, cycle counter ticks
hum(3.28,6.4,.6)
for k in range(10): tick(3.9+k*.22,.7,1600+k*40)
# cell lab: electric hum, ion crackle, wear scrape
hum(6.4,12.3,.9); drone(6.4,12.3,.35,80,100)
for k in range(30): tick(7.0+k*.17+rnd_off if False else 7.0+k*.17,.5,2600+(k%5)*200)
creak(10.6,1.2,.7)
# cafe cycles to 500
for k in range(18): tick(12.5+k*.28,.7,1500+k*35)
chime(17.0,.7)
# beach heat: wind, sizzle (noise), heat drone
wind(17.8,19.25,.7); drone(17.8,19.25,.5,120,140)
# bedroom 100%: charging beeps
for k in range(4): tick(19.5+k*.4,.8,1000+k*150)
# fast charging: rising whine + sizzle, heat
whistle(21.2,.7,2.0,600,2400); drone(21.2,23.4,.6,90,160)
# lab: low thump, "not broken" soft chime
thump(23.5,.8); thump(24.6,.6); chime(25.9,.7)
# repair shop: tool taps, snap, ratchet clicks, cheer chime
for k in range(6): tick(26.5+k*.18,.9,2200+k*150)
thump(27.4,.7); chime(28.0,.9); paper(29.0,.7); chime(30.2,.8)
wind(30.6,31.6,.4)
env = np.convolve(np.abs(vo), np.ones(int(.12*SR))/int(.12*SR), 'same'); env = np.clip(env/(np.percentile(env,95)+1e-9),0,1); duck = 1-.55*env
r=lambda x:20*np.log10(np.sqrt(np.mean(x**2))+1e-12)
print('rms dB vo %.1f sfx %.1f bed %.1f hit %.1f'%(r(vo),r(sfx*duck*.2),r(bed*duck*.6),r(hit*.55)))
mix = vo*1.0 + sfx*duck*.25 + bed*duck*.6 + hit*.6
mix *= fade(N,.01,1.2)
mix = np.tanh(mix*1.1)/np.tanh(1.1)
import wave; pcm=(np.clip(mix/np.max(np.abs(mix))*.95,-1,1)*32767).astype('<i2')
with wave.open(out_path,'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print('wrote',out_path,DUR)
