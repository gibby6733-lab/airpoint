"""Shot DSL, staging helpers, arm reach solver, particles and sound cues. Engine format: X @Nullholt (CC-BY-4.0)."""
from sets import *
from scipy.optimize import minimize
SHOTS = []
HYW = {w: (.60 + .53 + .055 + HY) * k['h'] for w, k in CAST.items()}
def S(ph, st, eye, look, fov=32, push=.12, zoom=3, roll=0, focus=None, dof=7, fx=(), shake=1.0, jolt=False, whip=0, lead=.05, wide=False):
    """One idea, one phrase, one camera. Every shot creeps in by `push` and narrows by `zoom` degrees."""
    def d(f): SHOTS.append(dict(ph=ph, set=st, eye=np.array(eye, float), look=np.array(look, float), fov=fov, push=push, zoom=zoom, roll=roll, focus=focus, dof=dof, fx=fx, f=f, shake=shake, jolt=jolt, whip=whip, lead=lead, wide=wide, face=isinstance(look, FL))); return f
    return d
class FL(tuple): pass # a look point at the centre of a head: focus goes to the face plane, not the skull
def F(who, x, z, yaw=0, dist=1.7, ang=0, h=.03, y=0, dy=-.10):
    """Eye and look for a face shot: ang degrees off the facing direction."""
    dist = dist * 1.27 if dist > 1.1 else dist; a = np.radians(yaw + ang); hy = HYW[who] + y; return (x + dist * np.sin(a), hy + h, z + dist * np.cos(a)), FL((x, hy + dy, z))
def ease(u): u = np.clip(u, 0, 1); return u * u * (3 - 2 * u)
def ramp(t, a, b): return float(ease((t - a) / max(b - a, 1e-6)))
def settle(t, d=.35): return 0 if t < 0 else float(np.exp(-t / d * 2.2) * np.cos(t * 22))
def walk(t, sp=1.75, amp=26): p = t * sp * np.pi; s = np.sin(p); return dict(lL=(amp * s, 2, max(0, 26 * np.cos(p)) + 5), lR=(-amp * s, 2, max(0, -26 * np.cos(p)) + 5), aL=(-20 * s + 4, 7, 14), aR=(20 * s + 4, 7, 14), bob=.018 * abs(np.cos(p)))
def _hand(who, q, a, lean, coat):
    c = CAST[who]; TW = .40 * (1 + (c.get('belly', 1) - 1) * .55); sx = TW / 2 + (.062 if c.get('coat') and coat else .052); sw, out, el = a; return S_(c['h']) @ T(0, .60, 0) @ RY(lean[0]) @ RX(lean[1]) @ RZ(lean[2]) @ T(q * sx, .455, 0) @ RZ(q * out) @ RX(-sw) @ T(0, -.20, 0) @ RX(-el) @ T(0, -.27, 0)
from geo import S as S_
@lru_cache(20000)
def solve(who, q, p, lean, coat):
    p = np.array(p); f = lambda a: ((_hand(who, q, a, lean, coat)[:3, 3] - p) ** 2).sum() * 60 + 1e-5 * (max(0, abs(a[1] - 6) - 10) ** 2 + max(0, -a[2]) ** 2 * 60 + max(0, a[2] - 135) ** 2 * 9 + max(0, a[0] - 165) ** 2); return tuple(min((minimize(f, s, method='Nelder-Mead', options=dict(maxiter=170, xatol=.3, fatol=1e-5)) for s in ((40, 6, 50), (90, 6, 40), (20, 10, 95))), key=lambda r: r.fun).x)
