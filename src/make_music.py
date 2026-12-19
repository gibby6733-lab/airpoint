"""Synthesize a calm ambient pad in code (original; no samples, no third-party license).

Run:  python3 -I src/make_music.py <out.wav> <seconds>
Deterministic (fixed seed). Slow chord changes, soft detuned partials, gentle
tremolo, low-pass, and a synthetic reverb tail.
"""
import sys
import wave
import numpy as np

out_path, seconds = sys.argv[1], float(sys.argv[2])
SR = 44100
rng = np.random.default_rng(7)
n = int(SR * seconds)
t = np.arange(n) / SR

# A slow, open progression (D major 7 / B minor 9 / G major 7 / A sus), 10 s per chord
def midi(m):
    return 440.0 * 2 ** ((m - 69) / 12)

CHORDS = [
    [50, 57, 61, 64, 69],   # Dmaj7 (D3 A3 C#4 E4 A4)
    [47, 54, 57, 61, 66],   # Bm9-ish (B2 F#3 A3 C#4 F#4)
    [43, 50, 54, 59, 66],   # Gmaj7-ish (G2 D3 F#3 B3 F#4)
    [45, 52, 55, 61, 64],   # A (add/sus colour)
]
CH_LEN = 10.0
XFADE = 4.0


def chord_voice(notes):
    sig = np.zeros(n)
    for m in notes:
        f = midi(m)
        for detune in (-0.07, 0.0, 0.07):  # slow beating between near-unison partials
            ph = rng.uniform(0, 2 * np.pi)
            ff = f * 2 ** (detune / 12)
            sig += np.sin(2 * np.pi * ff * t + ph)
            sig += 0.35 * np.sin(2 * np.pi * 2 * ff * t + ph * 1.3)
            sig += 0.12 * np.sin(2 * np.pi * 3 * ff * t + ph * 0.7)
    return sig / (len(notes) * 3)


mix = np.zeros(n)
k = 0
start = 0.0
while start < seconds + CH_LEN:
    notes = CHORDS[k % len(CHORDS)]
    voice = chord_voice(notes)
    env = np.zeros(n)
    a, b = start - XFADE / 2, start + CH_LEN + XFADE / 2
    up = np.clip((t - a) / XFADE, 0, 1)
    down = np.clip((b - t) / XFADE, 0, 1)
    env = (0.5 - 0.5 * np.cos(np.pi * up)) * (0.5 - 0.5 * np.cos(np.pi * down))
    mix += voice * env
    start += CH_LEN
    k += 1

# slow tremolo and a gentle high shimmer
mix *= 0.88 + 0.12 * np.sin(2 * np.pi * 0.11 * t)
mix += 0.02 * np.sin(2 * np.pi * midi(93) * t) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.07 * t))

# low-pass at ~2.2 kHz with an FFT filter (keeps it soft)
spec = np.fft.rfft(mix)
freqs = np.fft.rfftfreq(n, 1 / SR)
spec *= 1 / (1 + (freqs / 2200.0) ** 4)
mix = np.fft.irfft(spec, n)

# stereo + synthetic reverb (decaying noise impulse response, different per channel)
def reverb(x, seed):
    r = np.random.default_rng(seed)
    L = int(SR * 2.6)
    ir = r.standard_normal(L) * np.exp(-np.arange(L) / (SR * 0.7))
    ir[0] = 0
    N = 1 << int(np.ceil(np.log2(len(x) + L)))
    y = np.fft.irfft(np.fft.rfft(x, N) * np.fft.rfft(ir, N), N)[: len(x)]
    return y / (np.max(np.abs(y)) + 1e-9)


dry = mix / (np.max(np.abs(mix)) + 1e-9)
left = 0.7 * dry + 0.5 * reverb(dry, 11)
right = 0.7 * dry + 0.5 * reverb(dry, 12)
st = np.stack([left, right], axis=1)

# fades and level
fade = int(SR * 1.5)
st[:fade] *= np.linspace(0, 1, fade)[:, None]
st[-fade * 2:] *= np.linspace(1, 0, fade * 2)[:, None]
st = st / np.max(np.abs(st)) * 0.5
pcm = (st * 32767).astype("<i2")
with wave.open(out_path, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print("wrote", out_path, f"{seconds:.1f}s")
