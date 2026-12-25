"""Original score, sound design, ducking and mastering. Exports audio/mix.wav and audio/nomusic.wav. Engine format: X @Nullholt."""
import json, os, sys, numpy as np, soundfile as sf, pyloudnorm as pyln
from multiprocessing import Pool
from synth import *
import film
AU = film.AU; WD = film.WORDS; DUR = film.DUR; N = int(round(DUR * SR)); TL = film.TL
at = lambda ph: next(s['t0'] + s['lead'] for s in TL if s['ph'] == ph); MINE = next(w['a'] for w in WD if w['w'].startswith('MINE')); THEO = WD[-1]['a']; RING = at('My brother was sitting'); STARE = at('He opened his mouth.'); JAR = at('He put the jar')
def put(b, t, x, g=1., pan=0.):
    i = int(round(t * SR)); x = x[max(0, -i):]; i = max(i, 0); x = x[:max(0, N - i)]; b[i:i + len(x), 0] += x * g * np.cos((pan + 1) * np.pi / 4) * 1.414; b[i:i + len(x), 1] += x * g * np.sin((pan + 1) * np.pi / 4) * 1.414
def gate(b, t0, t1, a, r): t = np.arange(N) / SR; return b * (np.clip((t - t0) / a, 0, 1) if a else (t >= t0))[:, None] * np.clip((t1 - t) / r, 0, 1)[:, None]
CH = ((38, 62, 65, 69), (34, 58, 62, 65), (41, 60, 65, 69), (36, 60, 64, 67)) # Dm Bb F C
def intro(_=0):
    b = np.zeros((N, 2)); bar = 2.9; g1, g2, g3 = at('First, his guitar'), at('Next Friday,'), at('The Collector took down'); k = 0; end = MINE - 2.0
    while .12 + k * bar < end:
        t = .12 + k * bar; c = CH[k % 4]; q = bar / 4; thin = t >= g3 - .5
        if not thin:
            put(b, t, piano(c[0] + 12), .30, -.1)
            for i, m in enumerate((c[1], c[2], c[3], c[2])): put(b, t + i * q, piano(m), .19 - .03 * (i % 2), .15 * (i - 1.5))
        if k // 4 % 2 == 0 or thin:
            for be, m, l in THEME:
                if be // 4 == k % 4: put(b, t + (be % 4) * q, box(m), .085, .3)
        if t >= g1 - .5: [put(b, t, strings(m - 12 * (m == c[0]) * 0, bar + .5, .5), .045, p) for m, p in ((c[0] + 12, -.4), (c[1], .3), (c[3], .5))]
        if g2 - .5 <= t < g3 - .5: [put(b, t + i * q / 2, strings(c[0] + 12, .3, .9, .015), .085 if i % 4 else .13, -.2) for i in range(8)]; put(b, t, drum(0), .20)
        k += 1
    return gate(verb(b, .30), .0, end, 2.5, .05)
