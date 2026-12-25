"""Scene, materials and the frame pipeline around ren.ispc / bake.cpp. Engine format: X @Nullholt (CC-BY-4.0)."""
import ctypes as C, hashlib, os
import numpy as np, cv2
from geo import *
cv2.setNumThreads(1)
HERE = os.path.dirname(os.path.abspath(__file__)); TMP = os.path.join(HERE, '..', 'tmp'); os.makedirs(TMP, exist_ok=True)
HQ = os.environ.get('HQ') == '1'
R_ = C.CDLL(os.path.join(HERE, 'libren.so')); B_ = C.CDLL(os.path.join(HERE, 'libbake.so')); fp = C.POINTER(C.c_float); ip = C.POINTER(C.c_int)
def f_(a): assert a.dtype == np.float32 and a.flags.c_contiguous; return a.ctypes.data_as(fp)
def i_(a): assert a.dtype == np.int32 and a.flags.c_contiguous; return a.ctypes.data_as(ip)
def b_(a): return a.ctypes.data_as(C.c_void_p)
F3, F16, cf = C.c_float * 3, C.c_float * 16, C.c_float
class Scene(C.Structure):
    _fields_ = [('ntri', C.c_int), ('P', fp), ('N', fp), ('UV', fp), ('O', fp), ('M', ip), ('mat', fp), ('tex', fp), ('texinfo', ip), ('eye', F3), ('R', F3), ('U', F3), ('F', F3), ('fx', cf), ('fy', cf), ('W', C.c_int), ('H', C.c_int),
        ('sunD', F3), ('sunC', F3), ('skyD', F3), ('skyC', F3), ('shM0', F16), ('shM1', F16), ('sh0', fp), ('sh1', fp), ('shN', C.c_int), ('shSoft0', cf), ('shSoft1', cf), ('nl', C.c_int), ('lights', fp),
        ('gi', fp), ('gx', C.c_int), ('gy', C.c_int), ('gz', C.c_int), ('gmin', F3), ('gcell', cf), ('giGain', cf), ('zen', F3), ('hor', F3), ('gnd', F3), ('fogC', F3), ('fogD', cf), ('mir', fp), ('mirY', cf), ('mirOn', C.c_int), ('reflectPass', C.c_int)]

def lin(c):
    """'#rrggbb' or a linear triple -> linear rgb."""
    if isinstance(c, str): v = np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)]) / 255; return np.where(v <= .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4)
    return np.array(c, float)
PAT = {n: i for i, n in enumerate('none knit wood marble brick asphalt hair leather paper plaid wool plaster shingle siding hex stripe brushed cobble cord denim water'.split())}
class Lib:
    def __init__(s): s.mats = []; s.tex = []; s.info = []; s.off = 0; s.key = {}; s.arr = None
    def mat(s, rgb='#ffffff', rough=.6, spec=.5, metal=0, emit=None, pat='none', ps=10, pa=1, tex=-1, kind=0, alpha=1, mirror=0, rgb2=None, coat=0):
        c = lin(rgb); e = np.zeros(3) if emit is None else lin(emit); c2 = c * .6 if rgb2 is None else lin(rgb2); k = (*c, rough, spec, metal, *e, PAT[pat], ps, pa, tex, kind, alpha, mirror, *c2, coat); k = tuple(float(x) for x in k)
        if k not in s.key: s.key[k] = len(s.mats); s.mats.append(k)
        return s.key[k]
    def addtex(s, im):
        """im: HxWx4 uint8 premultiplied sRGB -> linear float atlas entry."""
        a = im[..., 3:4].astype('f4') / 255; c = im[..., :3].astype('f4') / 255 / np.maximum(a, 1e-3); c = np.where(c <= .04045, c / 12.92, ((np.clip(c, 0, 1) + .055) / 1.055) ** 2.4) * a; f = np.concatenate([c, a], -1).astype('f4')
        s.info.append((s.off, im.shape[1], im.shape[0])); s.tex.append(f.ravel()); s.off += f.size; s.arr = None; return len(s.info) - 1
    def pool(s):
        if s.arr is None: s.arr = (np.concatenate(s.tex) if s.tex else np.zeros(4, 'f4'), np.array(s.info or [(0, 1, 1)], 'i4').ravel())
        return s.arr
LIB = Lib(); mat = LIB.mat

