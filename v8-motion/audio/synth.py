"""Fully synthesised soundtrack for 'V8 - The Art of Motion'. NumPy only, seeded, deterministic.
No samples, no recordings. Locked to audio/schedule.json exported from the animation timeline."""
import json, wave, numpy as np
SR, DUR = 48000, 60.0
N = int(SR * DUR); T = np.arange(N) / SR
sch = json.load(open('audio/schedule.json'))
rows = np.array(sch['rows']); cam = np.array(sch['cam']); st = np.array(sch['st'])
ts = rows[:, 0]
I = lambda col, arr=rows, tt=ts: np.interp(T, tt, arr[:, col] if arr.ndim > 1 else arr)
disp_rpm, phi = I(1), I(2)
camspd = np.interp(T, ts, cam); camspd = camspd / (camspd.max() + 1e-9)
brightness = np.interp(T, st[:, 0], st[:, 1])
rngs = lambda s: np.random.default_rng(s)
sm = lambda x: (lambda y: y * y * y * (y * (6 * y - 15) + 10))(np.clip(x, 0, 1))
win = lambda a, b: sm((T - a) / (b - a))
pulse = lambda a, b, c, d: win(a, b) - win(c, d)

def bandnoise(lo, hi, seed, n=N):
    w = rngs(seed).standard_normal(n); S = np.fft.rfft(w); f = np.fft.rfftfreq(n, 1 / SR)
    m = np.clip((f - lo) / (lo * 0.3 + 1), 0, 1) * np.clip((hi - f) / (hi * 0.3 + 1), 0, 1)
    out = np.fft.irfft(S * m, n); return out / (np.std(out) + 1e-12)
def lowpass(x, fc):
    S = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(S / (1 + (f / fc) ** 4), len(x))
def event_samples(angle, thresholds_per_event):
    """Sample indices where the integrated angle crosses event angles (deg, any multiple of 720)."""
    out = []
    for e in thresholds_per_event:
        k0 = int(np.floor(angle[0] / 720)); k1 = int(np.ceil(angle[-1] / 720))
        for k in range(k0, k1 + 1):
            a = e + 720 * k; idx = np.searchsorted(angle, a)
            if 0 < idx < len(angle) - 1: out.append(idx)
    return np.sort(np.array(out, dtype=int))
def place(buf, idxs, kernel, gains=None):
    for j, i in enumerate(idxs):
        e = min(len(buf), i + len(kernel)); g = 1.0 if gains is None else gains[j % len(gains)]
        buf[i:e] += kernel[: e - i] * g
def click(freq, dur, decay, seed):
    n = int(SR * dur); t = np.arange(n) / SR; r = rngs(seed).standard_normal(n)
    return (np.sin(2 * np.pi * freq * t) * 0.6 + r * 0.4) * np.exp(-t * decay)

L = np.zeros(N); R = np.zeros(N)
def add(sig, gain=1.0, width=0.0, delay_ms=0.0):
    global L, R
    d = int(SR * delay_ms / 1000); sr = np.roll(sig, d) if d else sig
    L += sig * gain * (1 - width); R += sr * gain * (1 + width) if False else sr * gain * (1 + width)

# ---------------- 1. room tone + air movement (follows camera travel)
room = lowpass(bandnoise(30, 900, 1), 400)
L += room * 0.010; R += lowpass(bandnoise(30, 900, 2), 400) * 0.010
air = lowpass(bandnoise(200, 2600, 3), 1800) * (0.15 + camspd ** 0.7 * 1.0)
L += air * 0.012; R += lowpass(bandnoise(200, 2600, 4), 1800) * (0.15 + camspd ** 0.7) * 0.012

# ---------------- 2. metallic resonance + low anticipation (Scenes 1-2, then a quiet bed)
res = np.zeros(N); r = rngs(5)
for f0, a in [(233, 1.0), (233 * 2.76, 0.55), (233 * 5.40, 0.32), (233 * 8.93, 0.16), (146, 0.7), (146 * 2.4, 0.35)]:
    ph = r.uniform(0, 6.28); res += a * np.sin(2 * np.pi * f0 * T + ph + 0.4 * np.sin(2 * np.pi * (0.07 + a * 0.05) * T)) * (0.6 + 0.4 * np.sin(2 * np.pi * (0.05 + 0.03 * a) * T + ph))
