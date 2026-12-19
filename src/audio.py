"""Phase 3 audio: every sound is synthesised from the same choreography clock and kinematics the picture uses.
Run with the system Python (needs numpy):   python3 src/audio.py renders/audio/film_audio.wav analysis/p3/audio_events.json

Sound layers (the engine is being turned over by a motor, so there is no combustion):
  * compression thump      cylinder n, when its piston is in the bore with the head on and passes firing TDC
  * valve tick / tock      valve n,k lifts off its seat (tick) and lands on it (tock), only while the whole
                           lifter-pushrod-rocker-valve chain is assembled
  * gear whine + rumble    tones phase-locked to the crank angle (harmonics 24 and 48 of crank speed) + low rumble
  * slide whoosh           band noise whose level follows the summed speed of the parts that are travelling
  * unseat tick / seat clunk  a part leaves / lands on its seat; ring modes depend on the part
  * room                   quiet pink room tone and a short synthetic reverb
Events carry the film time at which the picture shows the contact, so the log doubles as a sync reference.
"""
import json, math, os, sys, wave
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import choreography as C
import kinematics as K
from engine_params import *

SR = 48000
DUR = C.DURATION
N = int(SR * DUR)
rng = np.random.default_rng(20240601)           # fixed seed: the sound is reproducible
GRID_HZ = 500.0
tg = np.arange(0.0, DUR + 1e-9, 1.0 / GRID_HZ)

# ---------------------------------------------------------------- state on the control grid
S = [C.state(t) for t in tg]
phi = np.array([s['phi'] for s in S])
omega = np.gradient(phi, tg)                    # deg/s
EPS = 1e-9
VALVES = C.VALVES

# valve lift table over one 720 deg cycle
TAB_N = 2880
tab_phi = np.arange(TAB_N) * (720.0 / TAB_N)
LIFT = {v: np.array([K.valvetrain_state(v[0], v[1], float(p))['lift'] for p in tab_phi]) for v in VALVES}


def lift_at(v, ph):
    return np.interp(np.mod(ph, 720.0), np.append(tab_phi, 720.0), np.append(LIFT[v], LIFT[v][0]))


events = []     # dicts: t, kind, who, amp, pan


def pan_of(n_or_side):
    side = n_or_side if isinstance(n_or_side, str) else C.BANK_OF[n_or_side]
    return 0.36 if side == 'A' else 0.64        # bank A sits left of centre in the opening shot, bank B right


# ---- compression thumps and valve events
head_seated = {sd: np.array([s['head'][sd] < EPS for s in S]) for sd in 'AB'}
for n in range(1, 9):
    eng = np.array([s['pist_engaged'][n] for s in S]) & head_seated[C.BANK_OF[n]]
    pf = phi_fire(n)
    k = np.floor((phi - pf) / 720.0)
    for i in np.nonzero((k[1:] > k[:-1]) & eng[1:] & eng[:-1])[0]:
        f = (pf + 720.0 * k[i + 1] - phi[i]) / max(phi[i + 1] - phi[i], 1e-9)
        t = tg[i] + f * (tg[i + 1] - tg[i])
        w = abs(omega[i])
        events.append(dict(t=float(t), kind='thump', who='cyl%d' % n, amp=float(0.55 + 0.45 * min(1.0, w / 500.0)), pan=pan_of(n)))

TH = 0.05    # mm: lift threshold that defines "off the seat"
for v in VALVES:
    eng = np.array([s['vt_engaged'][v] for s in S])
    L = lift_at(v, phi)
    up = (L[:-1] < TH) & (L[1:] >= TH) & eng[:-1] & eng[1:]
    dn = (L[:-1] >= TH) & (L[1:] < TH) & eng[:-1] & eng[1:]
    for i in np.nonzero(up)[0]:
        f = (TH - L[i]) / max(L[i + 1] - L[i], 1e-9)
        events.append(dict(t=float(tg[i] + f * (tg[i + 1] - tg[i])), kind='tick', who='valve%d%s' % v, amp=0.30, pan=pan_of(v[0])))
    for i in np.nonzero(dn)[0]:
        f = (L[i] - TH) / max(L[i] - L[i + 1], 1e-9)
        events.append(dict(t=float(tg[i] + f * (tg[i + 1] - tg[i])), kind='tock', who='valve%d%s' % v, amp=0.55 + 0.25 * min(1.0, abs(omega[i]) / 500.0), pan=pan_of(v[0])))