class Ctx:
    def __init__(s, t, T0, dur): s.t = t; s.at = T0; s.dur = dur; s.inst = []; s.lights = []; s.glows = []; s.J = {}
    def add(s, items, M=None): M = np.eye(4) if M is None else M; s.inst += [(m, k, M if X is None else M @ X) for m, k, X in items]; return s
    def p(s, who, x=0, z=0, yaw=0, y=0, M=None, RR=None, RL=None, **k):
        M = T(x, y, z) @ RY(yaw) if M is None else M; I = np.linalg.inv(M); ln = k.get('lean', (0, 0, 0)); g = s.at + s.t + {'kid': 0, 'theo': 1.1, 'collector': 1.9, 'mom': .6, 'bell': 2.2, 'baker': 1.5}[who]
        for q, r, n in ((1, RL, 'aL'), (-1, RR, 'aR')):
            if r is not None: a = tuple(round(float(v), 3) for v in (I @ np.array([*r, 1.]))[:3]); k[n] = solve(who, q, a, tuple(ln), k.get('coat', True))
        b = g % 2.7; k.setdefault('blink', 1.0 if b < .11 else .5 if b < .15 else 0); k.setdefault('breath', np.sin(g * 1.9)); h = k.get('head', (0, 0, 0)); k['head'] = (h[0] + 1.3 * np.sin(g * .8), h[1] + .8 * np.sin(g * 1.1 + 1), h[2] + .7 * np.sin(g * .6 + 2)); o, J = person(who, M, **k); s.inst += o; s.J[who] = J; return J
    def jar(s, x, y, z, sc=1., glow=1., lid=True, M=None, li=.42): o, l = jar(T(x, y, z) if M is None else M, sc, glow, lid, phase=(s.at + s.t) * 1.6); s.inst += o; s.lights += [(*q[:4], *(np.array(q[4:7]) * li), 0) for q in l]; return s
    def light(s, p, rad, c, i=1): s.lights.append((*p, rad, *(np.array(c) * i), 0)); return s
    def gold(s, p, i=.4, rad=2.5): return s.light(p, rad, (1., .62, .30), i * .30) # warm glow without dyeing the skin
    def wisp(s, pts, n=46, w=.03, k=1.0, sp=.8, r=.011, upto=1.0):
        """A sound: a ribbon of gold motes running along a path."""
        q = np.array(pts, float); g = s.at + s.t; L = len(q) - 1
        for i in range(n):
            f = ((i / n) + g * sp / L) % 1.0
            if f > upto: continue
            v = f * L; j = min(int(v), L - 1); u = v - j; u2 = u * u * (3 - 2 * u); p = q[j] * (1 - u2) + q[j + 1] * u2; a = f * 17 + i * 2.4 + g * 2; p = p + w * np.array([np.sin(a), np.cos(a * 1.3), np.sin(a * .7)]); s.glows.append((p, r * (.7 + .6 * ((i * 7) % 5) / 4), np.array(GOLD) * k * .55 * np.sin(np.pi * min(f * .96 + .03, 1))))
        return s
    def fall(s, kind, box, n=240, seed=5):
        """Rain streaks or snow in a box (x0,x1,y0,y1,z0,z1)."""
        r = np.random.default_rng(seed).random((n, 4)); g = s.at + s.t; x0, x1, y0, y1, z0, z1 = box; sp = (8.5 if kind == 'rain' else .75) * (.8 + .4 * r[:, 3]); H = y1 - y0; y = y1 - (r[:, 1] * H + g * sp) % H; x = x0 + r[:, 0] * (x1 - x0) + (.35 * np.sin(g * .9 + r[:, 3] * 9) if kind == 'snow' else 0); z = z0 + r[:, 2] * (z1 - z0)
        if kind == 'snow': s.glows += [((a, b, c), .013 + .008 * d, (.42, .46, .52)) for a, b, c, d in zip(x, y, z, r[:, 3])]; return s
        w, l = .0035, .24; P = np.stack([np.stack([x - w, y, z], -1), np.stack([x + w, y, z], -1), np.stack([x + .02, y + l, z], -1)], 1).astype('f4'); N = np.zeros_like(P); N[..., 2] = 1; s.inst.append(((P, N, np.zeros((n, 3, 2), 'f4')), mat('#000000', emit=(.20, .25, .32), kind=4), np.eye(4))); return s
def hm(n, x, y, z, yaw=0): return HM(n) @ T(x, y, z) @ RY(yaw)
def lm(M, x=0, y=0, z=0): return tuple((M @ np.array([x, y, z, 1.]))[:3])
@lru_cache(None)
def picture(k, eye, look, fov, e=.6):
    """Render another scene once and use it as a card behind doors and windows."""
    key = hashlib.md5(repr((k, eye, look, fov, 2)).encode()).hexdigest()[:10]; f = os.path.join(TMP, f'pic_{key}.npy')
    if not os.path.exists(f): im = frame(getset(k), [], Cam(eye, look, fov), 540, 960, 1, dof=9, focus=2, shr=9); t = f + f'.{os.getpid()}.npy'; np.save(t, im); os.replace(t, f)
    im = np.load(f); return mat('#000000', rough=1, spec=0, emit=(e, e, e), tex=LIB.addtex(np.ascontiguousarray(np.dstack([im, np.full(im.shape[:2], 255, 'u1')]))))
