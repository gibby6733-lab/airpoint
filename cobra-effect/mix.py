"""The Cobra Effect: score, foley and ambience from events.json -> out/mix.wav (48 kHz stereo)."""
import json, os, sys
import numpy as np
from scipy.io import wavfile
LIB = os.environ.get('LIB', '/home/user/lemomo-ai/lemo-opuscar')
sys.path.insert(0, os.path.join(LIB, 'core/audio'))
import sfx
from sfx import SR, t_, lp, hp, bp, noise, env_exp, add

HERE = os.path.dirname(os.path.abspath(__file__))
ev = json.load(open(os.path.join(HERE, 'events.json')))
DUR = ev['dur']; E = ev['ev']
rng = np.random.default_rng(3)
N = int(DUR * SR) + SR
music = np.zeros((N, 2)); fol = np.zeros((N, 2)); amb = np.zeros((N, 2))
SILENT = [(15.0, 16.5), (25.5, 27.55)]

mf = lambda m: 440 * 2 ** ((m - 69) / 12)
PENTA = [64, 67, 69, 71, 74, 76, 79, 81, 83, 86]        # E minor pentatonic over two octaves

def kalimba(f, d=1.2):
    tt = t_(d)
    return (np.sin(2*np.pi*f*tt)*np.exp(-tt/.55) + .35*np.sin(2*np.pi*f*5.4*tt)*np.exp(-tt/.05) + .2*np.sin(2*np.pi*f*2.0*tt)*np.exp(-tt/.2)) * (1 - np.exp(-tt/.002))
def marimba(f, d=.9):
    tt = t_(d)
    return (np.sin(2*np.pi*f*tt)*np.exp(-tt/.28) + .5*np.sin(2*np.pi*f*4.0*tt)*np.exp(-tt/.03)) * (1 - np.exp(-tt/.002))
def vibes(f, d=2.2, trem=5.0):
    tt = t_(d); m = .85 + .15*np.sin(2*np.pi*trem*tt)
    return (np.sin(2*np.pi*f*tt) + .25*np.sin(2*np.pi*f*4*tt)*np.exp(-tt/.3)) * np.exp(-tt/1.1) * m * (1 - np.exp(-tt/.003))
def glock(f, d=1.2):
    tt = t_(d)
    return (np.sin(2*np.pi*f*tt) + .4*np.sin(2*np.pi*f*2.76*tt)*np.exp(-tt/.15) + .2*np.sin(2*np.pi*f*5.4*tt)*np.exp(-tt/.06)) * np.exp(-tt/.5) * (1 - np.exp(-tt/.001))
def pizz(f, d=.5):
    tt = t_(d); saw = 2*((f*tt) % 1) - 1
    return lp(saw, 700) * np.exp(-tt/.13) + np.sin(2*np.pi*f*tt) * np.exp(-tt/.2) * .8
def pad(f, d):
    tt = t_(d); x = sum(np.sin(2*np.pi*f*c*tt + p) for c, p in [(1, 0), (1.004, 1), (.996, 2)])
    return lp(x, 1500) * np.minimum(1, tt/1.2) * np.minimum(1, (d-tt)/1.5) * .3

def nrm(x, p=1.0): return sfx.norm(x, p)

# ── music ───────────────────────────────────────────────
beat = .625
for i in range(7):                                    # 0-8 s: sparse kalimba pairs
    t = .7 + i*1.25
    add(music, nrm(kalimba(mf(PENTA[(i*2) % 5 + 2]))), t, .22, -.3)
    add(music, nrm(kalimba(mf(PENTA[(i*2+3) % 5 + 2]))), t + beat*.5, .16, .3)
for i in range(11):                                   # 8-15 s: pizzicato bass walking
    t = 7.8 + i*beat
    m = [40, 47, 50, 47, 43, 47, 50, 52][i % 8]
    add(music, nrm(pizz(mf(m))), t, .30, 0)
for k in range(int((25.0-16.5)/ (beat/2))):           # 16.5-25 s: vibraphone ostinato, accelerating after 22 s
    t = 16.6 + k*beat/2 if 16.6 + k*beat/2 < 22 else None
    if t is None: break
    add(music, nrm(vibes(mf([52, 59, 64, 59][k % 4] + (12 if k % 8 > 3 else 0)), 1.2)), t, .17, .15*(-1)**k)
t = 22.0
while t < 25.2:                                       # 16ths, rising
    n = int((t-22)/ (beat/4)); add(music, nrm(vibes(mf(64 + [0, 3, 5, 7, 10, 12][n % 6]), .8)), t, .15, .2*(-1)**n); t += beat/4