def main_(_=0):
    b = np.zeros((N, 2)); nb = round((RING - MINE) / 2.4); bar = (RING - MINE) / nb; q = bar / 4; run = at('I ran.')
    for k in range(nb):
        t = MINE + k * bar; c = CH[k % 4]; big = k < 2 or t > run - 1.2; calm = 2 <= k < 6; g = 1.15 if big else .46 if calm else .9
        put(b, t, piano(c[0], 4.), .42 * g, -.1); put(b, t, piano(c[0] + 12, 4.), .30 * g, .1); [put(b, t, strings(m, bar + .35, 1., .01 if k == 0 else .12), .085 * g, p) for m, p in ((c[0] + 12, -.3), (c[1], -.5), (c[2], .4), (c[3], .55), (c[1] + 12, .1))]
        for i in range(8): put(b, t + i * q / 2, piano((c[1], c[2], c[3], c[2] + 12)[i % 4]), .15 * g, .3 * np.sin(i))
        if not calm: put(b, t, drum(0), .46 * g); put(b, t + 2.5 * q, drum(1), .28 * g)
        if k >= 4: [put(b, t + (be % 4) * q, strings(m, l * q + .2, .8, .08), .055 * g, .2) for be, m, l in THEME if be // 4 == k % 4]
    for m, g in ((38, .42), (50, .30), (62, .15), (69, .12), (77, .10)): put(b, RING, piano(m, 5.), g) # let it ring at the emotional peak
    put(b, RING, strings(62, 2.4, .5, .03), .06); return gate(verb(b, .30), MINE, STARE + .15, 0, 1.1)
def outro(_=0): # laid backwards from the final word so F major lands on it
    b = np.zeros((N, 2)); C2 = ((34, 58, 62, 65), (36, 60, 64, 67), (38, 62, 65, 69), (34, 58, 62, 65), (43, 58, 62, 67), (36, 60, 65, 67)); nb = max(2, int((THEO - JAR) // 2.7)); bar = (THEO - JAR) / nb
    for k in range(nb):
        t = JAR + k * bar; c = C2[len(C2) - nb + k] if nb <= len(C2) else C2[(k - nb) % len(C2)]; q = bar / 4; last = k == nb - 1; put(b, t, piano(c[0] + 12, 3.6), .20)
        for i, m in enumerate(c[1:]): put(b, t + i * q, piano(m), .13, .2 * (i - 1))
        for be, m, l in THEME:
            if be // 4 == k % 4 and not (last and be % 4 >= 2): put(b, t + (be % 4) * q, box(m), .06, .3)
        put(b, t, strings(c[2], bar + .4, .35, .6), .028, -.3)
    for i, m in enumerate((41, 53, 60, 65, 69, 77)): put(b, THEO + i * .012, piano(m, 3.4), .20)
    [put(b, THEO, strings(m, DUR - THEO, .4, .35), .035, p) for m, p in ((53, -.3), (60, .3), (69, .1))]; [put(b, THEO + .75 + i * .38, box(m), .09, .2) for i, m in enumerate((77, 81, 84))]; return gate(verb(b, .32), JAR - .02, DUR, .6, .7)
G = dict(wind=.10, rain=.065, water=.09, hum=.020, washer=.13, sing=.085, steps=.16, steps_wood=.20, steps_wet=.15, run=.24, paper=.15, ding=.20, whistle_kettle=.07, glass=.07, string=.14, tag=.22, key_dead=.15, coins=.12, thud=.24, strum=.13, strum_dead=.14, pencil=.12, tick=.16, cloth=.14, stamp=.36, lock=.20, door_bang=.50, slam=.46, lid=.17, shimmer=.13, riser=.26, impact=.62, inhale=.12, creak=.12, swell=.24, ghost_whistle=.11, sneeze=.17, silence=0, gulls=.045, keys=.13, theo_chime=.10)
PRI = dict(steps=1, steps_wet=2, water=2, wind=2, cloth=1, paper=2, hum=2, pencil=2, tick=3, glass=3, tag=3, string=2, rain=2, gulls=2, washer=2, coins=3) # lowest goes first when trimming to 84
def cues():
    """Every cue as [name, start, end]; beds that continue across a cut are one cue. Exactly 84 are kept."""
    L = []; last = {}
    for s in TL:
        for nm, dt in s['fx']:
            if nm == 'silence': continue
            t = s['t0'] + dt
            if nm in BEDS and nm in last and t - last[nm][2] < .12: last[nm][2] = s['t1']; continue
            c = [nm, t, s['t1']]; L.append(c); last[nm] = c
    while len(L) > 84: # drop the least important cue that has the closest neighbour, so sound stays spread over the film
        S = sorted(L, key=lambda c: c[1]); T_ = [c[1] for c in S]; gap = [min([abs(T_[k] - T_[q]) for q in (k - 1, k + 1) if 0 <= q < len(S)]) for k in range(len(S))]; k = min(range(len(S)), key=lambda k: (PRI.get(S[k][0], 5), gap[k])); S.pop(k); L = S
    return sorted(L, key=lambda c: c[1])
def effects(_=0):
    b = np.zeros((N, 2)); L = cues()
    for n, (nm, a, e) in enumerate(L):
        if nm in BEDS: e = min(e + .10, MINE - .30) if nm == 'sing' else e + .10
        put(b, a, sfx(nm, max(e - a, .2)), G[nm] * (.45 if a < 5 else 1), 0 if nm in BEDS else .25 * np.sin(n * 2.1))
    return gate(verb(b, .10, 1.4), 0, DUR, .02, .5), len(L)
def run(f): return globals()[f]()
if __name__ == '__main__':
    with Pool(4) as p: I, M, O, (X, n) = p.map(run, ('intro', 'main_', 'outro', 'effects'), 1)
    v, sr = sf.read(os.path.join(AU, 'voice.wav')); assert sr == SR, sr; v = v if v.ndim == 1 else v.mean(1); v = np.pad(v, (0, max(0, N - len(v))))[:N]
    P = [[WD[0]['a'], WD[0]['b']]] # phrases: words with no real gap between them
    for w_ in WD[1:]:
        if w_['a'] - P[-1][1] > .10: P.append([w_['a'], w_['b']])
        else: P[-1][1] = w_['b']
    P = [(max(0, a - .05), b + .06) for a, b in P]; m0 = pyln.Meter(SR); G0 = np.zeros(len(P)); src = v
    for _ in range(6): # leveling only: one constant gain per phrase, faded in the pauses, never inside speech
        c = np.interp(np.arange(N) / SR, np.array([t for a, b in P for t in (a, max(b, a + .01))]), np.repeat(G0, 2)); v = src * 10 ** (c / 20); need = -16 - m0.integrated_loudness(np.stack([v, v], 1)); G0 = G0 + np.array([min(0, -1.35 - need - 20 * np.log10(np.abs(v[int(a * SR):int(b * SR)]).max() + 1e-9)) for a, b in P])
    print('phrase leveling for headroom: %d of %d phrases, deepest %.1f dB' % ((G0 < -.05).sum(), len(P), G0.min())); assert G0.min() > -2.0, 'would leave the +/-5 dB range'
    e = np.abs(v); w = int(.02 * SR); e = np.sqrt(np.convolve(e ** 2, np.ones(w) / w, 'same')); on = (e > .012).astype(float); k = int(.12 * SR); on = np.convolve(np.maximum.reduce([np.roll(on, s) for s in (-k, -k // 2, 0, k // 2, k)]), np.ones(k) / k, 'same').clip(0, 1)[:, None]
    def under(x): c = x - on * (.74 * bp(x, 330, 1150, 1) + .55 * bp(x, 900, 5200, 1)); return c * 10 ** (-3.6 * on / 20)
    mus = I * .9 + M * .92 + O * 1.05; V = np.stack([v, v], 1); m = pyln.Meter(SR); vl = m.integrated_loudness(V); mg = float(os.environ.get('MG', .39)); hitp = (np.arange(N) / SR >= MINE) & (np.arange(N) / SR < MINE + 1.05); du = under(mus); du[hitp] = mus[hitp] * 1.0 # the slam is not ducked
    bg = du * mg; fx = under(X) * 1.0; np.savez(os.path.join(film.TMP, 'stems.npz'), v=v.astype('f4'), m=bg.astype('f4'), x=fx.astype('f4'), on=on[:, 0].astype('f4'))
    for name, y in (('mix', V + bg + fx), ('nomusic', V + fx)):
        from scipy.ndimage import minimum_filter1d, uniform_filter1d
        rest = y - V; pk = 10 ** (-1.1 / 20); h = int(.004 * SR)
        for _ in range(4): # only music and effects give way at a peak; the voice is never limited
            g = 10 ** ((-16 - m.integrated_loudness(y)) / 20); room = np.maximum(pk / g - np.abs(v), 0)[:, None]; r = np.minimum(1, (room / np.maximum(np.abs(rest), 1e-9)).min(1)); r = uniform_filter1d(minimum_filter1d(r, 2 * h + 1), h); y = V + rest * r[:, None]
        g = 10 ** ((-16 - m.integrated_loudness(y)) / 20); y = y * g; print(name, 'gain %.2f dB, music/effects dipped on %.2f%% of samples' % (20 * np.log10(g), 100 * (r < .99).mean())); print('  voice alone peaks at %.2f dBFS' % (20 * np.log10(np.abs(v).max() * g)))
        sf.write(os.path.join(AU, name + '.wav'), y, SR, subtype='PCM_24'); print(name, 'LUFS %.2f' % m.integrated_loudness(y), 'peak %.2f dBFS' % (20 * np.log10(np.abs(y).max())))
    print('voice LUFS %.1f' % vl, '| sfx cues', n, '| MINE', MINE, 'RING', round(RING, 2), 'STARE', round(STARE, 2), 'JAR', round(JAR, 2), 'THEO', THEO)