class Set:
    """A bag of instances (mesh, material, matrix), lights and sky, with cached GI."""
    def __init__(s, name='set'):
        s.name = name; s.inst = []; s.lights = []; s.sun = ((-.5, -.8, -.4), (0, 0, 0)); s.fill = ((.5, -.7, -.3), (0, 0, 0)); s.zen = (.2, .3, .5); s.hor = (.5, .5, .5); s.gnd = (.15, .13, .12); s.fog = ((.5, .5, .5), 0)
        s.mirror = None; s.bounds = ((-4, 0, -4), (4, 4, 4)); s.cell = .4; s.gain = 1.0; s.gi = None; s._st = None
    def add(s, mesh, m, M=None): s.inst.append((mesh, m, np.eye(4) if M is None else M)); return s
    def light(s, p, rad, c, i=1): s.lights.append((*p, rad, *(lin(c) * i), 0)); return s
def gather(inst):
    if not inst: return [np.zeros((0, 3, 3), 'f4')] * 2 + [np.zeros((0, 3, 2), 'f4'), np.zeros((0, 3, 3), 'f4'), np.zeros(0, 'i4')]
    P, N, U, O, M = [], [], [], [], []
    for (p, n, u), m, X in inst:
        A = X[:3, :3].astype('f4'); P.append(p @ A.T + X[:3, 3].astype('f4')); N.append(n @ np.linalg.inv(A).astype('f4')); U.append(u); O.append(p); M.append(np.full(len(p), m, 'i4'))
    return [np.ascontiguousarray(np.concatenate(a)) for a in (P, N, U, O, M)]
def bake(s, rays=160, bounces=3, threads=4):
    st = gather(s.inst); s._st = st; mt = np.array(LIB.mats, 'f4'); m = mt[st[4]]; ok = m[:, 13] == 0; P = st[0][ok]; al = m[ok][:, :3].copy(); em = m[ok][:, 6:9].copy(); L = np.array(s.lights or [[0] * 8], 'f4')
    pm = m[ok][:, 9] > 0; al[pm] = al[pm] * .7 + m[ok][pm][:, 16:19] * .3
    en = np.array([*s.zen, *s.hor, *s.gnd, *s.sun[0], *s.sun[1], *s.fill[0], *s.fill[1]], 'f4'); lo, hi = np.array(s.bounds); g = np.maximum(np.ceil((hi - lo) / s.cell).astype('i4') + 1, 2); gm = lo.astype('f4')
    k = hashlib.md5(b''.join(np.ascontiguousarray(a).tobytes() for a in (P, al, em, L, en, g, gm)) + repr((s.cell, rays, bounces)).encode()).hexdigest()[:12]; f = os.path.join(TMP, f'bake_{s.name}_{k}.npy')
    if os.path.exists(f): out = np.load(f)
    else:
        out = np.zeros(int(g.prod()) * 19, 'f4'); P = np.ascontiguousarray(P); al = np.ascontiguousarray(al); em = np.ascontiguousarray(em)
        B_.bake(len(P), f_(P), f_(al), f_(em), f_(en), len(s.lights), f_(L), i_(g), f_(gm), cf(s.cell), rays, bounces, threads, f_(out)); t = f + f'.{os.getpid()}.npy'; np.save(t, out); os.replace(t, f)
    s.gi = (out, g, gm); return s

def shmat(d, c, r):
    """World -> light uv/depth covering a sphere (c, r)."""
    d = norm(np.array(d, float)); u = norm(np.cross(d, [0, 1, 0] if abs(d[1]) < .95 else [1, 0, 0])); v = np.cross(d, u); M = np.zeros((4, 4)); M[0, :3] = u / (2 * r); M[1, :3] = v / (2 * r); M[2, :3] = d; M[0, 3] = .5 - u @ c / (2 * r); M[1, 3] = .5 - v @ c / (2 * r); M[2, 3] = -d @ c; M[3, 3] = 1; return M
class Cam:
    def __init__(s, eye, look, fov=30, roll=0):
        s.eye = np.array(eye, float); s.look = np.array(look, float); s.fov = fov; s.F = norm(s.look - s.eye); R = norm(np.cross(s.F, [0, 1, 0])); U = np.cross(R, s.F); c, k = np.cos(np.radians(roll)), np.sin(np.radians(roll)); s.R = R * c + U * k; s.U = U * c - R * k
    def clip(s, asp, flip=None):
        e, R, U, F = s.axes(flip); fy = 1 / np.tan(np.radians(s.fov) / 2); fx = fy / asp; M = np.zeros((4, 4)); 
        for i, (a, k) in enumerate(((R, fx), (U, fy))): M[i, :3] = a * k; M[i, 3] = -a @ e * k
        M[3, :3] = F; M[3, 3] = -F @ e; return M.astype('f4'), fx, fy
    def axes(s, flip=None):
        if flip is None: return s.eye, s.R, s.U, s.F
        k = np.array([1, -1, 1]); e = s.eye * k; e[1] += 2 * flip; return e, s.R * k, s.U * k, s.F * k

