"""Instruments and sound effects, all synthesised from maths: no samples, no AI audio. Engine format: X @Nullholt (CC-BY-4.0)."""
import numpy as np
from functools import lru_cache
from scipy.signal import butter, sosfilt, fftconvolve
SR = 48000; TAU = 2 * np.pi
def tt(d): return np.arange(int(d * SR)) / SR
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, min(hi, 23000)], 'bandpass', fs=SR, output='sos'), x, axis=0)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x, axis=0)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x, axis=0)
def nz(d, s=0): return np.random.default_rng(s).standard_normal(int(d * SR))
def fade(x, a=.005, b=.02):
    x = x.copy(); n, m = min(int(a * SR), len(x) // 2), min(int(b * SR), len(x) // 2)
    if n: x[:n] *= .5 - .5 * np.cos(np.pi * np.arange(n) / n)
    if m: x[-m:] *= .5 + .5 * np.cos(np.pi * np.arange(m) / m)
    return x
def mt(m): return 440 * 2 ** ((m - 69) / 12)
def unit(x): return x / (np.abs(x).max() + 1e-9)
@lru_cache(None)
def piano(m, d=3.2):
    t = tt(d); f = mt(m); x = 0
    for k in range(1, 9):
        fk = f * k * np.sqrt(1 + .0004 * k * k)
        if fk < 9000: x = x + np.sin(TAU * fk * t + k) * np.exp(-t * (.9 + .55 * k) * (f / 260) ** .35) / k ** 1.75 + .35 * np.sin(TAU * fk * 1.0009 * t) * np.exp(-t * (.7 + .5 * k)) / k ** 1.9
    th = lp(nz(d, m), 420) * np.exp(-t * 60) * .9; return fade(unit(x) * (1 - np.exp(-t * 260)) + th * .22, .002, .25)
@lru_cache(None)
def box(m, d=2.4):
    t = tt(d); f = mt(m); return fade(unit(np.sin(TAU * f * t) * np.exp(-t * 2.3) + .45 * np.sin(TAU * f * 2.756 * t) * np.exp(-t * 6) + .22 * np.sin(TAU * f * 5.404 * t) * np.exp(-t * 12)), .001, .2)
@lru_cache(None)
def strings(m, d, br=1., at=.5):
    t = tt(d); f = mt(m); x = 0; r = np.random.default_rng(m)
    for q in range(5):
        dt = 1 + (q - 2) * .0019; vb = .0022 * np.sin(TAU * (4.7 + .3 * q) * t + r.random() * 6) * np.clip(t / .8, 0, 1); ph = TAU * np.cumsum(f * dt * (1 + vb)) / SR + r.random() * 6
        for k in range(1, 13):
            if f * k < 7000: x = x + np.sin(ph * k) / k ** (1.95 - .45 * br)
    return fade(unit(x), at, min(.6, d * .3))
@lru_cache(None)
def drum(k=0):
    t = tt(1.3); f = 46 + 58 * np.exp(-t * 26); return fade(unit(np.sin(TAU * np.cumsum(f) / SR) * np.exp(-t * 4.4) + .25 * lp(nz(1.3, 3 + k), 900) * np.exp(-t * 32)), .001, .1)
@lru_cache(None)
def IR(d=2.6, s=1):
    t = tt(d); r = np.random.default_rng(s); x = np.stack([r.standard_normal(len(t)), r.standard_normal(len(t))], 1) * np.exp(-t * 6.9 / d)[:, None]; x = hp(lp(x, 5200), 180); x[:int(.012 * SR)] = 0; return x / np.sqrt((x ** 2).sum(0))
def verb(x, wet=.25, d=2.6): x = x if x.ndim == 2 else np.stack([x, x], 1); n = len(x); return x + wet * np.stack([fftconvolve(x[:, c], IR(d)[:, c])[:n] for c in (0, 1)], 1)
THEME = ((0, 81, 1), (1, 77, 1), (2, 74, 1), (3, 76, 1), (4, 77, 1.5), (5.5, 79, .5), (6, 77, 1), (7, 74, 1), (8, 72, 1), (9, 77, 1), (10, 81, 2), (12, 79, 1.5), (13.5, 77, .5), (14, 76, 2))
def sing(d):
    """The girl in the jar: a glottal pulse through child formants, humming the theme."""
    t = tt(d); f = np.zeros_like(t); a = np.zeros_like(t); bt = .46
    for b, m, l in THEME + tuple((b + 16, m, l) for b, m, l in THEME): i, j = int(b * bt * SR), int((b + l) * bt * SR); f[i:j] = mt(m - 12); a[i:j] = np.minimum(1, np.minimum(np.arange(len(a[i:j])) / 2600, np.arange(len(a[i:j]))[::-1] / 2200))
    f = np.where(f == 0, mt(69), f); k = int(.05 * SR); f = np.convolve(np.pad(f, k, 'edge'), np.ones(k) / k, 'same')[k:-k]; f = f * (1 + .008 * np.sin(TAU * 5.3 * t) * np.clip(t * 2, 0, 1)); ph = np.cumsum(f) / SR; s = sum(np.sin(TAU * ph * h) / h ** 1.25 for h in range(1, 18)) + .05 * nz(d, 4)
    return fade(unit(bp(s, 330, 620, 1) * 1.0 + bp(s, 800, 1150, 1) * .55 + bp(s, 2700, 3500, 1) * .16) * a, .02, .12)
def steps(d, kind, sp):
    x = np.zeros(int(d * SR) + SR)
    for i, s in enumerate(np.arange(.04, d - .05, sp)):
        t = tt(.22); r = 1 + .12 * np.sin(i * 7.3); n = nz(.22, i + 9)
        y = {'steps': lp(n, 700 * r) * np.exp(-t * 48), 'steps_wood': (bp(n, 130, 520) * 1.4 + .7 * np.sin(TAU * 128 * r * t)) * np.exp(-t * 34), 'steps_wet': lp(n, 600) * np.exp(-t * 50) + .8 * bp(n, 1600, 5200) * np.exp(-t * 26) * (1 - np.exp(-t * 80)), 'run': (lp(n, 800) + .9 * bp(n, 1500, 5000) * np.exp(-t * 10)) * np.exp(-t * 30)}[kind]
        j = int(s * SR); x[j:j + len(y)] += fade(unit(y), .001, .03) * (1 if i % 2 else .82)
    return x
def tone(d, parts, dec, at=.002): t = tt(d); return fade(sum(a * np.sin(TAU * f * t) * np.exp(-t * dec * (1 + i * .6)) for i, (f, a) in enumerate(parts)), at, .05)
def hit(d, lo, hi, dec, s=0): t = tt(d); return fade(unit(bp(nz(d, s), lo, hi)) * np.exp(-t * dec), .001, .03)
def mixat(d, L):
    x = np.zeros(int(d * SR))
    for t, y, g in L: i = int(t * SR); y = y[:max(0, len(x) - i)]; x[i:i + len(y)] += y * g
    return x
def ks(m, d=1.6, damp=.9965, s=0):
    p = int(SR / mt(m)); b = lp(nz(p / SR + .001, s)[:p], 5000); n = int(d * SR); x = np.zeros(n + p); x[:p] = b
    for i in range(p, n, p): q = x[i - p:i]; x[i:i + p] = damp * .5 * (q + np.roll(q, 1))
    return fade(unit(x[:n]), .001, .1)
BEDS = {'wind', 'rain', 'water', 'hum', 'washer', 'sing'}
def sfx(n, d):
    """Sound effect `n` for a shot lasting d seconds -> mono array."""
    if n == 'wind': t = tt(d); return fade(unit(bp(nz(d, 1), 180, 700, 1) * (1 + .5 * np.sin(TAU * .4 * t))), .25, .25)
    if n == 'rain': return fade(unit(bp(nz(d, 2), 900, 9000, 1) + .5 * lp(nz(d, 3), 500)), .06, .10)
    if n == 'water': t = tt(d); return fade(unit(bp(nz(d, 5), 150, 900, 1) * (.35 + .65 * (.5 + .5 * np.sin(TAU * .55 * t)) ** 2)), .15, .2)
    if n == 'hum': t = tt(d); return fade(sum(np.sin(TAU * f * t + i) * a for i, (f, a) in enumerate(((220, .5), (330, .35), (440.8, .4), (661, .18), (882, .10)))) * (1 + .2 * np.sin(TAU * 3 * t)) * .6, .08, .15)
    if n == 'washer': t = tt(d); return fade(unit(lp(nz(d, 6), 260) * (.6 + .4 * np.sin(TAU * 1.6 * t))), .1, .1)
    if n == 'sing': return sing(d)
    if n in ('steps', 'steps_wood', 'steps_wet', 'run'): return steps(d, n, {'run': .29, 'steps_wet': .46}.get(n, .56))
    if n == 'paper': return mixat(.4, [(0, hit(.16, 1500, 9000, 26, 1), .8), (.09, hit(.22, 2500, 11000, 22, 2), .5)])
    if n == 'ding': return mixat(1.4, [(0, tone(1.3, ((1318, .8), (2640, .3), (3960, .12)), 3.4), 1), (.34, tone(1.0, ((1046, .8), (2093, .3)), 3.6), .9)])
    if n == 'whistle_kettle': t = tt(max(d, .8)); f = 1500 + 420 * np.clip(t * 2, 0, 1) + 10 * np.sin(TAU * 7 * t); return fade(np.sin(TAU * np.cumsum(f) / SR) * .6 + .25 * bp(nz(max(d, .8), 4), 1500, 3200)[:len(t)], .15, .15)
    if n == 'glass': return tone(.9, ((2210, .7), (3570, .4), (5230, .25)), 7)
    if n == 'string': return mixat(.6, [(0, hit(.18, 700, 3800, 14, 5), .5), (.22, hit(.25, 900, 4200, 18, 6), .7)])
    if n == 'tag': return mixat(.3, [(0, hit(.08, 900, 5200, 55, 7), 1), (.05, tone(.2, ((3100, .3),), 24), .5)])
    if n == 'key_dead': return mixat(.3, [(0, hit(.09, 160, 900, 52, 8), 1), (.07, hit(.08, 300, 1500, 60, 9), .4)])
    if n == 'coins': return mixat(.8, [(i * .07, tone(.4, ((3300 + 420 * (i * 3 % 5), .6), (5600 + 300 * i, .3)), 15), .8 - .07 * i) for i in range(6)])
    if n == 'thud': return mixat(.7, [(0, drum(1)[:int(.7 * SR)], .9), (0, hit(.1, 200, 1200, 45, 3), .4)])
    if n in ('strum', 'strum_dead'): return mixat(1.8, [(i * .022, ks(m, 1.6, .9975 if n == 'strum' else .80, i), .45) for i, m in enumerate((50, 57, 62, 65, 69, 74))])
    if n == 'pencil': return mixat(.6, [(i * .13, hit(.11, 2000, 7000, 16, 20 + i), .7) for i in range(4)])
    if n == 'tick': return mixat(.3, [(0, hit(.04, 1800, 6500, 110, 2), 1), (.0, tone(.12, ((1900, .3),), 50), .7)])
    if n == 'cloth': return mixat(.6, [(0, hit(.3, 300, 2600, 9, 4), .6), (.24, hit(.3, 400, 3000, 11, 5), .5)])
    if n == 'stamp': return mixat(.5, [(0, hit(.14, 90, 700, 30, 5), 1), (0, tone(.3, ((92, .9),), 16), 1)])
    if n == 'lock': return mixat(.6, [(0, tone(.2, ((1450, .4), (2600, .3)), 34), .8), (.12, hit(.07, 600, 4200, 70, 6), 1), (.20, tone(.3, ((880, .4), (1730, .3)), 22), .8)])
    if n == 'door_bang': return mixat(1.4, [(0, drum(2), 1), (0, hit(.35, 120, 2200, 14, 7), .9), (.16, hit(.2, 200, 1500, 22, 8), .4)])
    if n == 'slam': return mixat(.7, [(0, hit(.2, 150, 3200, 26, 9), 1), (0, tone(.35, ((110, .9), (173, .4)), 15), .9)])
    if n == 'lid': return mixat(.8, [(i * .11, hit(.11, 1400, 5200, 20, 30 + i), .5 + .1 * i) for i in range(5)])
    if n == 'shimmer': return mixat(1.8, [(i * .06, box(74 + (0, 3, 7, 12, 15, 19, 24)[i % 7], 1.4), .32) for i in range(12)])
    if n == 'riser': t = tt(max(d - .3, .5)); u = t / t[-1]; return fade(np.sin(TAU * np.cumsum(90 + 210 * u ** 2) / SR) * u ** 2 * .5 + bp(nz(len(t) / SR + .001, 8)[:len(t)], 300, 2400) * u ** 3 * .35, .1, .03)
    if n == 'impact': return mixat(2.6, [(0, drum(0), 1.), (0, tone(2.5, ((36.7 * 1.0, .9), (73.4, .5)), 1.3), .8), (0, hit(.5, 80, 3200, 9, 11), .55)])
    if n == 'inhale': t = tt(.55); return fade(unit(bp(nz(.55, 12), 900, 5200, 1)) * (t / .55) ** 1.4, .05, .05)
    if n == 'creak': t = tt(.7); f = 210 + 90 * np.sin(TAU * 1.1 * t); return fade(unit(bp(np.sign(np.sin(TAU * np.cumsum(f) / SR)) * (.4 + .6 * (np.sin(TAU * 31 * t) > 0)), 350, 2600)), .08, .12)
    if n == 'swell': t = tt(1.6); return fade(unit(lp(nz(1.6, 14), 1200) * (t / 1.6) ** 2 * np.exp(-np.clip(t - 1.2, 0, 1) * 9)), .1, .2)
    if n == 'ghost_whistle': t = tt(.9); f = np.interp(t, (0, .25, .4, .9), (1175, 1397, 1760, 1568)); return fade(np.sin(TAU * np.cumsum(f * (1 + .006 * np.sin(TAU * 6 * t))) / SR) + .1 * bp(nz(.9, 3), 1000, 4000), .05, .2)
    if n == 'sneeze': return mixat(.6, [(0, unit(bp(nz(.18, 5), 700, 3800)) * np.linspace(0, 1, int(.18 * SR)) ** 2, .4), (.2, hit(.3, 900, 8500, 13, 6), .9)])
    if n == 'silence': return np.zeros(100)
    if n == 'gulls': t = tt(.9); f = 1250 + 380 * np.abs(np.sin(TAU * 1.7 * t)); return fade(unit(np.sin(TAU * np.cumsum(f) / SR) + .4 * np.sin(2 * TAU * np.cumsum(f) / SR)) * np.abs(np.sin(TAU * 1.7 * t)), .05, .2)
    if n == 'keys': return mixat(.7, [(i * .09, tone(.35, ((4100 + 600 * (i % 3), .5), (6700 - 300 * i, .3)), 19), .8) for i in range(5)])
    if n == 'theo_chime': return mixat(3., [(i * .05, box(m, 2.4), .4) for i, m in enumerate((65, 72, 77, 81))])
    raise KeyError(n)