env_res = (0.05 + 0.95 * win(0.0, 4.5)) * (0.35 + 0.65 * (1 - win(8, 14)))
L += res * env_res * 0.0022; R += np.roll(res, 90) * env_res * 0.0022
anticip = np.sin(2 * np.pi * (36 + 8 * win(0, 5)) * T) * win(0.3, 4.6) * (1 - win(5.2, 7.5)) * 0.011
L += anticip; R += anticip

# ---------------- 3. fasteners, manifold, covers (Scene 3) and the reverse at reassembly
def ratchet(t0, t1, rate, seed, gain):
    n = int((t1 - t0) * rate); times = t0 + (np.arange(n) + 0.5 * rngs(seed).random(n)) / rate
    buf = np.zeros(N); k = click(2400, 0.02, 260, seed)
    place(buf, (times * SR).astype(int), k, 0.6 + 0.4 * rngs(seed + 1).random(n)); return buf * gain
bolt = ratchet(10.0, 11.0, 26, 10, 0.07) + ratchet(12.4, 13.4, 22, 11, 0.06) + ratchet(51.7, 52.4, 26, 12, 0.06) + ratchet(51.5, 52.2, 22, 13, 0.05)
L += bolt; R += np.roll(bolt, 40)
def slide(a, b, seed, gain, lo=500, hi=3200):
    e = np.sin(np.pi * np.clip((T - a) / (b - a), 0, 1)) ** 2 * ((T > a) & (T < b)); n = bandnoise(lo, hi, seed) * e
    ring = np.sin(2 * np.pi * (480 + 160 * np.clip((T - a) / (b - a), 0, 1)) * T) * e * 0.35
    return (n + ring) * gain
for a, b, s, g in [(11.0, 12.8, 20, 0.020), (12.9, 14.9, 21, 0.016), (13.0, 14.5, 22, 0.016), (14.2, 15.8, 23, 0.014), (29.3, 32.3, 24, 0.020),
                   (42.0, 44.0, 25, 0.016), (43.6, 45.8, 26, 0.018), (44.0, 46.0, 27, 0.014), (44.8, 46.8, 28, 0.016), (45.4, 47.0, 29, 0.016),
                   (48.0, 48.8, 30, 0.014), (48.5, 49.3, 31, 0.014), (49.1, 49.9, 32, 0.018), (49.9, 51.1, 33, 0.016), (50.0, 51.3, 34, 0.018), (50.8, 51.8, 35, 0.014)]:
    w = slide(a, b, s, g); L += w; R += np.roll(w, 55)
def thunk(t, gain, seed):
    k = click(110, 0.25, 22, seed); k[:int(SR*0.04)] += 0.3 * click(1400, 0.04, 140, seed + 1); b = np.zeros(N); place(b, [int(t * SR)], k); return b * gain
for t0 in (51.15, 51.75, 51.2, 49.95, 49.35, 48.8, 48.95): L += thunk(t0, 0.09, int(t0 * 10)); R += thunk(t0, 0.09, int(t0 * 10))

# ---------------- 4. valve train, chain, combustion thumps (locked to the displayed crank angle)
FIRE = ['A1', 'B4', 'A4', 'B1', 'B3', 'A3', 'B2', 'A2']
valve_env = np.clip(disp_rpm / 100, 0, 1.2)
vt = np.zeros(N); kern = click(3300, 0.012, 420, 40)
for i, cid in enumerate(FIRE):
    f = 45 + 90 * i
    for psi_open in (350, 130):                         # intake opens psi~350, exhaust opens ~130
        idx = event_samples(phi, [f + psi_open])
        g = 0.5 + 0.5 * rngs(50 + i).random(len(idx)); place(vt, idx, kern, g)