# ---- part seating / unseating and travelling speed
GROUPS = {   # name -> (list of (label, progress array), distance mm, ring kind, pan)
    'rocker': [('rocker_' + sd, np.array([s['rocker'][sd] for s in S]), C.DIST['rocker'], 'rocker', pan_of(sd)) for sd in 'AB'],
    'head': [('head_' + sd, np.array([s['head'][sd] for s in S]), C.DIST['head'], 'head', pan_of(sd)) for sd in 'AB'],
    'pushrod': [('pushrod%d%s' % v, np.array([s['pushrod'][v] for s in S]), C.DIST['pushrod'], 'pushrod', pan_of(v[0])) for v in VALVES],
    'lifter': [('lifter%d%s' % v, np.array([s['lifter'][v] for s in S]), C.DIST['lifter'], 'lifter', pan_of(v[0])) for v in VALVES],
    'piston': [('piston%d' % n, np.array([s['piston'][n] for s in S]), C.piston_travel(n), 'piston', pan_of(n)) for n in range(1, 9)],
    'cap': [('rodcap%d' % n, np.array([s['cap'][n] for s in S]), C.CAP_DROP, 'cap', pan_of(n)) for n in range(1, 9)],
    'bed': [('crankunit', np.array([s['bed'] for s in S]), C.DIST['bed'], 'bed', 0.5)],
}
speed = np.zeros_like(tg)
for g, items in GROUPS.items():
    for label, p, dist, kind, pn in items:
        sp = np.abs(np.gradient(p, tg)) * dist
        speed += sp
        un = (p[:-1] <= 0.004) & (p[1:] > 0.004)
        se = (p[:-1] > 0.004) & (p[1:] <= 0.004)
        for i in np.nonzero(un)[0]:
            events.append(dict(t=float(tg[i]), kind='unseat_' + kind, who=label, amp=0.35, pan=pn))
        for i in np.nonzero(se)[0]:
            events.append(dict(t=float(tg[i]), kind='seat_' + kind, who=label, amp=0.75, pan=pn))
events.sort(key=lambda e: e['t'])

# ---------------------------------------------------------------- synthesis helpers
tt = np.arange(N) / SR
L_out = np.zeros(N); R_out = np.zeros(N)


def add(sig, t0, amp, pan):
    i0 = int(round(t0 * SR))
    if i0 >= N: return
    n = min(len(sig), N - i0)
    L_out[i0:i0 + n] += sig[:n] * amp * math.cos(pan * math.pi / 2)
    R_out[i0:i0 + n] += sig[:n] * amp * math.sin(pan * math.pi / 2)


def ring(modes, dur, noise_ms=2.0, noise_amp=0.6, hp=True):
    n = int(SR * dur)
    t = np.arange(n) / SR
    s = np.zeros(n)
    for f, d, a in modes:
        s += a * np.sin(2 * np.pi * f * t + rng.uniform(0, 6.28)) * np.exp(-t / d)
    nn = int(SR * noise_ms / 1000)
    burst = rng.standard_normal(nn) * np.exp(-np.arange(nn) / (nn / 3.0))
    if hp: burst = np.diff(np.concatenate([[0.0], burst]))
    s[:nn] += noise_amp * burst
    return s


def thump(f0=115.0, f1=48.0, dur=0.22):
    n = int(SR * dur); t = np.arange(n) / SR
    f = f1 + (f0 - f1) * np.exp(-t / 0.035)
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.sin(ph) * np.exp(-t / 0.06) + 0.35 * np.sin(2 * ph) * np.exp(-t / 0.03)
    nn = int(SR * 0.02)
    s[:nn] += 0.25 * rng.standard_normal(nn) * np.exp(-np.arange(nn) / (nn / 3.0))
    return s


SND = {
    'thump': thump(),
    'tick': ring([(3100, 0.006, 0.5), (5200, 0.004, 0.3)], 0.05, 1.5, 0.8),
    'tock': ring([(1250, 0.016, 0.8), (3300, 0.007, 0.5), (4700, 0.004, 0.3)], 0.12, 2.0, 0.9),
}
RING = {   # kind -> (unseat sound, seat sound)
    'rocker': ([(2900, 0.03, 0.5), (4400, 0.02, 0.3)], [(2300, 0.09, 0.6), (3500, 0.06, 0.4), (6100, 0.03, 0.2)]),
    'pushrod': ([(1900, 0.05, 0.4)], [(1650, 0.35, 0.6), (4200, 0.15, 0.3)]),
    'lifter': ([(2500, 0.02, 0.4)], [(1500, 0.05, 0.6), (3900, 0.03, 0.3)]),
    'head': ([(520, 0.08, 0.5), (1300, 0.04, 0.3)], [(260, 0.25, 0.8), (780, 0.15, 0.5), (1950, 0.08, 0.3)]),
    'piston': ([(1250, 0.04, 0.4)], [(880, 0.16, 0.6), (2300, 0.07, 0.4)]),
    'cap': ([(2100, 0.03, 0.4)], [(1350, 0.10, 0.6), (3100, 0.05, 0.4)]),
    'bed': ([(180, 0.2, 0.6), (730, 0.1, 0.3)], [(95, 0.4, 1.0), (310, 0.3, 0.6), (1100, 0.12, 0.3)]),
}
for kind, (u, s_) in RING.items():
    SND['unseat_' + kind] = ring(u, 0.35, 3.0, 0.4)
    SND['seat_' + kind] = ring(s_, 0.9, 4.0, 0.8)
