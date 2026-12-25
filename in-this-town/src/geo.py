"""Procedural geometry. Every mesh is (P[n,3,3], N[n,3,3], UV[n,3,2]). Engine format: X @Nullholt (CC-BY-4.0)."""
import numpy as np
from functools import lru_cache

def T(x=0, y=0, z=0): m = np.eye(4); m[:3, 3] = x, y, z; return m
def S(x, y=None, z=None):
    y = x if y is None else y; z = x if z is None else z; return np.diag([x, y, z, 1.0])
def RX(d): c, s = np.cos(np.radians(d)), np.sin(np.radians(d)); m = np.eye(4); m[1, 1] = c; m[1, 2] = -s; m[2, 1] = s; m[2, 2] = c; return m
def RY(d): c, s = np.cos(np.radians(d)), np.sin(np.radians(d)); m = np.eye(4); m[0, 0] = c; m[0, 2] = s; m[2, 0] = -s; m[2, 2] = c; return m
def RZ(d): c, s = np.cos(np.radians(d)), np.sin(np.radians(d)); m = np.eye(4); m[0, 0] = c; m[0, 1] = -s; m[1, 0] = s; m[1, 1] = c; return m
def norm(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)

def grid(P, N, UV):
    """Quad grid (a,b,3) to triangle soup."""
    def q(A): return np.concatenate([np.stack([A[:-1, :-1], A[1:, :-1], A[1:, 1:]], 2).reshape(-1, 3, A.shape[-1]),
                                     np.stack([A[:-1, :-1], A[1:, 1:], A[:-1, 1:]], 2).reshape(-1, 3, A.shape[-1])])
    P, N, UV = q(P), q(N), q(UV)
    ok = np.linalg.norm(np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]), axis=1) > 1e-10
    return P[ok].astype('f4'), N[ok].astype('f4'), UV[ok].astype('f4')
def join(*ms): return tuple(np.concatenate([m[i] for m in ms]) for i in range(3))
def xf(m, M):
    P, N, UV = m; A = M[:3, :3]; return (P @ A.T + M[:3, 3]).astype('f4'), norm(N @ np.linalg.inv(A)).astype('f4'), UV

@lru_cache(None)
def rbox(w, h, d, r=0.03, s=4):
    """Rounded box, full extents w,h,d, centred on the origin."""
    H = np.array([w, h, d]) / 2; r = min(r, H.min() * 0.999); out = []
    t = np.tan(np.linspace(0, np.pi / 4, s + 1)); 
    for ax in range(3):
        for sg in (1, -1):
            u, v = (ax + 1) % 3, (ax + 2) % 3
            def line(k):
                a = np.concatenate([-(H[k] - r) - r * t[::-1], (H[k] - r) + r * t]); return a
            A, B = np.meshgrid(line(u), line(v), indexing='ij'); Q = np.zeros(A.shape + (3,)); Q[..., u] = A; Q[..., v] = B; Q[..., ax] = sg * H[ax]
            inn = np.clip(Q, -(H - r), H - r); n = norm(Q - inn); P = inn + n * r
            uv = np.stack([P[..., u] / H[u] * .5 + .5, P[..., v] / H[v] * .5 + .5], -1); out.append(grid(P, n, uv))
    return join(*out)

@lru_cache(None)
def lathe(prof, n=32, smooth=True):
    """Revolve ((radius, y), ...) around Y."""
    p = np.array(prof, float); a = np.linspace(0, 2 * np.pi, n + 1); d = np.gradient(p, axis=0); nr = norm(np.stack([d[:, 1], -d[:, 0]], -1))
    P = np.stack([p[:, :1] * np.sin(a), np.repeat(p[:, 1:], n + 1, 1), p[:, :1] * np.cos(a)], -1)
    N = np.stack([nr[:, :1] * np.sin(a), np.repeat(nr[:, 1:], n + 1, 1), nr[:, :1] * np.cos(a)], -1)
    U = np.stack([np.repeat(a[None] / (2 * np.pi), len(p), 0), np.repeat(np.linspace(0, 1, len(p))[:, None], n + 1, 1)], -1)
    if not smooth:
        return join(*[lathe((tuple(p[i]), tuple(p[i + 1])), n) for i in range(len(p) - 1)])
    return grid(P, N, U)
