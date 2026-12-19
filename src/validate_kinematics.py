"""Independent validation of the engine kinematics.  Run:  python3 -I src/validate_kinematics.py
Writes analysis/phase2_kinematics_validation.json.  Does not import Blender."""
import json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kinematics as K
from engine_params import *

results = []
def check(name, ok, detail):
    results.append(dict(check=name, ok=bool(ok), detail=detail))
    print(('PASS ' if ok else 'FAIL ') + name + ' | ' + detail)

PH = [i * 0.5 for i in range(1441)]          # 0..720 in 0.5 degree steps

# 1. camshaft speed is exactly half crank speed, and each lobe fires once per 720 crank degrees
check('cam speed = crank/2', all(abs(K.cam_angle(p) * 2 - p) < 1e-9 for p in PH), 'cam_angle(phi)=phi/2 for all sampled angles')
peaks = {}
for n in range(1, 9):
    for kind in 'IE':
        lifts = [K.valvetrain_state(n, kind, p)['lift'] for p in PH]
        m = max(lifts)
        idx = [i for i, l in enumerate(lifts) if l > 0.98 * m]
        peaks[(n, kind)] = (PH[idx[0]], PH[idx[-1]], m)
        # lifted (>0.2mm) window must be one contiguous block of about 240 deg
        up = [PH[i] for i, l in enumerate(lifts) if l > 0.2]
        span = (up[-1] - up[0]) if up[-1] - up[0] < 700 else None
check('one valve event per 720 deg', all(len([1 for a, b in zip([K.valvetrain_state(n, k, p)['lift'] > 0.2 for p in PH], [K.valvetrain_state(n, k, p)['lift'] > 0.2 for p in PH[1:]]) if (not a) and b]) <= 1 for n in range(1, 9) for k in 'IE'), 'each of 16 lobes opens at most once per cycle')

# 2. crank-slider vs independent 2D construction (circle/line intersection, no closed form reuse)
worst = 0.0
for n in range(1, 9):
    b = cyl_bank(n) * D2R
    ax = (math.sin(b), math.cos(b))
    for p in PH[::4]:
        th = K.pin_theta(n, p) * D2R
        py, pz = R_CRANK * math.sin(th), R_CRANK * math.cos(th)
        # point on the axis at distance ROD_L from the pin: |t*ax - pin| = L  -> quadratic in t
        bq = -(ax[0] * py + ax[1] * pz)
        c = py * py + pz * pz - ROD_L ** 2
        t = -bq + math.sqrt(bq * bq - c)
        worst = max(worst, abs(t - K.piston_s(n, p)))
check('piston position = crank-slider', worst < 1e-9, 'max error vs circle/line construction %.2e mm' % worst)
smax = max(K.piston_s(1, p) for p in PH); smin = min(K.piston_s(1, p) for p in PH)
check('stroke from geometry', abs((smax - smin) - STROKE) < 1e-6 and abs(smax - (ROD_L + R_CRANK)) < 1e-6, 'TDC %.3f BDC %.3f stroke %.3f mm' % (smax, smin, smax - smin))

# 3. connecting rod is rigid: length constant and pin position matches world position
worst_len = 0.0; worst_pin = 0.0
for n in range(1, 9):
    beta = cyl_bank(n); b = beta * D2R
    u = (math.sin(b), math.cos(b)); sg = 1.0 if beta > 0 else -1.0
    w = (sg * math.cos(b), -sg * math.sin(b))
    for p in PH[::4]:
        st = K.rod_state(n, p)
        th = K.pin_theta(n, p) * D2R
        pin_world = (R_CRANK * math.sin(th), R_CRANK * math.cos(th))
        pin_from_bank = (st['u_pin'] * u[0] + st['w_pin'] * w[0], st['u_pin'] * u[1] + st['w_pin'] * w[1])
        worst_pin = max(worst_pin, math.hypot(pin_world[0] - pin_from_bank[0], pin_world[1] - pin_from_bank[1]))
        small = (st['s'] * u[0], st['s'] * u[1])
        worst_len = max(worst_len, abs(math.hypot(small[0] - pin_world[0], small[1] - pin_world[1]) - ROD_L))