GAIN = {'thump': 0.55, 'tick': 0.18, 'tock': 0.26}
for e in events:
    k = e['kind']
    amp = e['amp'] * GAIN.get(k, 0.30 if k.startswith('unseat') else 0.34)
    add(SND[k], e['t'], amp, e['pan'])


def env(arr):                       # control-rate array -> audio rate
    return np.interp(tt, tg, arr)


def band_noise(lo, hi, seed):
    r = np.random.default_rng(seed).standard_normal(N)
    X = np.fft.rfft(r); fr = np.fft.rfftfreq(N, 1 / SR)
    X *= ((fr >= lo) & (fr <= hi)) * np.minimum(1.0, 1.0 / np.maximum(fr / 1000.0, 0.2))
    y = np.fft.irfft(X, N)
    return y / np.max(np.abs(y))


# slide whoosh follows summed travelling speed (mm/s)
sp_env = env(np.tanh(speed / 900.0) ** 1.2)
w1, w2 = band_noise(600, 3500, 1), band_noise(600, 3500, 2)
L_out += 0.10 * w1 * sp_env; R_out += 0.10 * w2 * sp_env

# crank-synchronous tones: phase = harmonic * crank angle, so pitch and phase follow the picture exactly
w_env = env(np.minimum(1.0, np.abs(omega) / 450.0) ** 0.8)
phi_a = env(phi)
engaged_pist = env(np.array([sum(s['pist_engaged'].values()) / 8.0 for s in S]))
crank_only = env(np.array([1.0 if (s['bed'] > EPS or all(not x for x in s['pist_engaged'].values())) else 0.0 for s in S]))
whine = (np.sin(np.radians(phi_a * 24.0)) * 0.6 + np.sin(np.radians(phi_a * 48.0)) * 0.3 + np.sin(np.radians(phi_a * 96.0)) * 0.12)
L_out += 0.050 * whine * w_env * (0.55 + 0.45 * crank_only); R_out += 0.050 * whine * w_env * (0.55 + 0.45 * crank_only)
rum1, rum2 = band_noise(30, 180, 3), band_noise(30, 180, 4)
L_out += 0.16 * rum1 * w_env * (0.35 + 0.65 * engaged_pist); R_out += 0.16 * rum2 * w_env * (0.35 + 0.65 * engaged_pist)
hiss1, hiss2 = band_noise(2500, 9000, 5), band_noise(2500, 9000, 6)
L_out += 0.020 * hiss1 * w_env; R_out += 0.020 * hiss2 * w_env

# room tone (very quiet) so silence is never digital zero
pk1, pk2 = band_noise(40, 600, 7), band_noise(40, 600, 8)
L_out += 0.006 * pk1; R_out += 0.006 * pk2

# short synthetic reverb, 18 % wet
ir_n = int(1.3 * SR); t_ir = np.arange(ir_n) / SR
irl = rng.standard_normal(ir_n) * np.exp(-t_ir / 0.28); irr = rng.standard_normal(ir_n) * np.exp(-t_ir / 0.28)
for ir in (irl, irr):
    ir[: int(0.012 * SR)] *= np.linspace(0, 1, int(0.012 * SR))
    ir /= np.sqrt(np.sum(ir ** 2))


def conv(x, ir):
    n = len(x) + len(ir) - 1
    m = 1 << (n - 1).bit_length()
    return np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(ir, m), m)[:len(x)]


wetL, wetR = conv(L_out, irl), conv(R_out, irr)
L = L_out * 0.82 + wetL * 0.16
R = R_out * 0.82 + wetR * 0.16

# master: fade-in 30 ms, closing fade over the last 1.5 s, gentle soft-clip, normalise
fade = np.minimum(1.0, tt / 0.03) * np.minimum(1.0, (DUR - tt) / 1.5)
L *= fade; R *= fade
peak = max(np.max(np.abs(L)), np.max(np.abs(R)))
g = 0.89 / peak                                     # -1 dBFS sample peak
L = np.tanh(L * g * 1.05) / np.tanh(1.05); R = np.tanh(R * g * 1.05) / np.tanh(1.05)
pcm = (np.stack([L, R], 1) * 32767).astype('<i2')
out = sys.argv[1] if len(sys.argv) > 1 else 'renders/audio/film_audio.wav'
os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
if len(sys.argv) > 2:
    os.makedirs(os.path.dirname(os.path.abspath(sys.argv[2])), exist_ok=True)
    kinds = {}
    for e in events: kinds[e['kind']] = kinds.get(e['kind'], 0) + 1
    json.dump(dict(sample_rate=SR, duration_s=DUR, event_counts=kinds, events=[dict(e, frame=round(e['t'] * C.FPS, 2)) for e in events]), open(sys.argv[2], 'w'), indent=0)
print('wrote', out, 'events', len(events), {k: sum(1 for e in events if e['kind'] == k) for k in sorted({e['kind'] for e in events})})