def cyl(r, h, n=28, bev=0.006, r2=None):
    r2 = r if r2 is None else r2; b = min(bev, r * .4, r2 * .4, h * .4); y = h / 2
    pr = [(0, -y), (r - b, -y)] + [(r - b + b * np.sin(k), -y + b - b * np.cos(k)) for k in np.linspace(.2, 1.57, 4)] + [(r2 - b + b * np.cos(k), y - b + b * np.sin(k)) for k in np.linspace(0, 1.37, 4)] + [(r2 - b, y), (0, y)]
    e = []
    for i, q in enumerate(pr): # split the caps so that they stay flat
        e.append(q)
        if i == 1: e.append((q[0] + 1e-5, q[1] + 1e-6))
        if i == len(pr) - 3: e.append((pr[-2][0] + 1e-5, y - 1e-6))
    return lathe(tuple((float(a), float(b_)) for a, b_ in e), n)
@lru_cache(None)
def ball(rx, ry=None, rz=None, n=24):
    ry = ry or rx; rz = rz or rx; a = np.linspace(-np.pi / 2, np.pi / 2, n // 2 + 1); m = lathe(tuple((float(np.cos(k)), float(np.sin(k))) for k in a), n); return xf(m, S(rx, ry, rz))
def tube(path, r, n=10, flat=1.0, up=(0, 0, 1), caps=True):
    """Sweep along a polyline; r is a scalar or per point radius, flat squashes the binormal."""
    p = np.array(path, float); k = len(p); r = np.broadcast_to(np.asarray(r, float), (k,)).copy(); t = norm(np.gradient(p, axis=0)); u = np.array(up, float); X = []; b = u
    for i in range(k):
        a = np.cross(t[i], b); a = np.cross(b, t[i]) if np.linalg.norm(a) < 1e-6 else a; a = norm(a + 1e-9); b = norm(np.cross(a, t[i])); X.append((a, b))
    an = np.linspace(0, 2 * np.pi, n + 1); A = np.array([x[0] for x in X])[:, None]; B = np.array([x[1] for x in X])[:, None]; c, s = np.cos(an)[None, :, None], np.sin(an)[None, :, None]
    P = p[:, None] + (A * c + B * s * flat) * r[:, None, None]; N = norm(A * c * flat + B * s); U = np.stack(np.broadcast_arrays(an[None] / 6.283, np.linspace(0, 1, k)[:, None]), -1); g = [grid(P[:, ::-1], N[:, ::-1], U)]
    if caps:
        for i, sg in ((0, -1), (-1, 1)):
            if r[i] > 1e-4: g.append(xf(ball(1.0, n=12), T(*p[i]) @ S(r[i] * .999, r[i] * .999, r[i] * .999)) if flat == 1 else grid(np.stack([np.repeat(p[i][None], n + 1, 0), P[i]]), np.broadcast_to(t[i] * sg, (2, n + 1, 3)), np.zeros((2, n + 1, 2))))
    return join(*g)
def torus(R, r, n=36, m=10, a0=0, a1=360):
    a = np.radians(np.linspace(a0, a1, n + 1)); b = np.linspace(0, 2 * np.pi, m + 1); A, B = np.meshgrid(a, b, indexing='ij'); d = np.stack([np.sin(A), 0 * A, np.cos(A)], -1); N = d * np.cos(B)[..., None] + np.array([0, 1, 0]) * np.sin(B)[..., None]
    return grid(d * R + N * r, N, np.stack([A / 6.283, B / 6.283], -1))
def quad(w, h):
    """Plane in XY facing +Z with 0..1 texture coordinates."""
    P = np.array([[[-w / 2, -h / 2, 0], [-w / 2, h / 2, 0]], [[w / 2, -h / 2, 0], [w / 2, h / 2, 0]]], float); N = np.zeros_like(P); N[..., 2] = 1
    return grid(P, N, np.array([[[0, 0], [0, 1]], [[1, 0], [1, 1]]], float))
def prism(poly, d, bev=0.0):
    """Extrude a convex CCW XY polygon along Z, centred, planar UV over the bounds."""
    p = np.array(poly, float); n = len(p); lo, hi = p.min(0), p.max(0); uv = (p - lo) / (hi - lo); P, N, U = [], [], []
    for sg in (1, -1):
        for i in range(1, n - 1): P.append([[*p[j], sg * d / 2] for j in (0, i, i + 1)]); N.append([[0, 0, sg]] * 3); U.append([uv[j] for j in (0, i, i + 1)])
    for i in range(n):
        a, b = p[i], p[(i + 1) % n]; e = b - a; m = np.array([e[1], -e[0], 0]) / (np.linalg.norm(e) + 1e-9); q = [[*a, -d / 2], [*b, -d / 2], [*b, d / 2], [*a, d / 2]]
        for t in ((0, 1, 2), (0, 2, 3)): P.append([q[j] for j in t]); N.append([m] * 3); U.append([[0, 0]] * 3)
    return np.array(P, 'f4'), np.array(N, 'f4'), np.array(U, 'f4')

# ---- signed distance sculpting, meshed with naive surface nets
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def sd_box(p, c, h, r): q = np.abs(p - np.array(c)) - (np.array(h) - r); return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r
def sd_cap(p, a, b, ra, rb):
    a, b = np.array(a, float), np.array(b, float); ab = b - a; t = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1); return np.linalg.norm(p - a - t[..., None] * ab, axis=-1) - (ra + (rb - ra) * t)