for i in range(8): add(music, nrm(pizz(mf([40, 47, 52, 47][i % 4]))), 18.4 + i*beat, .28, 0)
add(music, nrm(vibes(mf(40), 2.5)), 27.7, .0, 0)       # (silence kept; the hit is foley)
t = 29.0                                              # 29-36 s: glockenspiel run over a soft pad
n = 0
while t < 35.6:
    add(music, nrm(glock(mf(PENTA[(n*3) % 8 + 1]), .9)), t, .17, .5*np.sin(n)); t += beat/2*(1 if t < 32 else .5); n += 1
for m in (52, 59, 64): add(music, pad(mf(m), 7.4), 29.0, .34, 0)
for m in (64, 67, 71, 74, 78): add(music, nrm(vibes(mf(m), 4.5, 4.0)), ev_t if (ev_t := 39.7) else 0, .14, 0)

# ── ambience ──────────────────────────────────────────────
room = lp(sfx.brown(DUR+1), 500) * .06
amb[:len(room), 0] += room; amb[:len(room), 1] += room[::-1] * .9

# ── foley from events ─────────────────────────────────────
for e in E:
    t = e['t']; ty = e['type']
    if ty == 'pop': add(fol, nrm(sfx.pop(1)) * .6, t, .30, rng.uniform(-.4, .4))
    elif ty == 'coin':
        tt = t_(.5); x = (np.sin(2*np.pi*2600*tt) + .5*np.sin(2*np.pi*3900*tt)) * np.exp(-tt/.12) * (1 - np.exp(-tt/.001))
        add(fol, nrm(x), t, .14, .35)
    elif ty == 'tick':
        i = e['i']; g = e['g']
        if g == 'A': add(fol, nrm(marimba(mf(PENTA[min(i, 9)]))), t, .30, -.2)
        else: add(fol, nrm(marimba(mf(PENTA[min(2 + i, 9)] + 12*(i > 5)), .6)), t, .24, .2)
    elif ty == 'tap':
        add(fol, nrm(lp(noise(.06), 900) * env_exp(.06, .012)), t, .45, 0)
    elif ty == 'bred':
        d = .22; tt = t_(d); f = 260 + 900*tt/d
        x = np.sin(2*np.pi*np.cumsum(f)/SR) * env_exp(d, .05) + bp(noise(d), 500, 1800) * env_exp(d, .04) * .6
        add(fol, nrm(x), t, .28, rng.uniform(-.6, -.1))
    elif ty == 'hiss':
        d = e.get('d', .5); x = bp(noise(d), 3500, 9000) * np.sin(np.pi * t_(d)/d) ** 2
        add(fol, nrm(x), t, e.get('v', .3) * .35, rng.uniform(-.7, .7))
    elif ty == 'sweep':
        d = e['d']; x = bp(noise(d), 700, 3200); x = x * np.sin(np.pi * t_(d)/d) ** 1.5
        # left -> right
        chunk = int(.2*SR)
        for s in range(0, len(x), chunk):
            u = s/len(x); add(fol, x[s:s+chunk] * .05 * (.3 + u), t + s/SR, 1.0, -1 + 2*u)
    elif ty == 'drop': add(fol, nrm(sfx.clack(.8, 1)), t, .35, .1)
    elif ty == 'hit': add(fol, nrm(sfx.thump(1, 52)), t, .5, 0)
    elif ty == 'chord': pass

# silences: duck everything but the room tone
def duck(buf, a, b, fi=.35, fo=.15, floor=0.0):
    g = np.ones(N); s0, s1 = int(a*SR), int(b*SR)
    g[s0:s1] = floor
    g[s0-int(fi*SR):s0] = np.linspace(1, floor, int(fi*SR)); g[s1:s1+int(fo*SR)] = np.linspace(floor, 1, int(fo*SR))
    buf *= g[:, None]
for a, b in SILENT:
    duck(music, a, b); duck(fol, a, b)
    duck(amb, a, b, floor=.35)

mix = music + fol + amb
mix[:int(.05*SR)] *= np.linspace(0, 1, int(.05*SR))[:, None]
mix = mix[:int(DUR*SR)]
pk = np.abs(mix).max(); mix = mix / max(pk, 1e-9) * .9
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
wavfile.write(os.path.join(HERE, 'out/mix.wav'), SR, (mix * 32767).astype(np.int16))
print('mix written', DUR, 'peak', pk)
