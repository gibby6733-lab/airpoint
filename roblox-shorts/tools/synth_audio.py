#!/usr/bin/env python3
"""Free, local placeholder score + SFX for a short (no paid services): bass/arp/pad/drums in A minor, whooshes on cuts,
impacts, sparkle and a riser into the final fade. usage: synth_audio.py shots.json out.wav [duration]"""
import os, json, sys, numpy as np
from scipy import signal
SR = 44100
shots = json.load(open(sys.argv[1])); out = sys.argv[2]; DUR = float(sys.argv[3]) if len(sys.argv) > 3 else 15.0
N = int(SR * DUR); L = np.zeros(N); R = np.zeros(N); rng = np.random.default_rng(4)
def add(x, t0, g=1.0, pan=0.0):
    i = int(t0 * SR); x = x[: max(0, N - i)]
    if i < 0 or len(x) == 0: return
    L[i:i + len(x)] += x * g * (1 - max(0, pan)); R[i:i + len(x)] += x * g * (1 + min(0, pan))
def env(n, a=.005, d=.2, s=0.0, r=.05):
    t = np.arange(n) / SR; e = np.minimum(t / a, 1) * np.exp(-t / d) ; return e * (1 - np.clip((t - (n / SR - r)) / r, 0, 1))
def tone(f, dur, kind='saw'):
    t = np.arange(int(dur * SR)) / SR
    if kind == 'saw': w = 2 * ((t * f) % 1) - 1
    elif kind == 'sq': w = np.sign(np.sin(2 * np.pi * f * t))
    else: w = np.sin(2 * np.pi * f * t)
    return w
def lp(x, fc, o=2): b, a = signal.butter(o, fc / (SR / 2), 'low'); return signal.lfilter(b, a, x)
def hp(x, fc, o=2): b, a = signal.butter(o, fc / (SR / 2), 'high'); return signal.lfilter(b, a, x)
def bp(x, f1, f2, o=2): b, a = signal.butter(o, [f1 / (SR / 2), f2 / (SR / 2)], 'band'); return signal.lfilter(b, a, x)
BPM = 124; beat = 60 / BPM; midi = lambda n: 440 * 2 ** ((n - 69) / 12)
prog = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]   # Am F C G
nb = int(DUR / beat) + 1
for b in range(nb):
    t0 = b * beat; ch = prog[(b // 4) % 4]
    BK = [float(x) for x in os.environ.get('BREAK', '9.4,11.5').split(',')]; drums = t0 >= 2.2 and not (BK[0] <= t0 < BK[1]); bass = t0 >= 3.4 and not (BK[0] <= t0 < BK[1]); arp = t0 >= 3.4
    # kick on every beat (sine drop), clap on 2/4, hats on offbeats
    k = np.sin(2 * np.pi * (55 + 90 * np.exp(-np.arange(int(.25 * SR)) / SR * 30)) * np.arange(int(.25 * SR)) / SR) * np.exp(-np.arange(int(.25 * SR)) / SR * 14); add(k, t0, .55) if drums else None
    if drums and b % 2 == 1: add(bp(rng.standard_normal(int(.18 * SR)), 1200, 5000) * env(int(.18 * SR), .002, .05), t0, .22)
    h = hp(rng.standard_normal(int(.06 * SR)), 7000) * env(int(.06 * SR), .001, .02); (add(h, t0 + beat / 2, .10, .3) if drums else None)
    # bass on 8ths
    for j in range(2 if bass else 0):
        f = midi(ch[0] - 24); d = beat / 2 * .9; x = lp(tone(f, d, 'saw'), 420) * env(int(d * SR), .004, .18); add(x, t0 + j * beat / 2, .30)
    # plucked arpeggio on 16ths
    for j in range(4 if arp else 0):
        n = ch[[0, 1, 2, 1][j]] + 12; d = beat / 4 * 1.6; x = lp(tone(midi(n), d, 'sq'), 2600) * env(int(d * SR), .002, .09); add(x, t0 + j * beat / 4, .085, -0.25 if j % 2 else .25)
    if b % 4 == 0:   # pad chord
        d = beat * 4; x = sum(lp(tone(midi(n), d, 'saw'), 1100) for n in ch) / 3 * (np.minimum(np.arange(int(d * SR)) / SR / .4, 1) * np.exp(-np.arange(int(d * SR)) / SR / 3.2)); add(x, t0, .22)
def whoosh(dur=.35, f0=400, f1=5000, g=.5, pan=0.0):
    n = int(dur * SR); t = np.arange(n) / SR; nz = rng.standard_normal(n); out_ = np.zeros(n); k = 6
    for s in range(k):
        a, b = s * n // k, (s + 1) * n // k; fc = f0 * (f1 / f0) ** ((s + .5) / k); out_[a:b] = bp(nz, fc * .7, min(fc * 1.4, SR / 2 - 100))[a:b]
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.5; return out_ * e * g
def impact(g=.9):
    n = int(.7 * SR); t = np.arange(n) / SR; f = 70 * np.exp(-t * 6) + 35; x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 6) + lp(rng.standard_normal(n), 1500) * np.exp(-t * 22) * .5; return x * g
def sparkle():
    out_ = np.zeros(int(1.0 * SR))
    for k, n in enumerate([84, 88, 91, 96, 100, 103]):
        d = .5; t = np.arange(int(d * SR)) / SR; x = np.sin(2 * np.pi * midi(n) * t) * np.exp(-t * 7); i = int(k * .07 * SR); out_[i:i + len(x)] += x * .25
    return out_
def gasp(): n = int(.45 * SR); x = bp(rng.standard_normal(n), 500, 3200) * env(n, .06, .22, r=.15); return x * 1.1
def pop(): n = int(.12 * SR); t = np.arange(n) / SR; return np.sin(2 * np.pi * (700 + 900 * t / .12) * t) * np.exp(-t * 35) * .6
for s in shots:
    t = s['f0'] / 24
    if t <= 0: continue
    add(whoosh(.22, 700, 6000, .30), t - .15, 1, 0)
    if s['id'] in ('worm', 'run'): add(whoosh(.45, 300, 5500, .6), t - .3, 1)
    if s['id'] == 'macro': add(impact(.7), t + .45, 1)
    if s['id'] == 'hand': add(pop(), t + .1, 1); add(whoosh(.7, 200, 2500, .5), t - .1, 1)
    if s['id'] == 'gasp': add(gasp(), t + .2, .9)
    if s['id'] == 'glow': add(sparkle(), t + .5, 1.0)
    if s['id'] == 'sepia': add(lp(whoosh(.5, 200, 1500, .6), 1200), t - .1, 1)
    if s['id'] == 'dusk': add(impact(.5), t, .7)
# riser into the fade
t0 = DUR - 2.6; n = int(2.6 * SR); tt = np.arange(n) / SR; rz = hp(rng.standard_normal(n), 1500) * (tt / 2.6) ** 2 * .35 + np.sin(2 * np.pi * (200 + 800 * (tt / 2.6) ** 2) * tt) * (tt / 2.6) ** 3 * .25; add(rz, t0, 1)
add(impact(1.0), DUR - .5, .9)
# master: gentle compress, fade out, normalise
st = np.stack([L, R], 1); st = np.tanh(st * 1.3) / np.tanh(1.3); fade = np.clip((DUR - np.arange(N) / SR) / .35, 0, 1)[:, None]; st *= fade
st /= max(1e-6, np.abs(st).max()) / .89
import wave
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype('<i2').tobytes())
print('wrote', out, DUR, 's')
