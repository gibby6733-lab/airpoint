"""Phase 3 choreography: one master timeline, pure Python (no Blender), shared by the renderer, the clearance
checker and the audio synthesiser so that picture and sound read the same clock.

Everything that moves is a function of time t (seconds, 0..60).  The engine's crank angle phi_core(t) is
held still while parts are separating or re-engaging (a part is only ever lifted off or lowered on at a
crank angle that is a multiple of 720 deg, so valve train and rods return to exactly the pose they left),
and runs freely only while the engine is fully assembled or while the crank is the only moving part.

Disassembly order (outermost first) and reassembly are mirror images:
  rocker assemblies -> pushrods -> cylinder heads (with valves + springs) -> lifters -> piston/rod sets
  (crank turned to each bank's BDC, split bearing caps drop, rods rise out of the bores)
  -> crank unit (bedplate + main bearings + crank) drops 300 mm -> crank macro -> reverse.
"""
import math
from engine_params import *
import kinematics as K

FPS = 30
DURATION = 60.0
NFRAMES = 1800            # frames 0..1799; the film is not a loop, so there is no duplicate end frame
PHI_HOLD = 1440.0         # 2 x 720: the parked phase (identical to 0 modulo the 720 deg engine cycle)

# ------------------------------------------------------------------ timeline (seconds)
# (start, end) of the disassembly and reassembly window of each group
WIN = {
    'rocker': ((5.0, 7.0),   (48.5, 50.5)),
    'pushrod': ((7.0, 8.8),  (46.7, 48.5)),
    'head': ((8.8, 11.3),    (44.2, 46.7)),
    'lifter': ((11.3, 12.8), (42.5, 44.2)),
    'bed': ((19.2, 22.7),    (32.2, 35.7)),
}
STAGGER = {'rocker': 0.35, 'pushrod': 0.6, 'head': 0.3, 'lifter': 0.6, 'bed': 0.0}   # fraction of the window used to stagger items
MACRO = (22.7, 32.2)       # crank-only rotation, 3 x 720 deg, with the crank unit lowered
SPINUP = 50.5              # engine runs again, then winds down to rest at t = 60

# Rod/piston sets leave the crank in four rounds.  A rod can only be drawn up its bore when its crank pin is at bottom
# dead centre of that bank (pin on the bore axis), and BDC occurs at four crank phases, each serving one cylinder per bank.
# Within a round the crank turns, the bearing caps drop, then the piston sets rise; the crank never turns while a set is
# part-way out.  Disassembly turns 45,135,225,315 (mod 360); reassembly continues forward 315,45,135,225, then parks at 0.
RD = 1.6                   # seconds per round
ROUNDS_OUT = ((1485.0, (4, 7)), (1575.0, (2, 3)), (1665.0, (1, 6)), (1755.0, (5, 8)))
ROUNDS_IN = ((3915.0, (5, 8)), (4005.0, (4, 7)), (4095.0, (2, 3)), (4185.0, (1, 6)))
R_OUT0, R_IN0 = 12.8, 35.7
PHI_END = 4320.0           # 6 x 720: valve train and cam are back in their parked phase
PHI_BED = 1755.0           # crank angle at which the crank unit drops; the cam is frozen here while it is away
CAP_DROP = 110.0           # mm of cap travel: 35 mm straight down the bore axis (-u), then angled 25 deg toward the valley
CAP_STRAIGHT = 35.0
CAP_ANGLE = math.radians(25.0)
PHASE_OF = {}
for _phi, _cyls in ROUNDS_OUT:
    for _n in _cyls:
        PHASE_OF[_n] = _phi
OUT_ROUND = {n: i for i, (_p, cs) in enumerate(ROUNDS_OUT) for n in cs}
IN_ROUND = {n: i for i, (_p, cs) in enumerate(ROUNDS_IN) for n in cs}

# ------------------------------------------------------------------ travel distances (mm)
DIST = {'rocker': 360.0, 'pushrod': 200.0, 'head': 300.0, 'lifter': 110.0, 'bed': 300.0}
PUSHROD_AXIS_TRAVEL = 40.0   # first 40 mm along the pushrod's own axis (clears the ball sockets), then along the bore axis
PISTON_CLEAR_U = 301.0       # piston set travels until the big-end bottom is 66 mm above the deck: D_n = 301 - u_pin(n) = 347

FIRING_POS = {n: i for i, n in enumerate(FIRING_ORDER)}


def smoother(x):
    x = min(1.0, max(0.0, x))
    return x * x * x * (x * (6 * x - 15) + 10)


def _one(group, a, b, i, count):
    span = b - a
    s = STAGGER[group]
    item_dur = span * (1.0 - s)
    delay = (span - item_dur) * (i / (count - 1)) if count > 1 else 0.0
    return lambda t: smoother((t - a - delay) / item_dur)


def item_progress(t, group, idx, count):
    """0 = seated, 1 = fully exploded, for item idx (of count) of a group at time t."""
    (d0, d1), (r0, r1) = WIN[group]
    if t < 0.5 * (d1 + r0):
        return _one(group, d0, d1, idx, count)(t)
    # reassembly runs in the reverse item order: the last part removed is the first replaced
    return 1.0 - _one(group, r0, r1, count - 1 - idx, count)(t)