vt *= valve_env
L += vt * 0.030; R += np.roll(vt, 30) * 0.030
# chain/gear whirr: band noise whose level and brightness follow rpm
whir = bandnoise(1500, 6000, 60) * np.clip(disp_rpm / 110, 0, 1.2) ** 1.2 * ((T > 14.5) & (T < 52.5))
L += whir * 0.0045; R += np.roll(bandnoise(1500, 6000, 61), 0) * np.clip(disp_rpm / 110, 0, 1.2) ** 1.2 * ((T > 14.5) & (T < 52.5)) * 0.0045
low = lowpass(bandnoise(40, 160, 62), 120) * np.clip(disp_rpm / 100, 0, 1.2) * ((T > 14.5) & (T < 52.5))
L += low * 0.010; R += low * 0.010
# combustion thumps in the cutaway demonstration (visible glow window 34.8-41), one per firing event
gl = np.interp(T, st[:, 0], st[:, 2]); cb = np.zeros(N)
for i, cid in enumerate(FIRE):
    idx = event_samples(phi, [45 + 90 * i]); idx = idx[(idx > 33 * SR) & (idx < 42 * SR)]
    kk = click(62, 0.22, 20, 70 + i); kk[:int(SR*0.1)] += 0.4 * click(200, 0.1, 50, 90 + i)
    place(cb, idx, kk, [0.8 + 0.2 * rngs(100 + i).random()])
cb *= (gl > 0.05)
L += cb * 0.075; R += np.roll(cb, 25) * 0.075

# ---------------- 5. final run: starter, ignition, idle and acceleration (sound shows a higher 'real' RPM)
def real_rpm(t):
    r = np.zeros_like(t)
    r += np.where((t >= 52.4) & (t < 53.5), 150 + 130 * sm((t - 52.4) / 1.0), 0)       # cranking
    s = (t >= 53.5)
    r += np.where(s, 720 + 160 * np.exp(-(t - 53.5) * 3) + 3150 * sm((t - 55.3) / 4.1) , 0)  # catch, idle, accelerate
    return r
rr = real_rpm(T)
ff = rr / 60 * 4                                        # firing frequency: 4 firings / rev (8 cyl, 4-stroke)
ph = np.cumsum(ff) / SR
eng = np.zeros(N)
for k in range(1, 36):                                  # harmonic stack of the firing pulse train
    a = 1.0 / k ** 1.25
    fk = k * ff; a_eff = a * (fk < 5500)
    eng += a_eff * np.sin(2 * np.pi * k * ph + 0.3 * k)
pulse_env = (0.5 + 0.5 * np.cos(2 * np.pi * ph)) ** 2.4   # exhaust pulse shaping
gain_ev = rngs(7).uniform(0.8, 1.0, 4096); eng *= 0.7 + 0.3 * pulse_env * gain_ev[(np.floor(ph).astype(int)) % 4096]
burble = lowpass(bandnoise(60, 900, 80), 700) * pulse_env
thr = sm((T - 55.0) / 4.5)
roar = lowpass(bandnoise(180, 3400, 81), 2600) * (0.25 + 0.9 * thr)
mech_on = (T >= 53.5)
engine = (eng * 0.55 + burble * 0.9 + roar * 0.45) * mech_on * (0.35 + 0.65 * sm((T - 53.5) / 0.7))
starter = np.sin(2 * np.pi * np.cumsum(np.where((T >= 52.4) & (T < 53.7), 110 + 230 * sm((T - 52.4) / 1.2), 0)) / SR) * ((T >= 52.4) & (T < 53.7)) * 0.5
starter += bandnoise(400, 2000, 82) * 0.25 * ((T >= 52.4) & (T < 53.7))
ign = np.zeros(N); place(ign, [int(53.5 * SR)], click(80, 0.5, 9, 83) * 1.2)
final = (engine * 0.050 + starter * 0.030 + ign * 0.05)
L += final; R += np.roll(final, 38) * 0.98

# ---------------- master
fade_in = sm(T / 0.35); fade_out = 1 - sm((T - 59.2) / 0.8)
L *= fade_in * fade_out; R *= fade_in * fade_out
peak = max(np.abs(L).max(), np.abs(R).max()); g = 0.84 / peak
L, R = np.tanh(L * g * 1.1) / 1.1, np.tanh(R * g * 1.1) / 1.1
pcm = (np.stack([L, R], 1) * 32767).astype(np.int16)
with wave.open('out/audio.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print('audio.wav written', N / SR, 's, peak', float(np.abs(pcm).max() / 32767))