def frame(st, dyn, cam, W, H, ss=2, focus=None, dof=8, prev=None, shc=None, shr=5, expo=1.0, bloom=.55, ca=.004, grain=.022, vig=.55, sat=1.08, seed=0, lights=(), glows=(), shn=2048, linear=False, stats=None):
    """Render one frame. dyn: extra instances; lights: extra 8-tuples; glows: additive sprites (pos, radius, rgb)."""
    if st.gi is None: bake(st)
    if st._st is None: st._st = gather(st.inst)
    d = gather(dyn); P, N, U, O, Mt = [np.concatenate([a, b]) for a, b in zip(st._st, d)]; n = len(P); mt = np.array(LIB.mats, 'f4'); tx, ti = LIB.pool(); kind = mt[Mt, 13]; tr = kind > 0; w, h = W * ss, H * ss; asp = W / H
    L = np.array((list(st.lights) + list(lights)) or [[0] * 8], 'f4'); tgt = cam.look
    if len(L) > 14: L = L[np.argsort([-(l[4:7].sum() / (.5 + ((l[:3] - tgt) ** 2).sum())) for l in L])[:14]]
    s = Scene(); s.ntri = n; s.P, s.N, s.UV, s.O = f_(P), f_(N), f_(U), f_(O); s.M = i_(Mt); s.mat = f_(mt); s.tex = f_(tx); s.texinfo = i_(ti); s.W, s.H = w, h
    s.sunD = F3(*norm(np.array(st.sun[0], float))); s.sunC = F3(*st.sun[1]); s.skyD = F3(*norm(np.array(st.fill[0], float))); s.skyC = F3(*st.fill[1]); s.nl = len(st.lights) + len(lights) and len(L); s.lights = f_(L.ravel().copy() if False else L)
    s.gi = f_(st.gi[0]); s.gx, s.gy, s.gz = (int(x) for x in st.gi[1]); s.gmin = F3(*st.gi[2]); s.gcell = st.cell; s.giGain = st.gain; s.zen, s.hor, s.gnd = F3(*st.zen), F3(*st.hor), F3(*st.gnd); s.fogC = F3(*st.fog[0]); s.fogD = st.fog[1]
    # two soft shadow maps, only traced when the light is on
    c = np.array(shc if shc is not None else cam.look, float); s.shN = shn; sk = tr.astype('i1'); keep = []
    for nm, (dr, col), soft in (('0', st.sun, 2.6), ('1', st.fill, 7.0)):
        M = shmat(dr, c, shr).astype('f4'); z = np.full((shn, shn), 1e9, 'f4'); keep.append(z)
        if sum(col) > 0: R_.shadow(n, f_(P), b_(sk), f_(M), shn, f_(z))
        setattr(s, 'shM' + nm, F16(*M.ravel())); setattr(s, 'sh' + nm, f_(z)); setattr(s, 'shSoft' + nm, soft * shn / 2048 * 5 / shr)
    def view(fl, w, h):
        M, s.fx, s.fy = cam.clip(asp, fl); s.eye, s.R, s.U, s.F = (F3(*a) for a in cam.axes(fl)); s.W, s.H = w, h; zb = np.zeros((h, w), 'f4'); ib = np.full((h, w), -1, 'i4'); R_.raster(n, f_(P), b_(sk), f_(M), w, h, f_(zb), i_(ib), cf(-1e9 if fl is None else fl + .012), 0)
        ao = np.zeros((h // 2, w // 2), 'f4')
        if fl is None: R_.ssao(w, h, f_(zb), cf(float(s.fy) * h / 2), cf(.22), f_(ao))
        col = np.zeros((h, w, 3), 'f4'); dep = np.zeros((h, w), 'f4'); R_.shade(C.byref(s), f_(zb), i_(ib), f_(ao), f_(col), f_(dep)); ord = np.flatnonzero(tr)
        if len(ord):
            q = (P[ord].mean(1) - np.array(list(s.eye))) @ np.array(list(s.F)); ord = ord[np.argsort(-q)].astype('i4'); R_.transparent(C.byref(s), len(ord), i_(ord), f_(M), f_(zb), f_(col.copy()), f_(col))
        return col, dep, M
    s.mirOn = 0; s.reflectPass = 0
    if st.mirror is not None:
        s.reflectPass = 1; rc, _, _ = view(st.mirror, w // 2, h // 2); R_.nanguard(rc.size, f_(rc)); rc = np.ascontiguousarray(cv2.resize(rc, (w, h), interpolation=cv2.INTER_LINEAR)); s.reflectPass = 0; s.mir = f_(rc); s.mirY = st.mirror; s.mirOn = 1
    col, dep, M = view(None, w, h); bad = R_.nanguard(col.size, f_(col))
    if ss > 1: c2 = np.zeros((H, W, 3), 'f4'); R_.downsample(w, h, ss, f_(col), f_(c2)); col = c2; dep = np.ascontiguousarray(dep[ss // 2::ss, ss // 2::ss])
    for p, r, rgb in glows: # additive dust, rain glints and light halos
        q = M @ np.array([*p, 1.0]); 
        if q[3] < .1: continue
        x, y, rr = (q[0] / q[3] * .5 + .5) * W, (.5 - q[1] / q[3] * .5) * H, max(r * float(s.fy) * H / 2 / q[3], .6); x0, x1, y0, y1 = int(max(0, x - 3 * rr)), int(min(W, x + 3 * rr + 1)), int(max(0, y - 3 * rr)), int(min(H, y + 3 * rr + 1))
        if x0 >= x1 or y0 >= y1: continue
        yy, xx = np.mgrid[y0:y1, x0:x1]; g = np.exp(-((xx - x) ** 2 + (yy - y) ** 2) / (rr * rr)) * (dep[y0:y1, x0:x1] > q[3] - .05); col[y0:y1, x0:x1] += (g[..., None] * np.array(rgb)).astype('f4')
    if prev is not None:
        Mp = prev.clip(asp)[0]; o = np.zeros_like(col); R_.mblur(C.byref(s), W, H, f_(Mp), f_(dep), f_(col), f_(o)); col = o
    if dof > 0:
        fd = np.linalg.norm(cam.look - cam.eye) if focus is None else focus; mx = dof * H / 1280 * 1.5; coc = np.clip(mx * 1.6 * (1 - fd / np.maximum(dep, .05)), -mx, mx).astype('f4'); tw, th = W // 3, H // 3
        a = np.ascontiguousarray(cv2.resize(col, (tw, th), interpolation=cv2.INTER_AREA)); cc = np.ascontiguousarray(cv2.resize(coc, (tw, th), interpolation=cv2.INTER_AREA) / 3); o = np.zeros((th, tw, 4), 'f4'); R_.dof(tw, th, f_(a), f_(cc), cf(mx / 3 + .5), f_(o))
        for _ in range(2): o = cv2.GaussianBlur(o, (3, 3), .7)
        o = cv2.resize(o, (W, H), interpolation=cv2.INTER_CUBIC); k = np.clip((np.abs(coc) - .8 * H / 1280) / (1.6 * H / 1280), 0, 1); k = np.maximum(k, np.clip(o[..., 3], 0, 1))[..., None]; col = np.ascontiguousarray(np.maximum(col * (1 - k) + o[..., :3] * k, 0).astype('f4'))
    bad += R_.nanguard(col.size, f_(col))
    if stats is not None: stats['bad'] = bad; stats['tri'] = n
    if linear: return col
    b = np.maximum(cv2.resize(col, (W // 4, H // 4), interpolation=cv2.INTER_AREA) - .55, 0); u = H / 1280; bl = sum(k * cv2.GaussianBlur(b, (0, 0), q * u) for k, q in ((.42, 2.0), (.33, 6.0), (.25, 18.0))); bl = np.ascontiguousarray(cv2.resize(bl, (W, H), interpolation=cv2.INTER_LINEAR).astype('f4'))
    o = np.zeros_like(col); R_.grade(W, H, f_(col), f_(bl), cf(bloom), cf(expo), cf(ca), cf(grain), cf(vig), cf(sat), int(seed), f_(o)); q = np.zeros_like(o); R_.fxaa(W, H, f_(o), f_(q)); return (np.clip(q, 0, 1) * 255 + .5).astype('u1')