def rod_set_progress(t, n):
    """(piston-set progress, cap progress) for cylinder n.  0 = seated, 1 = fully out."""
    if t < 0.5 * (R_OUT0 + 4 * RD + R_IN0):
        a = R_OUT0 + RD * OUT_ROUND[n]
        return smoother((t - (a + 0.70)) / 0.90), smoother((t - (a + 0.40)) / 0.35)
    a = R_IN0 + RD * IN_ROUND[n]
    return 1.0 - smoother((t - a) / 0.90), 1.0 - smoother((t - (a + 0.85)) / 0.35)


# ------------------------------------------------------------------ crank angle
def _segments():
    seg = []
    prev = PHI_HOLD
    for r, (ph, _c) in enumerate(ROUNDS_OUT):
        a = R_OUT0 + RD * r
        seg.append((a, a + 0.4, prev, ph)); prev = ph
    seg.append((MACRO[0], MACRO[1], PHI_BED, ROUNDS_IN[0][0]))
    prev = ROUNDS_IN[0][0]
    for q in range(1, 4):
        a = R_IN0 + RD * (q - 1) + 1.2
        seg.append((a, a + 0.4, prev, ROUNDS_IN[q][0])); prev = ROUNDS_IN[q][0]
    a = R_IN0 + RD * 3 + 1.2
    seg.append((a, a + 0.8, prev, PHI_END))
    return seg


SEGS = _segments()


def _spin_down(u):
    """Angular speed shape for the finale: quick spin-up then long decay."""
    return smoother(u / 0.10) * (1.0 - u) ** 2.2


_FIN_N = 2000
_FIN_OMEGA = 760.0     # scale (deg/s)
_FIN_CUM = [0.0]
for _i in range(1, _FIN_N + 1):
    u0, u1 = (_i - 1) / _FIN_N, _i / _FIN_N
    _FIN_CUM.append(_FIN_CUM[-1] + 0.5 * (_spin_down(u0) + _spin_down(u1)) * _FIN_OMEGA * (u1 - u0) * (DURATION - SPINUP))


def phi_core(t):
    if t <= 5.0:
        x = t / 5.0
        return PHI_HOLD * (1.0 - (1.0 - x) ** 2)               # runs, then eases to rest exactly at 1440
    if t >= SPINUP:
        u = (t - SPINUP) / (DURATION - SPINUP)
        f = u * _FIN_N
        i = min(_FIN_N - 1, int(f))
        return PHI_END + _FIN_CUM[i] + (_FIN_CUM[i + 1] - _FIN_CUM[i]) * (f - i)
    val = PHI_HOLD
    for a, b, p0, p1 in SEGS:
        if t >= b:
            val = p1
        elif t >= a:
            return p0 + (p1 - p0) * smoother((t - a) / (b - a))
    return val


def omega_core(t, dt=1.0 / 240):
    return (phi_core(t + dt) - phi_core(t - dt)) / (2 * dt)


# ------------------------------------------------------------------ full state
BANK_OF = {n: ('A' if cyl_bank(n) > 0 else 'B') for n in range(1, 9)}
VALVES = [(n, k) for n in range(1, 9) for k in 'IE']
VIDX = {v: i for i, v in enumerate(sorted(VALVES, key=lambda v: (valve_x(*v), v)))}


def state(t):
    """Everything the renderer / checker / audio need at time t."""
    S = {'t': t, 'phi': phi_core(t)}
    S['bed'] = item_progress(t, 'bed', 0, 1)
    S['rocker'] = {'A': item_progress(t, 'rocker', 0, 2), 'B': item_progress(t, 'rocker', 1, 2)}
    S['head'] = {'A': item_progress(t, 'head', 0, 2), 'B': item_progress(t, 'head', 1, 2)}
    S['pushrod'] = {v: item_progress(t, 'pushrod', VIDX[v], 16) for v in VALVES}
    S['lifter'] = {v: item_progress(t, 'lifter', VIDX[v], 16) for v in VALVES}
    S['piston'], S['cap'] = {}, {}
    for n in range(1, 9):
        S['piston'][n], S['cap'][n] = rod_set_progress(t, n)
    eps = 1e-9
    S['vt_engaged'] = {v: (S['rocker'][BANK_OF[v[0]]] < eps and S['head'][BANK_OF[v[0]]] < eps and
                           S['pushrod'][v] < eps and S['lifter'][v] < eps) for v in VALVES}
    S['pist_engaged'] = {n: (S['piston'][n] < eps and S['cap'][n] < eps and S['bed'] < eps) for n in range(1, 9)}
    S['phi_vt'] = {v: (S['phi'] if S['vt_engaged'][v] else PHI_HOLD) for v in VALVES}
    S['phi_pist'] = {n: (S['phi'] if S['pist_engaged'][n] else PHASE_OF[n]) for n in range(1, 9)}
    S['phi_cam'] = S['phi'] if S['bed'] < eps else PHI_BED          # the timing drive is only engaged while the crank unit is seated
    return S