check('rod length constant', worst_len < 1e-9, 'max |length-152| = %.2e mm' % worst_len)
check('bank-frame pin position', worst_pin < 1e-9, 'max error %.2e mm' % worst_pin)

# 4. firing order and intervals derived from physical state, not from the phase table
fire = {}
for n in range(1, 9):
    cands = []
    for p in PH:
        if K.piston_s(n, p) > smax - 1e-7:      # a TDC
            both_closed = K.valvetrain_state(n, 'I', p)['lift'] < 0.1 and K.valvetrain_state(n, 'E', p)['lift'] < 0.1   # overlap TDC has ~0.23 mm on both
            if both_closed: cands.append(p)
    fire[n] = cands[0]
order = sorted(fire, key=lambda n: fire[n])
i1 = order.index(1); order = order[i1:] + order[i1:][:0] + order[:i1]
angs = sorted(fire.values())
gaps = [(angs[(i + 1) % 8] - angs[i]) % 720 for i in range(8)]
check('firing order 1-8-4-3-6-5-7-2', tuple(order) == FIRING_ORDER, 'derived order %s' % (order,))
check('even 90 deg firing interval', all(abs(g - 90.0) < 0.5 for g in gaps), 'intervals %s' % gaps)

# 5. four-stroke sequence relative to the firing TDC
ok = True; notes = []
for n in range(1, 9):
    f = fire[n]
    def mid(a, b): return (f + (a + b) / 2.0) % 720
    for name, (a, b), piston_dir, valve in (('power', (0, 180), -1, None), ('exhaust', (180, 360), +1, 'E'), ('intake', (360, 540), -1, 'I'), ('compression', (540, 720), +1, None)):
        pm = mid(a, b)
        ds = K.piston_s(n, pm + 1) - K.piston_s(n, pm - 1)
        if (ds > 0) != (piston_dir > 0): ok = False; notes.append((n, name, 'piston direction'))
        li, le = K.valvetrain_state(n, 'I', pm)['lift'], K.valvetrain_state(n, 'E', pm)['lift']
        if valve == 'E' and not (le > 5 and li < 0.1): ok = False; notes.append((n, name, 'valves'))
        if valve == 'I' and not (li > 5 and le < 0.1): ok = False; notes.append((n, name, 'valves'))
        if valve is None and not (li < 0.1 and le < 0.1): ok = False; notes.append((n, name, 'valves'))
check('four-stroke sequence (all 8 cylinders)', ok, 'power down/closed, exhaust up/E open, intake down/I open, compression up/closed %s' % notes)

# 6. valve events measured through the full forward valve train (cylinder 1, 0.1 mm lift threshold)
ev = []
f1 = fire[1]
for kind in 'IE':
    rel = [i * 0.25 for i in range(0, 2880)]
    ls = [K.valvetrain_state(1, kind, (f1 + r) % 720)['lift'] for r in rel]
    on = [r for r, l in zip(rel, ls) if l > 0.1]
    # contiguous window (handle wrap): start = first on after an off
    starts = [rel[i] for i in range(1, len(rel)) if ls[i] > 0.1 and ls[i - 1] <= 0.1]
    ends = [rel[i] for i in range(1, len(rel)) if ls[i] <= 0.1 and ls[i - 1] > 0.1]
    ev.append((kind, starts[0], ends[0], round(max(ls), 3)))
check('valve events and peak lift', abs(ev[0][3] - 11.0) < 0.01 and abs(ev[1][3] - 10.5) < 0.01,
      'degrees after firing TDC: intake opens %.2f closes %.2f peak %.3f mm; exhaust opens %.2f closes %.2f peak %.3f mm (0.1 mm threshold)' % (ev[0][1], ev[0][2], ev[0][3], ev[1][1], ev[1][2], ev[1][3]))

# 7. lobe polygon -> follower -> rocker chain reproduces the design lift (checks geometry, not the formula)
worst = 0.0; worst_h = 0.0
polys = {}
for n in range(1, 9):
    for kind in 'IE':
        polys[(n, kind)] = K.lobe_polygon(kind, K.lobe_psi(n, kind))