def nets(f, lo, hi, cell):
    ax = [np.arange(l, h + cell, cell) for l, h in zip(lo, hi)]; G = np.stack(np.meshgrid(*ax, indexing='ij'), -1); D = f(G); I = D < 0; nx, ny, nz = D.shape
    acc = np.zeros((nx - 1, ny - 1, nz - 1, 3)); cnt = np.zeros((nx - 1, ny - 1, nz - 1))
    C = [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)]; sl = lambda o: tuple(slice(q, n - 1 + q) for q, n in zip(o, D.shape))
    for a in C:
        for k in range(3):
            if a[k]: continue
            b = list(a); b[k] = 1; da, db = D[sl(a)], D[sl(b)]; x = (da < 0) != (db < 0); t = np.where(x, da / np.where(x, da - db, 1), 0); q = np.broadcast_to(np.array(a, float), acc.shape).copy(); q[..., k] += t; acc += q * x[..., None]; cnt += x
    V = np.array(lo) + (np.indices(cnt.shape).transpose(1, 2, 3, 0) + acc / np.maximum(cnt, 1)[..., None]) * cell
    g = np.stack(np.gradient(D, cell), -1); vi = (V - np.array(lo)) / cell; i0 = np.clip(vi.astype(int), 0, np.array(D.shape) - 2); fr = vi - i0; N = 0
    for o in C:
        w = np.prod([fr[..., k] if o[k] else 1 - fr[..., k] for k in range(3)], axis=0); N = N + w[..., None] * g[i0[..., 0] + o[0], i0[..., 1] + o[1], i0[..., 2] + o[2]]
    N = norm(N); P, Q = [], []
    for k in range(3):
        u, v = (k + 1) % 3, (k + 2) % 3; s0 = [slice(None)] * 3; s1 = [slice(None)] * 3; s0[k] = slice(0, -1); s1[k] = slice(1, None); e = I[tuple(s0)] != I[tuple(s1)]; id = np.argwhere(e)
        id = id[(id[:, u] > 0) & (id[:, v] > 0) & (id[:, u] < D.shape[u] - 1) & (id[:, v] < D.shape[v] - 1)]
        def at(du, dv): j = id.copy(); j[:, u] -= du; j[:, v] -= dv; return j[:, 0], j[:, 1], j[:, 2]
        c = [at(0, 0), at(1, 0), at(1, 1), at(0, 1)]
        for t in ((0, 1, 2), (0, 2, 3)): P.append(np.stack([V[c[j]] for j in t], 1)); Q.append(np.stack([N[c[j]] for j in t], 1))
    P, Q = np.concatenate(P), np.concatenate(Q); return P.astype('f4'), Q.astype('f4'), np.zeros((len(P), 3, 2), 'f4')
