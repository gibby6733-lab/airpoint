# Free procedural sound design: drone + heartbeat + whooshes on cuts + impacts + water. usage: sfx.py scenes.txt out.wav seconds
import sys, re, numpy as np, wave
sr = 44100
sc = []
for l in open(sys.argv[1]):
    m = re.match(r'\s*([\d.]+)\s+([\d.]+) s\s+(.*)', l)
    if m: sc.append((float(m[1]), float(m[2]), m[3].strip()))
t0 = float(sys.argv[4]) if len(sys.argv) > 4 else 0.0; sc = [(a - t0, d, nm) for a, d, nm in sc if a + d > t0]; dur = float(sys.argv[3]) - t0; n = int(dur * sr); t = np.arange(n) / sr
rng = np.random.default_rng(7)
def lp(x, a):  # one-pole lowpass
    y = np.empty_like(x); s = 0.0
    for i in range(len(x)): s += a * (x[i] - s); y[i] = s
    return y
# drone
swell = 0.75 + 0.25 * np.sin(2 * np.pi * 0.06 * t)
drone = (0.5 * np.sin(2 * np.pi * 55 * t) + 0.32 * np.sin(2 * np.pi * 82.5 * t + 1.3 * np.sin(0.2 * t)) + 0.18 * np.sin(2 * np.pi * 110.4 * t) + 0.08 * np.sin(2 * np.pi * 164.8 * t)) * swell
noise = lp(rng.standard_normal(n), 0.015); noise /= np.abs(noise).max() + 1e-9
bed = drone * 0.5 + noise * 0.25
# heartbeat
hb = np.zeros(n)
def thump(at, amp, f=52, d=0.14):
    i = int(at * sr); L = int(0.5 * sr)
    if i >= n: return
    k = np.arange(min(L, n - i)) / sr; hb[i:i + len(k)] += amp * np.sin(2 * np.pi * f * k * (1 - 0.3 * k)) * np.exp(-k / d)
bt = 0.5
while bt < dur: thump(bt, 0.9); thump(bt + 0.3, 0.55, 46); bt += 1.05
# whooshes / impacts / water
fx = np.zeros(n)
def whoosh(at, length=0.45, amp=0.5):
    i = int(at * sr); L = int(length * sr)
    if i >= n: return
    L = min(L, n - i); x = rng.standard_normal(L); out = np.empty(L); s = 0.0
    for j in range(L):
        a = 0.02 + 0.5 * (j / L) ** 1.5; s += a * (x[j] - s); out[j] = s
    env = np.sin(np.pi * (np.arange(L) / L)) ** 1.5; fx[i:i + L] += out * env * amp * 6
def impact(at, amp=0.8):
    i = int(at * sr); L = int(0.9 * sr)
    if i >= n: return
    L = min(L, n - i); k = np.arange(L) / sr; fx[i:i + L] += amp * (np.sin(2 * np.pi * 42 * k * (1 - 0.4 * k)) * np.exp(-k / 0.25) + 0.3 * rng.standard_normal(L) * np.exp(-k / 0.04))
def water(a, b):
    i, j = int(a * sr), min(n, int(b * sr))
    if j <= i: return
    x = lp(rng.standard_normal(j - i), 0.12); x /= np.abs(x).max() + 1e-9; f = np.minimum(1, np.minimum(np.arange(j - i) / (0.3 * sr), (j - i - np.arange(j - i)) / (0.3 * sr))); fx[i:j] += 0.35 * x * f
def ring(at, count=3):
    for c in range(count):
        i = int((at + c * 0.9) * sr); L = int(0.55 * sr)
        if i >= n: continue
        L = min(L, n - i); k = np.arange(L) / sr; fx[i:i + L] += 0.25 * (np.sin(2 * np.pi * 1400 * k) + np.sin(2 * np.pi * 1700 * k)) * np.exp(-k / 0.5) * (np.sin(2 * np.pi * 18 * k) > 0)
for a, d, name in sc:
    a = max(a, 0.0)
    if a > dur: break
    if re.search(r'hunt begins|who you are|now the hunt|honest part|honest ending|so let me ask|december 2|escobar is dead|what we do know', name): whoosh(max(0, a - 0.2), 0.5, 0.35)
    if re.search(r'hunt begins|honest|ive got him|escobar is dead|fugitive|experiment|never|stamp|too late|gone|shootout|burst', name): impact(a, 0.9)
    if 'waterfall' in name: water(a, a + d)
    if re.search(r'you do call|call family|ive got|still talking', name): ring(a + 0.1, 2)
out = bed * 0.16 + hb * 0.10 + fx * 0.55
out = np.tanh(out * 1.2)
st = np.stack([out, np.roll(out, 40)], 1)  # tiny stereo offset
pcm = (st / (np.abs(st).max() + 1e-9) * 0.9 * 32767).astype('<i2')
w = wave.open(sys.argv[2], 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes(pcm.tobytes()); w.close()