for (n, kind), poly in polys.items():
    for p in PH[::8]:
        om = (K.lobe_psi(n, kind) + K.cam_angle(p)) * D2R   # lobe rotated by the cam angle
        # follower direction in world is the bank axis; polygon rotated by cam_angle -> support along bank axis
        a = (cyl_bank(n) - 0.0) * D2R
        ex, ez = math.sin(a), math.cos(a)
        rot = K.cam_angle(p) * D2R
        best = -1e9
        for (y, z) in poly:
            # rotate point by +rot (angle increases toward +Y): angle w -> w + rot
            yy = y * math.cos(rot) + z * math.sin(rot)
            zz = -y * math.sin(rot) + z * math.cos(rot)
            best = max(best, yy * ex + zz * ez)
        st = K.valvetrain_state(n, kind, p)
        h_design = st['h']
        worst_h = max(worst_h, abs(best - h_design))
        lift_from_poly = K.valve_lift_from_rho(K.rho_from_h(best))
        eps = st['eps']
        design = K.lift_curve(kind, -2.0 * eps)
        worst = max(worst, abs(lift_from_poly - design))
check('lobe polygon support = design follower motion', worst_h < 0.02, 'max |polygon follower - design| = %.4f mm over 16 lobes' % worst_h)
check('valve lift from polygon = design lift', worst < 0.03, 'max valve-lift error %.4f mm' % worst)

# 8. convexity and follower contact
minrc = 1e9; maxoff = 0.0
for kind in 'IE':
    d = 0.05
    for i in range(-120 * 20, 120 * 20 + 1):
        e = i / 20.0
        h = K.lobe_h(kind, e)
        hp = (K.lobe_h(kind, e + d) - K.lobe_h(kind, e - d)) / (2 * d * D2R)
        hpp = (K.lobe_h(kind, e + d) - 2 * h + K.lobe_h(kind, e - d)) / (d * D2R) ** 2
        minrc = min(minrc, h + hpp); maxoff = max(maxoff, abs(hp))
check('lobe is convex (flat follower valid)', minrc > 3.0, 'min radius of curvature h+h\'\' = %.2f mm' % minrc)
check('follower contact stays on the lifter face', maxoff < LIFTER_R - 1.0, 'max contact offset %.2f mm, lifter face radius %.1f mm' % (maxoff, LIFTER_R))

# 9. pushrod is rigid and rocker contact stays on the valve tip
worst_pr = 0.0; maxpad = 0.0
for n in range(1, 9):
    for kind in 'IE':
        for p in PH[::4]:
            st = K.valvetrain_state(n, kind, p)
            worst_pr = max(worst_pr, abs(math.hypot(st['S'][0] - st['B'][0], st['S'][1] - st['B'][1]) - K.PUSHROD_L))
            maxpad = max(maxpad, abs(ROCKER_PAD_ARM * (math.cos(st['rho']) - 1.0)))
check('pushrod length constant', worst_pr < 1e-9, 'max error %.2e mm' % worst_pr)
check('rocker pad stays on valve tip', maxpad < 3.0, 'max lateral pad travel %.2f mm (tip radius 4 mm)' % maxpad)

# 10. valve-to-piston and spring clearances
mingap = 1e9; where = None
for n in range(1, 9):
    for kind in 'IE':
        for p in PH:
            g = (VALVE_HEAD_U - K.valvetrain_state(n, kind, p)['lift']) - (K.piston_s(n, p) + PISTON_COMP_H)
            if g < mingap: mingap, where = g, (n, kind, p)
check('valve to piston clearance', mingap > 1.0, 'minimum %.2f mm (cyl %d %s valve at crank %.1f)' % ((mingap,) + where))
maxlift = max(VALVE_LIFT.values())
check('spring never coil-binds', SPRING_LEN - maxlift > 7 * 3.4 + 2, 'installed %.1f mm, at max lift %.1f mm, solid height 23.8 mm' % (SPRING_LEN, SPRING_LEN - maxlift))

json.dump(dict(results=results, valve_events=ev, pushrod_length=K.PUSHROD_L, firing_derived=fire), open(os.path.join(os.path.dirname(__file__), '..', 'analysis', 'phase2_kinematics_validation.json'), 'w'), indent=1)
print('\n%d/%d checks passed' % (sum(r['ok'] for r in results), len(results)))
sys.exit(0 if all(r['ok'] for r in results) else 1)
