"""Procedural, license-free audio: piano-style music beds, SFX, ambience, ducked mix. Deterministic (seeded)."""
from __future__ import annotations
import wave
from pathlib import Path
import numpy as np
from .models import Episode

SR = 48000
NOTE = {n: i for i, n in enumerate(["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"])}

def midi(name: str) -> float:
    n, o = name[:-1], int(name[-1]); return 12 * (o + 1) + NOTE[n]
def hz(m: float) -> float: return 440.0 * 2 ** ((m - 69) / 12)

def write_wav(path: Path, x: np.ndarray):
    x = np.clip(x, -1, 1); pcm = (x * 32767).astype("<i2")
    if pcm.ndim == 1: pcm = np.stack([pcm, pcm], 1)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())

def read_wav_mono(path: Path) -> np.ndarray:
    with wave.open(str(path), "rb") as w:
        n, ch = w.getnframes(), w.getnchannels(); raw = np.frombuffer(w.readframes(n), "<i2").astype(np.float32) / 32768
    return raw.reshape(-1, ch).mean(1)

def _lp(x, a):  # one-pole low-pass
    y = np.empty_like(x); acc = 0.0
    for i in range(len(x)):
        acc += a * (x[i] - acc); y[i] = acc
    return y

def _fast_lp(x, cutoff):
    """FFT brick-ish low-pass (fast, deterministic)."""
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X *= 1 / (1 + (f / cutoff) ** 4); return np.fft.irfft(X, len(x))

def _fast_hp(x, cutoff):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X *= 1 - 1 / (1 + (f / cutoff) ** 4); return np.fft.irfft(X, len(x))

def piano(freq, dur, vel=0.5, bright=1.0):
    n = int(SR * dur); t = np.arange(n) / SR; y = np.zeros(n)
    for k, a in enumerate([1, .5, .28, .16, .09, .05], 1):
        f = freq * k * (1 + 0.0004 * k * k)
        if f > 9000: break
        y += a * (bright ** (k - 1)) * np.sin(2 * np.pi * f * t) * np.exp(-t * (1.6 + 1.1 * k) / max(dur, .3) * 1.4)
    atk = np.minimum(1, t / 0.006); rel = np.minimum(1, (dur - t) / 0.12)
    return vel * y * atk * np.clip(rel, 0, 1) * np.exp(-t * 0.5)

def pad(freqs, dur, vel=0.12):
    n = int(SR * dur); t = np.arange(n) / SR; y = np.zeros(n)
    for f in freqs:
        for d in (-0.003, 0, 0.003):
            y += np.sin(2 * np.pi * f * (1 + d) * t + f)
    env = np.minimum(1, t / 1.2) * np.minimum(1, (dur - t) / 1.5).clip(0, 1)
    return vel * env * y / (3 * len(freqs))

CH = {"Am": ["A2", "E3", "A3", "C4", "E4"], "F": ["F2", "C3", "F3", "A3", "C4"], "C": ["C3", "G3", "C4", "E4", "G4"],
      "G": ["G2", "D3", "G3", "B3", "D4"], "Em": ["E2", "B2", "E3", "G3", "B3"], "Dm": ["D3", "A3", "D4", "F4", "A4"]}
MOODS = {  # progression, bpm, octave shift, velocity, pattern, pad, bright
    "sad_piano": (["Am", "F", "C", "G"], 60, 0, .42, [0, 2, 3, 4, 3, 2, 3, 1], False, .8),
    "tension_soft": (["Am", "Em", "Am", "Dm"], 54, -12, .34, [0, 4, 0, 3], True, .6),
    "hopeful_rise": (["F", "C", "G", "Am"], 70, 0, .46, [0, 2, 3, 4, 2, 3, 4, 3], True, 1.0),
    "warm_home": (["C", "G", "Am", "F"], 78, 0, .46, [0, 2, 3, 4, 3, 2, 3, 4], True, 1.0),
    "bright_morning": (["C", "G", "Am", "F"], 96, 12, .42, [0, 2, 3, 4, 3, 4, 2, 3], True, 1.2),
    "echo_reprise": (["Am", "F", "C", "G"], 62, 0, .4, [0, 2, 3, 4, 3, 2, 4, 3], True, .9),
}