def piston_travel(n):
    st = K.rod_state(n, PHASE_OF[n])
    return PISTON_CLEAR_U - st['u_pin']


def cap_vec(pc):
    """(du, dw) bank-local offset of a bearing cap at progress pc.  A half shell can only leave the pin along -u at first."""
    s = pc * CAP_DROP
    d1 = min(s, CAP_STRAIGHT)
    d2 = s - d1
    return -(d1 + d2 * math.cos(CAP_ANGLE)), -d2 * math.sin(CAP_ANGLE)


def pushrod_vec(p, v):
    """(du, dw) offset, bank-local, of pushrod v at progress p."""
    vs = K.valvetrain_state(v[0], v[1], PHI_HOLD)
    (bu, bw), (su, sw) = vs['B'], vs['S']
    L = math.hypot(su - bu, sw - bw)
    au, aw = (su - bu) / L, (sw - bw) / L
    d = p * DIST['pushrod']
    d1 = min(d, PUSHROD_AXIS_TRAVEL)
    return d1 * au + (d - d1), d1 * aw


# ------------------------------------------------------------------ camera
# (time, camera location, look-at target, focal length mm, f-stop)  -- millimetres, world frame
CAM_KEYS = [
    (0.0,  (-1500, -1700, 800),  (-20, 0, 85),     62, 8.0),   # hero: assembled engine, running
    (5.0,  (-1050, -1200, 560),  (-20, -30, 170),  70, 8.0),   # push-in as the engine coasts to rest
    (8.0, (-1916, -1222, 499), (-3, -27, 204), 38, 8.0),   # pull back: rocker gear and pushrods are away
    (10.5, (-1500, -250, 300),   (500, 0, 330),    32, 8.0),   # slide in between the lifting heads, looking down the V
    (13.0, (-1940, 1115, 398), (1, 23, 216), 38, 8.0),   # swing out the other side
    (16.0, (-1887, -1480, 70), (28, -15, 262), 42, 8.0),   # low angle: pistons and rods rise out of the bores
    (19.0, (-2317, -1296, 110), (7, -12, 241), 45, 8.0),
    (21.0, (-2406, -1148, -18), (-2, -9, 159), 45, 8.0),   # crank unit drops away (the floor goes with it)
    (22.7, (-1300, -1100, -190), (0, 0, -250),     55, 5.6),   # arrive at the crank
    (24.2, (-222, -611, -235), (0, 0, -300),   70, 3.5),   # macro: slow arc around the crank (21 deg/s)
    (27.5, (-650, 0, -235), (0, 0, -300),   70, 3.5),   # macro: slow arc around the crank (21 deg/s)
    (30.8, (-222, 611, -235), (0, 0, -300),   70, 3.5),   # macro: slow arc around the crank (21 deg/s)
    (32.2, (-1100, 700, -120),   (0, 0, -250),     55, 5.6),
    (35.0, (-1979, 1237, 300), (15, 18, 212), 40, 8.0),   # reassembly begins; rise with the crank unit
    (39.0, (-1841, 1065, 480), (-7, 28, 200), 36, 8.0),
    (44.0, (-2065, -997, 600), (-17, -18, 199), 38, 8.0),
    (50.5, (-1418, -1248, 575), (-25, -18, 83), 52, 8.0),
    (60.0, (-1450, -1600, 760),  (-20, 0, 90),     62, 8.0),   # hero hold, engine winds down
]


def _hermite(p0, p1, m0, m1, s):
    s2, s3 = s * s, s * s * s
    return (2 * s3 - 3 * s2 + 1) * p0 + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * p1 + (s3 - s2) * m1


def _interp(vals, times, t):
    n = len(times)
    i = max(0, min(n - 2, next((k for k in range(n - 1) if times[k] <= t < times[k + 1]), n - 2)))
    t0, t1 = times[i], times[i + 1]
    def slope(k):
        if k <= 0:
            return (vals[1] - vals[0]) / (times[1] - times[0])
        if k >= n - 1:
            return (vals[-1] - vals[-2]) / (times[-1] - times[-2])
        return (vals[k + 1] - vals[k - 1]) / (times[k + 1] - times[k - 1])
    s = (t - t0) / (t1 - t0)
    h = t1 - t0
    return _hermite(vals[i], vals[i + 1], slope(i) * h, slope(i + 1) * h, s)


def camera(t):
    t = min(max(t, CAM_KEYS[0][0]), CAM_KEYS[-1][0])
    times = [k[0] for k in CAM_KEYS]
    loc = tuple(_interp([k[1][a] for k in CAM_KEYS], times, t) for a in range(3))
    tgt = tuple(_interp([k[2][a] for k in CAM_KEYS], times, t) for a in range(3))
    lens = _interp([float(k[3]) for k in CAM_KEYS], times, t)
    fst = _interp([float(k[4]) for k in CAM_KEYS], times, t)
    return loc, tgt, lens, fst
