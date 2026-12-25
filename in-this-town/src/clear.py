"""Audio law checks: speech clarity per word, music timing, opening, loudness. Engine format: X @Nullholt."""
import os, sys, numpy as np, soundfile as sf, pyloudnorm as pyln
import mix; from synth import *
z = np.load(os.path.join(mix.film.TMP, 'stems.npz')); v, m, x = z['v'], z['m'], z['x']; bad = 0
def ok(n, c, d=''): global bad; bad += not c; print(('PASS ' if c else 'FAIL ') + n, d)
db = lambda a: 20 * np.log10(np.sqrt((np.asarray(a, float) ** 2).mean()) + 1e-9); seg = lambda a, s, e: a[max(0, int(s * SR)):int(e * SR)]
bg = (m + x).mean(1); M = mix.MINE
for lo, hi in ((330, 1150), (900, 5200)):
    V, B = bp(v, lo, hi), bp(bg, lo, hi); R = [(db(seg(V, w['a'], w['b'])) - db(seg(B, w['a'], w['b'])), w['w'], round(w['a'], 1)) for w in mix.WD if w['b'] - w['a'] > .06]; R.sort(); q = np.array([r[0] for r in R]); ok(f'voice over background {lo}-{hi} Hz', np.median(q) > 12 and np.percentile(q, 10) > 5 and (q < 0).mean() < .02, 'median %.1f dB, 10th pct %.1f, below 0 dB %.1f%%, worst %s' % (np.median(q), np.percentile(q, 10), 100 * (q < 0).mean(), [(round(float(a), 1), b, float(c)) for a, b, c in R[:6]]))
ok('no music at t=0, calm fade over 2.5 s', db(seg(m, 0, .02)) < -70, '%.0f dB at 0-0.02 s, %.0f at 0.6, %.0f at 3' % (db(seg(m, 0, .02)), db(seg(m, .4, .8)), db(seg(m, 2.8, 3.2))))
ok('music out 2.0 s before the twist', db(seg(m, M - 1.94, M - .01)) < -70, '%.0f dB' % db(seg(m, M - 1.94, M - .01)))
ok('main music slams on the word', db(seg(m, M, M + .08)) > -30 and db(seg(m, M, M + .4)) > db(seg(m, M - 6, M - 3)) + 6, '%.0f dB in the first 80 ms, %.0f in 0.4 s; calm bed was %.0f' % (db(seg(m, M, M + .08)), db(seg(m, M, M + .4)), db(seg(m, M - 6, M - 3))))
ok('silence for the stare', db(seg(m, mix.STARE + .25, mix.JAR - .1)) < -60 , '%.0f dB, %.2f-%.2f s' % (db(seg(m, mix.STARE + .25, mix.JAR - .1)), mix.STARE + .25, mix.JAR - .1))
f = np.abs(x[:5 * SR]).max(); ok('opening 5 s clear of loud effects', f < .5 * np.abs(v[:5 * SR]).max(), 'effect peak %.2f vs voice %.2f' % (f, np.abs(v[:5 * SR]).max())); ok('84 effect cues', len(mix.cues()) == 84, len(mix.cues()))
for n in ('mix', 'nomusic'):
    y, sr = sf.read(os.path.join(mix.AU, n + '.wav')); l = pyln.Meter(sr).integrated_loudness(y); from scipy.signal import resample_poly; tp = 20 * np.log10(max(np.abs(resample_poly(y[i:i + sr * 10], 4, 1, axis=0)).max() for i in range(0, len(y), sr * 10))); ok(n + '.wav loudness and true peak', abs(l + 16) < .3 and tp <= -1.0 and np.isfinite(y).all(), '%.2f LUFS, %.2f dBTP, %.2f s' % (l, tp, len(y) / sr))
sys.exit(bad > 0)