def music_segment(mood: str, dur: float, seed: int) -> np.ndarray:
    prog, bpm, shift, vel, pat, usepad, bright = MOODS[mood]
    out = np.zeros(int(SR * (dur + 2.5))); beat = 60 / bpm; step = beat / 2; rng = np.random.default_rng(seed)
    t, i = 0.0, 0
    while t < dur:
        ch = CH[prog[int(t // (beat * 4)) % len(prog)]]
        # bass on beat 1
        if i % 8 == 0:
            note = piano(hz(midi(ch[0]) + shift), beat * 3, vel * .8, bright)
            s = int(t * SR); out[s:s + len(note)] += note[:len(out) - s]
        idx = pat[i % len(pat)]; m = midi(ch[idx]) + shift + (12 if mood == "echo_reprise" and i % 16 > 8 else 0)
        v = vel * (0.7 + 0.3 * rng.random()) * (1.0 if i % 4 == 0 else 0.8)
        note = piano(hz(m), beat * 2.2, v, bright); s = int(t * SR); out[s:s + len(note)] += note[:len(out) - s]
        if usepad and i % 8 == 0:
            pd = pad([hz(midi(x) + shift) for x in ch[:3]], beat * 4.5, .10); out[s:s + len(pd)] += pd[:len(out) - s]
        t += step; i += 1
    # simple feedback "hall" reverb
    for d, g in ((0.071, .35), (0.113, .28), (0.167, .2)):
        k = int(d * SR); out[k:] += g * out[:-k].copy()
    return out[:int(SR * (dur + 1.2))]

def _env(n, a, d):
    t = np.arange(n) / SR; return np.minimum(1, t / a) * np.exp(-t / d)

def sfx(name: str, seed: int = 7) -> np.ndarray:
    rng = np.random.default_rng(seed + sum(map(ord, name)))
    if name == "stomach_growl":
        n = int(SR * 1.3); t = np.arange(n) / SR; f = 62 + 25 * np.sin(2 * np.pi * 5.5 * t) + 18 * np.sin(2 * np.pi * 1.7 * t)
        y = np.sin(2 * np.pi * np.cumsum(f) / SR) * .6 + _fast_lp(rng.standard_normal(n), 220) * 2.2
        return y * np.sin(np.pi * t / t[-1]) ** 1.5 * .5
    if name in ("door_bell", "warm_chime"):
        base = 2093 if name == "door_bell" else 784; n = int(SR * 2.4); t = np.arange(n) / SR
        parts = [1, 2.76, 5.4, 8.9] if name == "door_bell" else [1, 1.5, 2, 3]
        y = sum(a * np.sin(2 * np.pi * base * p * t) * np.exp(-t * (2.2 + 1.5 * j)) for j, (p, a) in enumerate(zip(parts, [1, .5, .25, .12])))
        return .35 * y * np.minimum(1, t / .003)
    if name == "door_creak":
        n = int(SR * 1.2); t = np.arange(n) / SR; f = 180 + 120 * np.sin(2 * np.pi * 1.1 * t) + 60 * t
        y = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * .15 + _fast_lp(rng.standard_normal(n), 900) * .3
        return _fast_lp(y, 1500) * np.sin(np.pi * t / t[-1]) * .8
    if name == "cloth_rustle":
        n = int(SR * .9); y = _fast_hp(rng.standard_normal(n), 1800) * _env(n, .05, .35) * 2.0; return y * .35
    if name == "soft_step":
        n = int(SR * .25); t = np.arange(n) / SR; return (np.sin(2 * np.pi * 90 * t) * np.exp(-t * 28) + _fast_lp(rng.standard_normal(n), 600) * np.exp(-t * 40) * .6) * .5
    if name == "whoosh":
        n = int(SR * .7); t = np.arange(n) / SR; return _fast_lp(rng.standard_normal(n), 2500) * np.sin(np.pi * t / t[-1]) ** 2 * .6
    if name == "bread_tear":
        n = int(SR * .35); return _fast_hp(rng.standard_normal(n), 900) * _env(n, .01, .12) * 1.5 * .4
    if name == "sniffle":
        n = int(SR * .6); t = np.arange(n) / SR; y = _fast_hp(rng.standard_normal(n), 2200) * (np.sin(2 * np.pi * 7 * t) > 0.2) * np.sin(np.pi * t / t[-1]); return y * .35
    if name == "milk_pour":
        n = int(SR * 1.4); t = np.arange(n) / SR; y = _fast_lp(_fast_hp(rng.standard_normal(n), 400), 2500) * (1 + .3 * np.sin(2 * np.pi * 9 * t)); return y * np.sin(np.pi * t / t[-1]) * .4
    if name in ("rain_loop", "oven_hum", "birds"):
        return ambience(name, 4.0, 1.0, seed)
    raise KeyError(name)

def ambience(kind: str, dur: float, level: float, seed=3) -> np.ndarray:
    n = int(SR * dur); rng = np.random.default_rng(seed)
    if kind == "rain_loop":
        w = rng.standard_normal(n); y = _fast_hp(_fast_lp(w, 7000), 500) * .5 + _fast_lp(w, 250) * .6
        drops = (rng.random(n) < 0.0008 * (0.3 + level)).astype(float); y += _fast_hp(_lp(drops * 3, .6), 3000) * .5
        return y * (.12 + .38 * level)
    if kind == "oven_hum":
        t = np.arange(n) / SR; return (np.sin(2 * np.pi * 60 * t) * .04 + _fast_lp(rng.standard_normal(n), 300) * .12) * level
    if kind == "birds":
        y = np.zeros(n)
        for _ in range(int(dur * .8)):
            s = int(rng.random() * (n - SR // 2)); f0 = 2400 + 1500 * rng.random(); m = int(SR * (.12 + .1 * rng.random()))
            t = np.arange(m) / SR; ch = np.sin(2 * np.pi * (f0 + 900 * np.sin(2 * np.pi * (14 + 10 * rng.random()) * t)) * t) * np.sin(np.pi * t / t[-1]) ** 2
            y[s:s + m] += ch * .08
        return y * level
    return np.zeros(n)

def build_music(ep: Episode, tl: dict) -> np.ndarray:
    total = int(SR * (tl["total_seconds"] + 1)); out = np.zeros(total); xf = 1.0
    for i, (sc, st) in enumerate(zip(ep.scenes, tl["scenes"])):
        seg = music_segment(sc.music, st["duration"] + xf, seed=100 + i)
        env = np.ones(len(seg)); fi = int(xf * SR)
        if i > 0: env[:fi] = np.linspace(0, 1, fi)
        env[-fi:] = np.linspace(1, 0, fi) if i + 1 < len(ep.scenes) else np.linspace(1, 0, fi) ** 1.5
        s = int(st["start"] * SR) - (fi if i > 0 else 0) // 2; s = max(s, 0)
        out[s:s + len(seg)] += (seg * env)[:total - s]
    return out

def build_sfx(ep: Episode, tl: dict) -> np.ndarray:
    from .timing import event_time
    total = int(SR * (tl["total_seconds"] + 1)); out = np.zeros(total)
    from . import config
    envs = config.environments()
    for i, (sc, st) in enumerate(zip(ep.scenes, tl["scenes"])):
        amb = envs[sc.environment].get("ambience"); n = int(SR * st["duration"])
        if amb:
            lvl = sc.weather.rain if amb == "rain_loop" else 1.0
            bed = ambience(amb, st["duration"], lvl, seed=10 + i); f = int(.4 * SR)
            bed[:f] *= np.linspace(0, 1, f); bed[-f:] *= np.linspace(1, 0, f); s = int(st["start"] * SR); out[s:s + n] += bed[:total - s][:n]
        for ev in sc.sfx:
            x = sfx(ev.name, seed=i) * ev.gain; s = int((st["start"] + ev.at * st["duration"]) * SR); out[s:s + len(x)] += x[:max(0, total - s)]
    return out

def duck_envelope(narr: np.ndarray, total: int, depth=0.62) -> np.ndarray:
    n = np.zeros(total); n[:min(total, len(narr))] = np.abs(narr[:total])
    win = int(.12 * SR); env = np.convolve(n, np.ones(win) / win, "same"); env = env / (env.max() + 1e-9)
    env = np.clip(env * 6, 0, 1); k = int(.25 * SR)
    sm = np.convolve(env, np.ones(k) / k, "same")
    return 1 - depth * sm

def mix(ep: Episode, tl: dict, narration_wav: Path, out_dir: Path) -> dict:
    out_dir.mkdir(parents=True, exist_ok=True)
    music, sf = build_music(ep, tl), build_sfx(ep, tl); narr = read_wav_mono(narration_wav)
    total = len(music)
    nn = np.zeros(total); nn[:min(total, len(narr))] = narr[:total]
    duck = duck_envelope(narr, total)
    m = music * 0.55 * duck + sf * 0.8 * (0.6 + 0.4 * duck) + nn * 1.0
    peak = np.abs(m).max()
    if peak > 0.95: m *= 0.95 / peak
    write_wav(out_dir / "music.wav", music * 0.55); write_wav(out_dir / "sfx.wav", sf * 0.8); write_wav(out_dir / "mix.wav", m)
    return {"music": str(out_dir / "music.wav"), "sfx": str(out_dir / "sfx.wav"), "mix": str(out_dir / "mix.wav"), "peak": float(peak)}
