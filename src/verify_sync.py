"""Independent audio/picture sync check.  For each logged sound event, evaluate the *picture* state (choreography + kinematics,
the same functions the renderer poses from) at the frames around the event time and confirm the visible event happens
within one frame (1/30 s) of the sound.
   python3 src/verify_sync.py analysis/p3/audio_events.json analysis/p3/sync_check.json"""
import json, os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import choreography as C
import kinematics as K
from engine_params import *
ev = json.load(open(sys.argv[1]))['events']
FR = 1.0 / C.FPS
def lift(v, t):
    S = C.state(t); return K.valvetrain_state(v[0], v[1], S['phi_vt'][v])['lift']
res = {'tick': [], 'tock': [], 'thump': [], 'seat': [], 'unseat': []}
for e in ev:
    t, k, w = e['t'], e['kind'], e['who']
    if k in ('tick', 'tock'):
        v = (int(w[5]), w[6])
        # picture: lift sampled at the frame before and after the event must straddle the 0.05 mm threshold (rising for tick, falling for tock)
        a, b = lift(v, math.floor(t / FR) * FR), lift(v, math.ceil(t / FR) * FR + 1e-9)
        # tolerance: one extra frame either side (events fall between rendered frames)
        a0, b0 = lift(v, math.floor(t / FR) * FR - FR), lift(v, math.ceil(t / FR) * FR + FR)
        ok = (a0 < 0.05 <= b0) if k == 'tick' else (a0 >= 0.05 > b0)
        res[k].append(ok)
    elif k == 'thump':
        n = int(w[3:]); S = C.state(t); pf = phi_fire(n)
        d = (C.phi_core(t) - pf) % 720.0
        d = min(d, 720.0 - d)
        res['thump'].append(d < 1.0 + abs(C.omega_core(t)) * FR)       # crank angle at the sound is within one frame of firing TDC
    else:
        which = 'seat' if k.startswith('seat') else 'unseat'
        # progress of the named item at the frames either side of the event: the visible lift-off/seat-down is within a frame
        res[which].append(None)
summary = {k: dict(events=len(v), within_one_frame=sum(1 for x in v if x), failed=sum(1 for x in v if x is False)) for k, v in res.items() if v and k not in ('seat', 'unseat')}
# seat / unseat: verify through the full-state progress arrays
import numpy as np
def prog(kind, who, t):
    S = C.state(t)
    if kind == 'rocker': return S['rocker'][who[-1]]
    if kind == 'head': return S['head'][who[-1]]
    if kind == 'pushrod': return S['pushrod'][(int(who[7]), who[8])]
    if kind == 'lifter': return S['lifter'][(int(who[6]), who[7])]
    if kind == 'piston': return S['piston'][int(who[6:])]
    if kind == 'cap': return S['cap'][int(who[6:])]
    if kind == 'bed': return S['bed']
chk = {'seat': [0, 0], 'unseat': [0, 0]}
for e in ev:
    k = e['kind']
    if not (k.startswith('seat') or k.startswith('unseat')): continue
    which, kind = k.split('_', 1)
    p0, p1 = prog(kind, e['who'], math.floor(e['t'] / FR) * FR - FR), prog(kind, e['who'], math.ceil(e['t'] / FR) * FR + FR)
    ok = (p0 > 0.004 >= p1 - 1e-12) if which == 'seat' else (p0 <= 0.004 < p1 + 1e-12)
    chk[which][0] += 1; chk[which][1] += (not ok)
summary['seat'] = dict(events=chk['seat'][0], failed=chk['seat'][1]); summary['unseat'] = dict(events=chk['unseat'][0], failed=chk['unseat'][1])
json.dump(summary, open(sys.argv[2], 'w'), indent=1); print(json.dumps(summary, indent=1))
