#!/usr/bin/env python3
"""
stall.py - a small wooden Christmas market stall in the snow, built entirely
from this one script (meshes, procedural materials, lights, world, compositor).

    blender -b -P stall.py -- --stage N --out stage-N.png [--samples S] [--pct P] [--lit K]

Stages 0..7 are cumulative from one locked camera; geometry never moves
between stages.  No external files are read.  Everything is seeded.
"""
import bpy, bmesh, sys, math, random, time, zlib, argparse, os
from mathutils import Vector, Matrix, Euler, Quaternion, noise
import numpy as np

T_START = time.time()

# ----------------------------------------------------------------------------
# arguments
# ----------------------------------------------------------------------------
def parse_args():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument('--stage', type=int, default=7)
    ap.add_argument('--out', default=None)
    ap.add_argument('--samples', type=int, default=256)
    ap.add_argument('--pct', type=int, default=100)
    ap.add_argument('--lit', type=int, default=6, help='0..6 light groups on (stage>=4)')
    ap.add_argument('--seed', type=int, default=11)
    ap.add_argument('--save-blend', default=None)
    ap.add_argument('--no-render', action='store_true')
    ap.add_argument('--border', default=None, help='debug crop x0,y0,x1,y1 (0..1, y from the bottom)')
    return ap.parse_args(argv)

A = parse_args()
STAGE = max(0, min(7, A.stage))
LIT = max(0, min(6, A.lit)) if STAGE >= 4 else 0
SEED = A.seed
OUT = A.out or ('stage-%d.png' % STAGE)

def RNG(tag):
    return random.Random(zlib.crc32(tag.encode()) ^ (SEED * 2654435761 & 0xffffffff))

noise.seed_set(SEED)
np.random.seed(SEED)

# ----------------------------------------------------------------------------
# scene reset
# ----------------------------------------------------------------------------
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.name = 'stall'

# ----------------------------------------------------------------------------
# constants
# ----------------------------------------------------------------------------
CAM = Vector((-1.3, -3.6, 1.55))
AIM = Vector((0.2, -0.2, 1.5))
RES_X, RES_Y = 1080, 1920
TH = math.atan2(0.65, 0.95)               # roof pitch
CT, ST = math.cos(TH), math.sin(TH)
RIDGE_Z = 2.80
PLAZA = (-4.5, 9.0, -4.5, 3.0)            # cobbled area x0,x1,y0,y1 (multiples of 1.5)
SNOW_Z = 0.048                           # base height of the ground snow

_fwd = (AIM - CAM).normalized()
_right = _fwd.cross(Vector((0, 0, 1))).normalized()
_up = _right.cross(_fwd)
_TANX = 18.0 / 30.0
_TANY = _TANX * RES_Y / RES_X

def project(p):
    """world point -> (u, v, depth), u,v in [-1,1] across the frame"""
    d = Vector(p) - CAM
    z = d.dot(_fwd)
    if z < 0.02:
        return None
    return (d.dot(_right) / z / _TANX, d.dot(_up) / z / _TANY, z)

def kelvin_rgb(k):
    """linear RGB (max 1) of a black body, Tanner Helland fit"""
    t = k / 100.0
    r = 255 if t <= 66 else 329.698727446 * ((t - 60) ** -0.1332047592)
    g = 99.4708025861 * math.log(t) - 161.1195681661 if t <= 66 else 288.1221695283 * ((t - 60) ** -0.0755148492)
    b = 255 if t >= 66 else (0 if t <= 19 else 138.5177312231 * math.log(t - 10) - 305.0447927307)
    c = [max(0.0, min(255.0, x)) / 255.0 for x in (r, g, b)]
    return tuple(x ** 2.2 for x in c)

WARM = kelvin_rgb(2700)

def srgb(r, g, b):
    return tuple(x ** 2.2 for x in (r, g, b))

def smoothstep(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)

def lerp(a, b, t):
    return a + (b - a) * t

# ----------------------------------------------------------------------------
# mesh builder (bmesh)
# ----------------------------------------------------------------------------
class MB:
    def __init__(self):
        self.bm = bmesh.new()
        self.uv = self.bm.loops.layers.uv.new('UVMap')
        self.rl = self.bm.verts.layers.float.new('rnd')

    def _uvs(self, faces):
        for f in faces:
            for l in f.loops:
                l[self.uv].uv = (l.vert.co.x, l.vert.co.y)

    def _fin(self, verts, xf, rnd):
        for v in verts:
            v[self.rl] = rnd
        if xf is not None:
            bmesh.ops.transform(self.bm, matrix=xf, verts=verts)

    def box(self, xf, size, rnd=0.0, uvoff=(0.0, 0.0)):
        sx, sy, sz = size
        res = bmesh.ops.create_cube(self.bm, size=1.0, matrix=Matrix.Diagonal((sx, sy, sz, 1.0)))
        verts = res['verts']
        g = max(range(3), key=lambda i: size[i])
        faces = {f for v in verts for f in v.link_faces}
        for f in faces:
            f.normal_update()
            n = f.normal
            a = max(range(3), key=lambda i: abs(n[i]))
            others = [i for i in range(3) if i != a]
            u = g if g != a else others[0]
            vv = [i for i in others if i != u][0]
            for l in f.loops:
                co = l.vert.co
                l[self.uv].uv = (co[u] + uvoff[0], co[vv] + uvoff[1])
        self._fin(verts, xf, rnd)

    def lathe(self, prof, seg, xf=None, rnd=0.0):
        bm = self.bm
        rings = []
        allv = []
        for (r, z) in prof:
            if r < 1e-7:
                v = bm.verts.new((0, 0, z)); rings.append([v]); allv.append(v)
            else:
                row = [bm.verts.new((r * math.cos(2 * math.pi * i / seg), r * math.sin(2 * math.pi * i / seg), z)) for i in range(seg)]
                rings.append(row); allv += row
        faces = []
        for a, b in zip(rings[:-1], rings[1:]):
            if len(a) == 1 and len(b) == 1:
                continue
            for i in range(seg):
                j = (i + 1) % seg
                try:
                    if len(a) == 1:
                        f = bm.faces.new((a[0], b[j], b[i]))
                    elif len(b) == 1:
                        f = bm.faces.new((a[i], a[j], b[0]))
                    else:
                        f = bm.faces.new((a[i], a[j], b[j], b[i]))
                    faces.append(f)
                except ValueError:
                    pass
        self._uvs(faces)
        self._fin(allv, xf, rnd)

    def sphere(self, c, rx, ry=None, rz=None, seg=8, rings=5, rnd=0.0, rot=None):
        ry = rx if ry is None else ry
        rz = rx if rz is None else rz
        prof = [(math.sin(math.pi * k / rings), -math.cos(math.pi * k / rings)) for k in range(rings + 1)]
        prof[0] = (0.0, -1.0); prof[-1] = (0.0, 1.0)
        xf = Matrix.Translation(c)
        if rot is not None:
            xf = xf @ (rot.to_4x4() if isinstance(rot, Matrix) else rot.to_matrix().to_4x4())
        xf = xf @ Matrix.Diagonal((rx, ry, rz, 1.0))
        self.lathe(prof, seg, xf, rnd)

    def cyl(self, p0, p1, r0, r1=None, seg=8, caps=True, rnd=0.0):
        r1 = r0 if r1 is None else r1
        p0 = Vector(p0); p1 = Vector(p1)
        d = p1 - p0
        L = d.length
        if L < 1e-7:
            return
        q = Vector((0, 0, 1)).rotation_difference(d.normalized())
        xf = Matrix.Translation(p0) @ q.to_matrix().to_4x4()
        prof = ([(0.0, 0.0)] if caps else []) + [(r0, 0.0), (r1, L)] + ([(0.0, L)] if caps else [])
        self.lathe(prof, seg, xf, rnd)

    def tube(self, pts, radius, seg=5, caps=False, rnd=0.0, xf=None):
        bm = self.bm
        pts = [(xf @ Vector(p)) if xf is not None else Vector(p) for p in pts]
        n = len(pts)
        if n < 2:
            return
        rad = radius if isinstance(radius, (list, tuple)) else [radius] * n
        T = []
        for i in range(n):
            a = pts[max(i - 1, 0)]; b = pts[min(i + 1, n - 1)]
            t = (b - a)
            T.append(t.normalized() if t.length > 1e-9 else Vector((0, 0, 1)))
        ax = min(((1, 0, 0), (0, 1, 0), (0, 0, 1)), key=lambda a: abs(T[0].dot(Vector(a))))
        N = (Vector(ax) - T[0] * T[0].dot(Vector(ax))).normalized()
        rings = []; allv = []
        for i in range(n):
            N = (N - T[i] * N.dot(T[i]))
            N = N.normalized() if N.length > 1e-9 else N
            B = T[i].cross(N)
            row = []
            for k in range(seg):
                a = 2 * math.pi * k / seg
                row.append(bm.verts.new(pts[i] + (N * math.cos(a) + B * math.sin(a)) * rad[i]))
            rings.append(row); allv += row
        faces = []
        for a, b in zip(rings[:-1], rings[1:]):
            for i in range(seg):
                j = (i + 1) % seg
                faces.append(bm.faces.new((a[i], a[j], b[j], b[i])))
        if caps:
            c0 = bm.verts.new(pts[0]); c1 = bm.verts.new(pts[-1]); allv += [c0, c1]
            for i in range(seg):
                j = (i + 1) % seg
                faces.append(bm.faces.new((c0, rings[0][j], rings[0][i])))
                faces.append(bm.faces.new((c1, rings[-1][i], rings[-1][j])))
        self._uvs(faces)
        self._fin(allv, None, rnd)

    def tris(self, tri_list, rnd=0.0):
        bm = self.bm
        for (a, b, c) in tri_list:
            try:
                f = bm.faces.new((bm.verts.new(a), bm.verts.new(b), bm.verts.new(c)))
            except ValueError:
                continue
            for v in f.verts:
                v[self.rl] = rnd

    def skin(self, rings, top=None, bottom=None, xf=None, rnd=0.0):
        """rings: lists of 3-tuples, ccw seen from +z, bottom to top"""
        bm = self.bm
        R = [[bm.verts.new(p) for p in ring] for ring in rings]
        allv = [v for r in R for v in r]
        faces = []
        n = len(R[0])
        for a, b in zip(R[:-1], R[1:]):
            for i in range(n):
                j = (i + 1) % n
                faces.append(bm.faces.new((a[i], a[j], b[j], b[i])))
        if top is not None:
            c = bm.verts.new(top); allv.append(c)
            for i in range(n):
                faces.append(bm.faces.new((c, R[-1][i], R[-1][(i + 1) % n])))
        if bottom is not None:
            c = bm.verts.new(bottom); allv.append(c)
            for i in range(n):
                faces.append(bm.faces.new((c, R[0][(i + 1) % n], R[0][i])))
        self._uvs(faces)
        self._fin(allv, xf, rnd)

    def strip(self, ringA, ringB, xf=None, rnd=0.0):
        """flat upward-facing band between an inner ring A and outer ring B (both ccw)"""
        bm = self.bm
        A_ = [bm.verts.new(p) for p in ringA]; B_ = [bm.verts.new(p) for p in ringB]
        n = len(A_); faces = []
        for i in range(n):
            j = (i + 1) % n
            faces.append(bm.faces.new((A_[i], B_[i], B_[j], A_[j])))
        self._uvs(faces)
        self._fin(A_ + B_, xf, rnd)

    def polyfan(self, ring_pts, center, flip=False, rnd=0.0):
        """closed fan of triangles center->ring (ring ccw seen from +normal)"""
        bm = self.bm
        c = bm.verts.new(center)
        vs = [bm.verts.new(p) for p in ring_pts]
        n = len(vs); faces = []
        for i in range(n):
            j = (i + 1) % n
            faces.append(bm.faces.new((c, vs[j], vs[i]) if flip else (c, vs[i], vs[j])))
        self._uvs(faces)
        self._fin([c] + vs, None, rnd)

    def build(self, name, matkey, flat, smooth=False):
        me = bpy.data.meshes.new(name)
        self.bm.to_mesh(me)
        self.bm.free()
        if smooth:
            for p in me.polygons:
                p.use_smooth = True
        ob = bpy.data.objects.new(name, me)
        sc.collection.objects.link(ob)
        assign_material(ob, matkey, flat)
        return ob

PARTS = {}; FLAT = {}; SMOOTH = set()
def part(key, flat, smooth=False):
    if key not in PARTS:
        PARTS[key] = MB(); FLAT[key] = flat
        if smooth:
            SMOOTH.add(key)
    return PARTS[key]

def flush_parts():
    for key, mb in list(PARTS.items()):
        mb.build(key, key, FLAT[key], smooth=key in SMOOTH)
    PARTS.clear()

def mesh_from_arrays(name, V, F, matkey, flat, smooth=True, attrs=None):
    """V: (n,3) float array; F: list of index tuples (tris/quads)"""
    me = bpy.data.meshes.new(name)
    me.from_pydata(np.asarray(V, dtype=np.float64).tolist(), [], F)
    me.update()
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    for an, arr in (attrs or {}).items():
        a = me.attributes.new(an, 'FLOAT', 'POINT')
        a.data.foreach_set('value', np.asarray(arr, dtype=np.float32))
    ob = bpy.data.objects.new(name, me)
    sc.collection.objects.link(ob)
    assign_material(ob, matkey, flat)
    return ob

# ----------------------------------------------------------------------------
# shader node helper
# ----------------------------------------------------------------------------
class SH:
    def __init__(self, name):
        self.m = bpy.data.materials.new(name)
        self.m.use_nodes = True
        self.nt = self.m.node_tree
        self.nt.nodes.clear()
        self.out = self.nt.nodes.new('ShaderNodeOutputMaterial')

    def N(self, t, props=None, **inp):
        n = self.nt.nodes.new(t)
        for k, v in (props or {}).items():
            setattr(n, k, v)
        for k, v in inp.items():
            self.set(n, k.replace('_', ' '), v)
        return n

    def set(self, n, name, v):
        s = n.inputs[name]
        if isinstance(v, bpy.types.NodeSocket):
            self.nt.links.new(v, s)
        else:
            if s.type == 'RGBA' and len(v) == 3:
                v = (v[0], v[1], v[2], 1.0)
            s.default_value = v

    def link(self, a, b):
        self.nt.links.new(a, b)

    def _in(self, n, i, v):
        if v is None:
            return
        s = n.inputs[i]
        if isinstance(v, bpy.types.NodeSocket):
            self.nt.links.new(v, s)
        else:
            s.default_value = v

    def M(self, op, a, b=None, c=None, clamp=False):
        n = self.nt.nodes.new('ShaderNodeMath'); n.operation = op; n.use_clamp = clamp
        self._in(n, 0, a); self._in(n, 1, b); self._in(n, 2, c)
        return n.outputs[0]

    def V(self, op, a, b=None, c=None):
        n = self.nt.nodes.new('ShaderNodeVectorMath'); n.operation = op
        self._in(n, 0, a); self._in(n, 1, b); self._in(n, 2, c)
        return n.outputs[1] if op in ('DOT_PRODUCT', 'LENGTH', 'DISTANCE') else n.outputs[0]

    def MIX(self, fac, a, b, blend='MIX'):
        n = self.nt.nodes.new('ShaderNodeMix'); n.data_type = 'RGBA'; n.blend_type = blend
        n.inputs[0].default_value = 1.0 if fac is None else 0.0
        cols = [i for i in n.inputs if i.type == 'RGBA']
        if fac is not None:
            self._in(n, 0, fac)
        for s, v in ((cols[0], a), (cols[1], b)):
            if isinstance(v, bpy.types.NodeSocket):
                self.nt.links.new(v, s)
            else:
                s.default_value = (v[0], v[1], v[2], 1.0) if len(v) == 3 else v
        return [o for o in n.outputs if o.type == 'RGBA'][0]

    def RAMP(self, fac, stops, interp='LINEAR'):
        n = self.nt.nodes.new('ShaderNodeValToRGB')
        n.color_ramp.interpolation = interp
        e = n.color_ramp.elements
        while len(e) < len(stops):
            e.new(0.5)
        for el, (p, c) in zip(e, stops):
            el.position = p
            el.color = (c[0], c[1], c[2], 1.0) if len(c) == 3 else c
        self._in(n, 0, fac)
        return n.outputs['Color']

    def NOISE(self, vec=None, scale=5.0, detail=2.0, rough=0.5, dist=0.0, dims='3D'):
        n = self.N('ShaderNodeTexNoise', props={'noise_dimensions': dims})
        n.inputs['Scale'].default_value = scale
        n.inputs['Detail'].default_value = detail
        n.inputs['Roughness'].default_value = rough
        if 'Distortion' in n.inputs:
            n.inputs['Distortion'].default_value = dist
        if vec is not None:
            self.link(vec, n.inputs['Vector'])
        return n

    def COMB(self, x, y, z):
        n = self.nt.nodes.new('ShaderNodeCombineXYZ')
        self._in(n, 0, x); self._in(n, 1, y); self._in(n, 2, z)
        return n.outputs[0]

    def SEP(self, v):
        n = self.nt.nodes.new('ShaderNodeSeparateXYZ')
        self.link(v, n.inputs[0])
        return n.outputs[0], n.outputs[1], n.outputs[2]

    def TC(self, which):
        n = self.nt.nodes.new('ShaderNodeTexCoord')
        return n.outputs[which]

    def ATTR(self, name):
        n = self.N('ShaderNodeAttribute', props={'attribute_name': name, 'attribute_type': 'GEOMETRY'})
        return n.outputs['Fac']

    def P(self, props=None, **inp):
        n = self.N('ShaderNodeBsdfPrincipled', props=props, **inp)
        return n

    def BUMP(self, height, strength=0.2, dist=0.001, normal=None):
        n = self.N('ShaderNodeBump')
        n.inputs['Strength'].default_value = strength
        n.inputs['Distance'].default_value = dist
        self.link(height, n.inputs['Height'])
        if normal is not None:
            self.link(normal, n.inputs['Normal'])
        return n.outputs['Normal']

    def EDGE(self, radius=0.005, samples=4):
        b = self.N('ShaderNodeBevel', props={'samples': samples})
        b.inputs['Radius'].default_value = radius
        g = self.nt.nodes.new('ShaderNodeNewGeometry')
        d = self.V('DOT_PRODUCT', b.outputs['Normal'], g.outputs['Normal'])
        edge = self.M('SUBTRACT', 1.0, d, clamp=True)
        return edge, b.outputs['Normal']

    def done(self, shader):
        self.link(shader, self.out.inputs['Surface'])
        return self.m

# ----------------------------------------------------------------------------
# materials (stage >= 3)
# ----------------------------------------------------------------------------
def wood(name, dark, light, rough=0.5, coat=0.3, var=0.28, edge=0.65, grain_scale=26.0,
         bump=0.18, long_scale=0.12):
    s = SH(name)
    uv = s.TC('UV')
    ux, uy, _ = s.SEP(uv)
    rnd = s.ATTR('rnd')
    cx = s.M('ADD', s.M('MULTIPLY', ux, long_scale), s.M('MULTIPLY', rnd, 37.0))
    cy = s.M('ADD', s.M('MULTIPLY', uy, grain_scale), s.M('MULTIPLY', rnd, 11.0))
    cz = s.M('MULTIPLY', rnd, 5.0)
    comb = s.COMB(cx, cy, cz)
    n1 = s.NOISE(comb, scale=1.0, detail=7.0, rough=0.62, dist=0.55)
    comb2 = s.COMB(s.M('MULTIPLY', cx, 2.0), s.M('MULTIPLY', cy, 3.5), cz)
    n2 = s.NOISE(comb2, scale=1.7, detail=3.0, rough=0.5)
    f = s.M('ADD', s.M('MULTIPLY', n1.outputs['Fac'], 0.68), s.M('MULTIPLY', n2.outputs['Fac'], 0.32))
    f = s.M('MULTIPLY', s.M('SUBTRACT', f, 0.5), 1.8)
    f = s.M('ADD', f, 0.5, clamp=True)
    col = s.RAMP(f, [(0.18, dark), (0.82, light)])
    v = s.M('ADD', 1.0 - var * 0.5, s.M('MULTIPLY', rnd, var))
    col = s.MIX(None, col, s.COMB(v, v, v), 'MULTIPLY')
    edge_m, nrm = s.EDGE(0.0045, 3)
    em = s.M('MULTIPLY', edge_m, 14.0 * edge, clamp=True)
    col = s.MIX(em, col, s.MIX(None, col, (0.25, 0.25, 0.25), 'MULTIPLY'))
    nb = s.BUMP(f, bump, 0.0012, nrm)
    r = s.M('ADD', rough - 0.08, s.M('MULTIPLY', n2.outputs['Fac'], 0.16))
    p = s.P(Base_Color=col, Roughness=r, Coat_Weight=coat, Coat_Roughness=0.12, Normal=nb)
    return s.done(p.outputs['BSDF'])

def painted(name, color, rough=0.5, coat=0.15):
    s = SH(name)
    uv = s.TC('UV'); ux, uy, _ = s.SEP(uv)
    rnd = s.ATTR('rnd')
    comb = s.COMB(s.M('MULTIPLY', ux, 0.2), s.M('MULTIPLY', uy, 30.0), s.M('MULTIPLY', rnd, 9.0))
    n1 = s.NOISE(comb, scale=1.0, detail=5.0, rough=0.6, dist=0.3)
    edge_m, nrm = s.EDGE(0.004, 3)
    v = s.M('ADD', 0.93, s.M('MULTIPLY', n1.outputs['Fac'], 0.07))
    col = s.MIX(None, color, s.COMB(v, v, v), 'MULTIPLY')
    col = s.MIX(s.M('MULTIPLY', edge_m, 8.0, clamp=True), col, s.MIX(None, col, (0.55, 0.55, 0.55), 'MULTIPLY'))
    nb = s.BUMP(n1.outputs['Fac'], 0.08, 0.001, nrm)
    p = s.P(Base_Color=col, Roughness=rough, Coat_Weight=coat, Coat_Roughness=0.2, Normal=nb)
    return s.done(p.outputs['BSDF'])

def paper(name, kind, c1, c2, rough=0.5):
    s = SH(name)
    uv = s.TC('UV'); ux, uy, _ = s.SEP(uv)
    if kind == 'stripe':
        d = s.M('ADD', ux, uy)
        m = s.M('LESS_THAN', s.M('FRACT', s.M('MULTIPLY', d, 34.0)), 0.5)
        col = s.MIX(m, c1, c2)
    elif kind == 'dots':
        vor = s.N('ShaderNodeTexVoronoi', props={'voronoi_dimensions': '2D', 'feature': 'F1'})
        vor.inputs['Scale'].default_value = 26.0
        vor.inputs['Randomness'].default_value = 0.0
        s.link(uv, vor.inputs['Vector'])
        m = s.M('LESS_THAN', vor.outputs['Distance'], 0.27)
        col = s.MIX(m, c1, c2)
    else:
        col = s.MIX(None, c1, c1)
    nz = s.NOISE(s.TC('Object'), scale=700.0, detail=2.0, rough=0.5)
    nb = s.BUMP(nz.outputs['Fac'], 0.25, 0.0004)
    p = s.P(Base_Color=col, Roughness=rough, Normal=nb, Sheen_Weight=0.2)
    return s.done(p.outputs['BSDF'])

def satin(name, color):
    s = SH(name)
    tg = s.N('ShaderNodeTangent', props={'direction_type': 'UV_MAP', 'uv_map': 'UVMap'})
    p = s.P(Base_Color=color, Roughness=0.3, Anisotropic=0.75, Tangent=tg.outputs[0], Sheen_Weight=0.6, Sheen_Roughness=0.4)
    return s.done(p.outputs['BSDF'])

def simple(name, color, rough=0.4, metal=0.0, coat=0.0, **kw):
    s = SH(name)
    p = s.P(Base_Color=color, Roughness=rough, Metallic=metal, Coat_Weight=coat, **kw)
    return s.done(p.outputs['BSDF'])

def ceramic(name, color):
    s = SH(name)
    nz = s.NOISE(s.TC('Object'), scale=240.0, detail=1.0)
    nb = s.BUMP(nz.outputs['Fac'], 0.1, 0.0003)
    p = s.P(Base_Color=color, Roughness=0.1, Coat_Weight=0.8, Coat_Roughness=0.03, Normal=nb)
    return s.done(p.outputs['BSDF'])

def gingham(name, c_dark, c_light=(0.9, 0.88, 0.82)):
    s = SH(name)
    uv = s.TC('UV'); ux, uy, _ = s.SEP(uv)
    sx = s.M('LESS_THAN', s.M('FRACT', s.M('MULTIPLY', ux, 62.0)), 0.5)
    sy = s.M('LESS_THAN', s.M('FRACT', s.M('MULTIPLY', uy, 62.0)), 0.5)
    k = s.M('ADD', s.M('MULTIPLY', sx, 0.5), s.M('MULTIPLY', sy, 0.5))
    col = s.RAMP(k, [(0.0, c_light), (0.5, tuple(0.5 * (a + b) for a, b in zip(c_light, c_dark))), (1.0, c_dark)])
    nz = s.NOISE(s.TC('Object'), scale=900.0, detail=1.0)
    nb = s.BUMP(nz.outputs['Fac'], 0.6, 0.0005)
    p = s.P(Base_Color=col, Roughness=0.85, Normal=nb, Sheen_Weight=0.5)
    return s.done(p.outputs['BSDF'])

def glass(name, tint=(0.95, 1.0, 0.97)):
    s = SH(name)
    p = s.P(Base_Color=tint, Roughness=0.03, IOR=1.15, Transmission_Weight=1.0)
    return s.done(p.outputs['BSDF'])

def jam(name, color):
    s = SH(name)
    p = s.P(Base_Color=color, Roughness=0.12, Subsurface_Weight=0.8, Subsurface_Radius=(1.0, 0.12, 0.1),
            Subsurface_Scale=0.01, Coat_Weight=0.4, Coat_Roughness=0.05)
    return s.done(p.outputs['BSDF'])

def emit_mat(name, strength, base=(0.9, 0.82, 0.62)):
    s = SH(name)
    p = s.P(Base_Color=base, Roughness=0.25, Emission_Color=(WARM[0], WARM[1], WARM[2], 1.0), Emission_Strength=strength)
    return s.done(p.outputs['BSDF'])

def needles(name, c1, c2, rough=0.62, sss=0.0):
    s = SH(name)
    oi = s.N('ShaderNodeObjectInfo')
    rnd = s.M('ADD', oi.outputs['Random'], s.ATTR('rnd'))
    nz = s.NOISE(s.TC('Object'), scale=9.0, detail=4.0, rough=0.55)
    k = s.M('ADD', s.M('MULTIPLY', nz.outputs['Fac'], 0.7), s.M('MULTIPLY', rnd, 0.3), clamp=True)
    col = s.RAMP(k, [(0.25, c1), (0.8, c2)])
    p = s.P(Base_Color=col, Roughness=rough, Subsurface_Weight=sss, Subsurface_Radius=(0.3, 0.6, 0.15), Subsurface_Scale=0.01,
            Sheen_Weight=0.25)
    return s.done(p.outputs['BSDF'])

def cobble(name):
    s = SH(name)
    rnd = s.ATTR('rnd'); patch = s.ATTR('patch')
    oc = s.TC('Object')
    stone = s.RAMP(rnd, [(0.0, srgb(0.36, 0.35, 0.34)), (0.35, srgb(0.5, 0.48, 0.46)), (0.65, srgb(0.40, 0.42, 0.45)),
                         (1.0, srgb(0.55, 0.50, 0.44))])
    n1 = s.NOISE(oc, scale=22.0, detail=7.0, rough=0.6)
    v = s.M('ADD', 0.85, s.M('MULTIPLY', n1.outputs['Fac'], 0.65))
    stone = s.MIX(None, stone, s.COMB(v, v, v), 'MULTIPLY')
    n2 = s.NOISE(oc, scale=130.0, detail=3.0, rough=0.5)
    nb = s.BUMP(s.M('ADD', n1.outputs['Fac'], s.M('MULTIPLY', n2.outputs['Fac'], 0.5)), 0.45, 0.004)
    # trodden/wet mask (vertex attribute + noise -> ragged border)
    nzp = s.NOISE(oc, scale=14.0, detail=4.0, rough=0.6)
    w = s.M('ADD', patch, s.M('MULTIPLY', s.M('SUBTRACT', nzp.outputs['Fac'], 0.5), 0.5))
    w = s.RAMP(w, [(0.22, (0, 0, 0)), (0.5, (1, 1, 1))])
    wet_c = s.MIX(None, stone, srgb(0.66, 0.66, 0.70), 'MULTIPLY')
    col = s.MIX(w, stone, wet_c)
    rough = s.M('SUBTRACT', 0.78, s.M('MULTIPLY', w, 0.45))
    p = s.P(Base_Color=col, Roughness=rough, Normal=nb, Coat_Weight=s.M('MULTIPLY', w, 0.08), Coat_Roughness=0.2)
    return s.done(p.outputs['BSDF'])

def mortar(name):
    s = SH(name)
    nz = s.NOISE(s.TC('Object'), scale=30.0, detail=6.0, rough=0.6)
    col = s.RAMP(nz.outputs['Fac'], [(0.3, srgb(0.16, 0.15, 0.15)), (0.7, srgb(0.30, 0.29, 0.29))])
    if STAGE >= 5:       # slushy snow in the joints of the trodden patch only
        sl = s.NOISE(s.TC('Object'), scale=9.0, detail=5.0, rough=0.6)
        slush = s.RAMP(sl.outputs['Fac'], [(0.50, (0, 0, 0)), (0.60, (1, 1, 1))])
        col = s.MIX(slush, col, srgb(0.55, 0.60, 0.68))
    nb = s.BUMP(nz.outputs['Fac'], 0.3, 0.004)
    p = s.P(Base_Color=col, Roughness=0.35, Normal=nb)
    return s.done(p.outputs['BSDF'])

def earth(name):
    s = SH(name)
    nz = s.NOISE(s.TC('Object'), scale=3.0, detail=6.0, rough=0.6)
    col = s.RAMP(nz.outputs['Fac'], [(0.3, srgb(0.10, 0.10, 0.07)), (0.7, srgb(0.2, 0.19, 0.12))])
    p = s.P(Base_Color=col, Roughness=0.9)
    return s.done(p.outputs['BSDF'])

def snow(name, sss=1.0, rough=0.5, sparkle=True):
    s = SH(name)
    oc = s.TC('Object')
    n_fine = s.NOISE(oc, scale=260.0, detail=4.0, rough=0.6)
    n_mid = s.NOISE(oc, scale=18.0, detail=3.0, rough=0.5)
    h = s.M('ADD', s.M('MULTIPLY', n_fine.outputs['Fac'], 0.6), s.M('MULTIPLY', n_mid.outputs['Fac'], 0.4))
    nb = s.BUMP(h, 0.35, 0.0022)
    p = s.P(props={'subsurface_method': 'RANDOM_WALK'}, Base_Color=srgb(0.90, 0.95, 1.0), Roughness=rough,
            Subsurface_Weight=sss, Subsurface_Radius=(1.0, 0.55, 0.38), Subsurface_Scale=0.02,
            Specular_IOR_Level=0.3, Normal=nb)
    if not sparkle:
        return s.done(p.outputs['BSDF'])
    vor = s.N('ShaderNodeTexVoronoi', props={'voronoi_dimensions': '3D', 'feature': 'F1'})
    vor.inputs['Scale'].default_value = 520.0
    vor.inputs['Randomness'].default_value = 1.0
    s.link(oc, vor.inputs['Vector'])
    r_, g_, b_ = [o for o in [vor.outputs['Color']]] * 3
    sep = s.N('ShaderNodeSeparateColor'); s.link(vor.outputs['Color'], sep.inputs[0])
    m = s.M('MULTIPLY', s.M('LESS_THAN', vor.outputs['Distance'], 0.16), s.M('GREATER_THAN', sep.outputs[0], 0.86))
    gl = s.N('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = 0.14
    gl.inputs['Color'].default_value = (1, 1, 1, 1)
    mix = s.N('ShaderNodeMixShader'); s.link(m, mix.inputs[0])
    s.link(p.outputs['BSDF'], mix.inputs[1]); s.link(gl.outputs[0], mix.inputs[2])
    return s.done(mix.outputs[0])

def ice(name):
    s = SH(name)
    nz = s.NOISE(s.TC('Object'), scale=60.0, detail=3.0)
    nb = s.BUMP(nz.outputs['Fac'], 0.15, 0.001)
    p = s.P(Base_Color=(0.8, 0.9, 1.0), Roughness=0.12, IOR=1.31, Transmission_Weight=0.95, Normal=nb)
    return s.done(p.outputs['BSDF'])

def flake_mat(name):
    s = SH(name)
    g = s.nt.nodes.new('ShaderNodeNewGeometry')
    d = s.M('ABSOLUTE', s.V('DOT_PRODUCT', g.outputs['Incoming'], g.outputs['Normal']))
    soft = s.ATTR('soft')
    pw = s.M('ADD', 0.6, s.M('MULTIPLY', soft, 3.0))
    a = s.M('MULTIPLY', s.M('POWER', d, pw, clamp=True), 0.95)
    em = s.N('ShaderNodeEmission'); em.inputs['Color'].default_value = (0.75, 0.85, 1.0, 1.0); em.inputs['Strength'].default_value = 0.12
    df = s.N('ShaderNodeBsdfDiffuse'); df.inputs['Color'].default_value = (0.95, 0.97, 1.0, 1.0)
    tr = s.N('ShaderNodeBsdfTranslucent'); tr.inputs['Color'].default_value = (0.95, 0.97, 1.0, 1.0)
    m1 = s.N('ShaderNodeMixShader'); m1.inputs[0].default_value = 0.5
    s.link(df.outputs[0], m1.inputs[1]); s.link(tr.outputs[0], m1.inputs[2])
    ad = s.N('ShaderNodeAddShader'); s.link(m1.outputs[0], ad.inputs[0]); s.link(em.outputs[0], ad.inputs[1])
    tp = s.N('ShaderNodeBsdfTransparent')
    mx = s.N('ShaderNodeMixShader'); s.link(a, mx.inputs[0])
    s.link(tp.outputs[0], mx.inputs[1]); s.link(ad.outputs[0], mx.inputs[2])
    return s.done(mx.outputs[0])

def haze_mat(name, density=0.006):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    vs = nt.nodes.new('ShaderNodeVolumeScatter')
    vs.inputs['Color'].default_value = (0.78, 0.86, 1.0, 1.0)
    vs.inputs['Density'].default_value = density
    vs.inputs['Anisotropy'].default_value = 0.35
    nt.links.new(vs.outputs[0], out.inputs['Volume'])
    return m

# ---- material registry --------------------------------------------------
GROUP_STRENGTH = {'bulb': 38.0, 'fairy': 140.0, 'flame': 70.0}
BUILD = {
    'pine':      lambda n: wood(n, srgb(0.34, 0.20, 0.08), srgb(0.72, 0.50, 0.26)),
    'post':      lambda n: wood(n, srgb(0.22, 0.12, 0.06), srgb(0.46, 0.28, 0.14), edge=0.8, grain_scale=22.0),
    'roofwood':  lambda n: wood(n, srgb(0.16, 0.09, 0.05), srgb(0.36, 0.21, 0.11), rough=0.6, coat=0.1),
    'counter':   lambda n: wood(n, srgb(0.38, 0.22, 0.10), srgb(0.74, 0.52, 0.28), rough=0.38, coat=0.55, edge=0.9),
    'shelf':     lambda n: wood(n, srgb(0.34, 0.20, 0.09), srgb(0.66, 0.46, 0.24), coat=0.35),
    'planter':   lambda n: wood(n, srgb(0.18, 0.10, 0.05), srgb(0.40, 0.25, 0.12), rough=0.6, coat=0.1),
    'whitewood': lambda n: painted(n, srgb(0.86, 0.87, 0.85)),
    'cobble':    cobble, 'mortar': mortar, 'earth': earth,
    'needle':    lambda n: needles(n, srgb(0.04, 0.14, 0.07), srgb(0.10, 0.26, 0.11), sss=0.1),
    'needle_g':  lambda n: needles(n, srgb(0.03, 0.12, 0.05), srgb(0.09, 0.22, 0.08), sss=0.1),
    'needle_f':  lambda n: needles(n, srgb(0.02, 0.06, 0.035), srgb(0.05, 0.12, 0.06)),
    'trunk':     lambda n: simple(n, srgb(0.17, 0.10, 0.06), rough=0.85),
    'core':      lambda n: simple(n, srgb(0.06, 0.05, 0.03), rough=0.9),
    'gift_red_stripe':   lambda n: paper(n, 'stripe', srgb(0.62, 0.05, 0.06), srgb(0.92, 0.90, 0.84)),
    'gift_green_dots':   lambda n: paper(n, 'dots', srgb(0.06, 0.34, 0.14), srgb(0.88, 0.80, 0.55)),
    'gift_cream_plain':  lambda n: paper(n, 'plain', srgb(0.90, 0.86, 0.74), None, rough=0.4),
    'gift_kraft_dots':   lambda n: paper(n, 'dots', srgb(0.55, 0.38, 0.22), srgb(0.93, 0.92, 0.88)),
    'gift_navy_stripe':  lambda n: paper(n, 'stripe', srgb(0.07, 0.12, 0.34), srgb(0.88, 0.90, 0.95)),
    'gift_red_dots':     lambda n: paper(n, 'dots', srgb(0.70, 0.07, 0.08), srgb(0.95, 0.93, 0.88)),
    'rib_red':   lambda n: satin(n, srgb(0.75, 0.04, 0.05)),
    'rib_gold':  lambda n: satin(n, srgb(0.85, 0.62, 0.20)),
    'rib_white': lambda n: satin(n, srgb(0.92, 0.92, 0.90)),
    'rib_green': lambda n: satin(n, srgb(0.06, 0.40, 0.15)),
    'glass':     lambda n: glass(n),
    'jam_red':   lambda n: jam(n, srgb(0.50, 0.02, 0.04)),
    'jam_plum':  lambda n: jam(n, srgb(0.22, 0.02, 0.12)),
    'jam_amber': lambda n: jam(n, srgb(0.80, 0.30, 0.02)),
    'ging_red':  lambda n: gingham(n, srgb(0.78, 0.08, 0.10)),
    'ging_green': lambda n: gingham(n, srgb(0.10, 0.42, 0.18)),
    'ging_blue': lambda n: gingham(n, srgb(0.15, 0.25, 0.60)),
    'twine':     lambda n: simple(n, srgb(0.55, 0.42, 0.25), rough=0.9),
    'mug_red':   lambda n: ceramic(n, srgb(0.72, 0.06, 0.07)),
    'mug_green': lambda n: ceramic(n, srgb(0.08, 0.42, 0.20)),
    'mug_white': lambda n: ceramic(n, srgb(0.92, 0.92, 0.88)),
    'ginger':    lambda n: simple(n, srgb(0.40, 0.20, 0.08), rough=0.7),
    'icing':     lambda n: simple(n, srgb(0.95, 0.94, 0.90), rough=0.5),
    'bauble_red':  lambda n: simple(n, srgb(0.75, 0.03, 0.04), rough=0.08, metal=0.6, coat=0.5),
    'bauble_gold': lambda n: simple(n, srgb(0.95, 0.70, 0.25), rough=0.12, metal=1.0),
    'metal':     lambda n: simple(n, srgb(0.04, 0.04, 0.045), rough=0.4, metal=0.7),
    'lantern_glass': lambda n: glass(n, (0.95, 0.92, 0.85)),
    'wire':      lambda n: simple(n, srgb(0.03, 0.03, 0.03), rough=0.5),
    'ice':       ice,
    'snow':      lambda n: snow(n, 1.0),
    'snow_lite': lambda n: snow(n, 0.0, 0.6, sparkle=False),
    'flake':     flake_mat,
}
for g in range(1, 7):
    BUILD['bulb_g%d' % g] = (lambda n, g=g: emit_mat(n, GROUP_STRENGTH['bulb'] if g <= LIT else 0.0))
    BUILD['fairy_g%d' % g] = (lambda n, g=g: emit_mat(n, GROUP_STRENGTH['fairy'] if g <= LIT else 0.0, base=(0.95, 0.85, 0.6)))
BUILD['flame_g6'] = lambda n: emit_mat(n, GROUP_STRENGTH['flame'] if 6 <= LIT else 0.0)

_mat_cache = {}
def get_mat(key):
    if key not in _mat_cache:
        _mat_cache[key] = BUILD[key]('M_' + key)
    return _mat_cache[key]

# ---- stage-dependent material assignment --------------------------------
_clay = None
def clay_mat():
    global _clay
    if _clay is None:
        s = SH('clay')
        p = s.P(Base_Color=srgb(0.60, 0.58, 0.56), Roughness=0.85)
        _clay = s.done(p.outputs['BSDF'])
    return _clay

_flat_cache = {}
def flat_mat(name, color):
    if name not in _flat_cache:
        s = SH('F_' + name)
        p = s.P(Base_Color=srgb(*color), Roughness=0.8, Specular_IOR_Level=0.1)
        _flat_cache[name] = s.done(p.outputs['BSDF'])
    return _flat_cache[name]

_toy_cache = {}
def toy_mat(color):
    k = tuple(color)
    if k not in _toy_cache:
        s = SH('T_%d' % len(_toy_cache))
        p = s.P(Base_Color=(*color, 1.0), Roughness=0.55, Specular_IOR_Level=0.3)
        _toy_cache[k] = s.done(p.outputs['BSDF'])
    return _toy_cache[k]

def pick_material(matkey, flat):
    if STAGE == 0:
        return toy_mat(flat)
    if STAGE == 1:
        return clay_mat()
    if STAGE == 2:
        return flat_mat(matkey, flat)
    return get_mat(matkey)

def assign_material(ob, matkey, flat):
    ob.data.materials.append(pick_material(matkey, flat))

def multi_material(me, specs):
    for key, flat in specs:
        me.materials.append(pick_material(key, flat))

# ----------------------------------------------------------------------------
# camera, render settings
# ----------------------------------------------------------------------------
def setup_render():
    cd = bpy.data.cameras.new('cam')
    cd.lens = 30.0; cd.sensor_width = 36.0; cd.sensor_fit = 'HORIZONTAL'
    cd.clip_start = 0.05; cd.clip_end = 600.0
    cam = bpy.data.objects.new('camera', cd)
    sc.collection.objects.link(cam)
    cam.location = CAM
    cam.rotation_euler = (AIM - CAM).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = cam
    if STAGE >= 7:
        cd.dof.use_dof = True
        cd.dof.focus_distance = (Vector((0.0, -0.62, 1.03)) - CAM).length
        cd.dof.aperture_fstop = 0.8
        cd.dof.aperture_blades = 0

    r = sc.render
    r.engine = 'CYCLES'
    r.resolution_x = RES_X; r.resolution_y = RES_Y; r.resolution_percentage = max(1, A.pct)
    r.film_transparent = False
    r.image_settings.file_format = 'PNG'
    r.image_settings.color_mode = 'RGB'
    r.image_settings.color_depth = '8'
    r.filepath = os.path.abspath(OUT)
    if A.border:
        b = [float(v) for v in A.border.split(',')]
        r.use_border = True; r.use_crop_to_border = False
        r.border_min_x, r.border_min_y, r.border_max_x, r.border_max_y = b
    cy = sc.cycles
    cy.samples = A.samples
    cy.seed = SEED; cy.use_animated_seed = False
    sc.unit_settings.system = 'METRIC'; sc.unit_settings.scale_length = 1.0
    cy.use_adaptive_sampling = True
    cy.adaptive_threshold = 0.01
    cy.adaptive_min_samples = 24
    cy.use_denoising = True
    cy.denoiser = 'OPENIMAGEDENOISE'
    try:
        cy.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
        cy.denoising_prefilter = 'ACCURATE'
    except Exception:
        pass
    cy.max_bounces = 10; cy.diffuse_bounces = 4; cy.glossy_bounces = 4
    cy.transmission_bounces = 8; cy.volume_bounces = 2
    cy.transparent_max_bounces = 24
    cy.caustics_reflective = False; cy.caustics_refractive = False
    cy.sample_clamp_indirect = 8.0
    cy.sample_clamp_direct = 0.0
    cy.volume_step_rate = 1.0
    cy.volume_max_steps = 128
    cy.use_light_tree = True
    # GPU if there is one
    dev = 'CPU'
    try:
        prefs = bpy.context.preferences.addons['cycles'].preferences
        for t in ('OPTIX', 'CUDA', 'HIP', 'METAL', 'ONEAPI'):
            try:
                prefs.compute_device_type = t
                prefs.get_devices()
                gpus = [d for d in prefs.devices if d.type != 'CPU']
                if gpus:
                    for d in prefs.devices:
                        d.use = d.type != 'CPU'
                    dev = 'GPU'
                    break
            except Exception:
                continue
    except Exception:
        pass
    cy.device = dev
    vs = sc.view_settings
    if STAGE == 0:
        vs.view_transform = 'Standard'; vs.look = 'None'
    else:
        vs.view_transform = 'AgX'
        try:
            vs.look = 'None'
        except Exception:
            pass
    vs.exposure = {0: 0.0, 1: 0.0, 2: 0.0, 3: 0.0}.get(STAGE, 0.0)
    sc.display_settings.display_device = 'sRGB'
    print('[stall] device:', dev)
    return cam

# ----------------------------------------------------------------------------
# world and lights
# ----------------------------------------------------------------------------
def world_setup():
    w = bpy.data.worlds.new('world'); sc.world = w
    w.use_nodes = True
    nt = w.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputWorld')
    bg = nt.nodes.new('ShaderNodeBackground')
    nt.links.new(bg.outputs[0], out.inputs[0])
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    nrm = nt.nodes.new('ShaderNodeVectorMath'); nrm.operation = 'NORMALIZE'
    nt.links.new(tc.outputs['Generated'], nrm.inputs[0])
    sep2 = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(nrm.outputs[0], sep2.inputs[0])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    nt.links.new(sep2.outputs[2], ramp.inputs[0])
    e = ramp.color_ramp.elements
    if STAGE == 0:
        stops = [(0.0, (0.80, 0.90, 1.0)), (0.55, (0.35, 0.60, 1.0)), (1.0, (0.20, 0.45, 1.0))]
        strength = 1.0
    elif STAGE <= 3:
        stops = [(0.0, (0.70, 0.73, 0.78)), (0.5, (0.78, 0.80, 0.84)), (1.0, (0.85, 0.87, 0.90))]
        strength = 1.0
    else:
        # blue hour: glow at the horizon, deep blue overhead
        stops = [(0.0, srgb(0.09, 0.15, 0.30)), (0.3, srgb(0.055, 0.11, 0.27)), (0.6, srgb(0.025, 0.06, 0.20)), (1.0, srgb(0.012, 0.03, 0.12))]
        strength = 1.0
    while len(e) < len(stops):
        e.new(0.5)
    for el, (p, c) in zip(e, stops):
        el.position = p; el.color = (*c, 1.0)
    nt.links.new(ramp.outputs['Color'], bg.inputs['Color'])
    bg.inputs['Strength'].default_value = strength
    if STAGE >= 4:
        # the camera sees a slightly brighter sky than the one that lights the snow
        lp = nt.nodes.new('ShaderNodeLightPath')
        bg2 = nt.nodes.new('ShaderNodeBackground')
        nt.links.new(ramp.outputs['Color'], bg2.inputs['Color'])
        bg2.inputs['Strength'].default_value = 3.2
        mix = nt.nodes.new('ShaderNodeMixShader')
        nt.links.new(lp.outputs['Is Camera Ray'], mix.inputs[0])
        nt.links.new(bg.outputs[0], mix.inputs[1]); nt.links.new(bg2.outputs[0], mix.inputs[2])
        nt.links.new(mix.outputs[0], out.inputs[0])
    return w

def add_sun(name, direction, strength, angle_deg, color=(1, 1, 1)):
    ld = bpy.data.lights.new(name, 'SUN')
    ld.energy = strength; ld.angle = math.radians(angle_deg); ld.color = color
    ob = bpy.data.objects.new(name, ld)
    sc.collection.objects.link(ob)
    d = Vector(direction).normalized()
    ob.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    return ob

def add_area(name, loc, size, power, color, rot=(0, 0, 0), shape='RECTANGLE', size_y=None):
    ld = bpy.data.lights.new(name, 'AREA')
    ld.shape = shape; ld.size = size
    if size_y is not None:
        ld.size_y = size_y
    ld.energy = power; ld.color = color
    ob = bpy.data.objects.new(name, ld)
    sc.collection.objects.link(ob)
    ob.location = loc; ob.rotation_euler = rot
    return ob

def add_point(name, loc, power, color, radius=0.02):
    ld = bpy.data.lights.new(name, 'POINT')
    ld.energy = power; ld.color = color; ld.shadow_soft_size = radius
    ob = bpy.data.objects.new(name, ld)
    sc.collection.objects.link(ob)
    ob.location = loc
    return ob

# ----------------------------------------------------------------------------
# generic geometry helpers
# ----------------------------------------------------------------------------
def T(p):
    return Matrix.Translation(p)

def Rz(a):
    return Matrix.Rotation(a, 4, 'Z')

def catenary(A, B, sag, n=64, k=2.4):
    """hanging chain between A and B; k sets how pointed the curve is"""
    A = Vector(A); B = Vector(B)
    ck = math.cosh(k)
    pts = []
    for i in range(n + 1):
        t = i / n
        dip = sag * (ck - math.cosh(k * (2 * t - 1))) / (ck - 1.0)
        pts.append(A.lerp(B, t) - Vector((0, 0, dip)))
    return pts

def resample(pts, spacing, start=0.5):
    """points at constant arc length -> list of (point, tangent)"""
    L = [0.0]
    for a, b in zip(pts[:-1], pts[1:]):
        L.append(L[-1] + (b - a).length)
    out = []
    s = spacing * start
    i = 0
    while s < L[-1] - 1e-6:
        while L[i + 1] < s:
            i += 1
        t = (s - L[i]) / max(L[i + 1] - L[i], 1e-9)
        p = pts[i].lerp(pts[i + 1], t)
        out.append((p, (pts[i + 1] - pts[i]).normalized()))
        s += spacing
    return out, L[-1]

def roof_xf(sign, x, s, h):
    """frame on the roof plane: s runs down the slope from the ridge, h is along the normal"""
    d = Vector((0, sign * CT, -ST)); n = Vector((0, sign * ST, CT)); X = Vector((sign, 0, 0))
    P = Vector((x, 0, RIDGE_Z)) + d * s + n * h
    return Matrix(((X.x, d.x, n.x, P.x), (X.y, d.y, n.y, P.y), (X.z, d.z, n.z, P.z), (0, 0, 0, 1)))

def roof_pt(sign, x, s, h=0.0):
    return roof_xf(sign, x, s, h).translation.copy()

def plank_row(mb, x0, x1, y, thick, z0, z1, wmean, gap, rng, wvar=0.2, top_var=0.012):
    x = x0
    while x < x1 - 0.03:
        w = wmean * rng.uniform(1 - wvar, 1 + wvar)
        if x1 - (x + w) < 0.05:
            w = x1 - x
        h1 = z1 + rng.uniform(-top_var, top_var)
        mb.box(T((x + w / 2, y + rng.uniform(-0.002, 0.002), (z0 + h1) / 2)), (w - gap, thick * rng.uniform(0.95, 1.05), h1 - z0), rnd=rng.random())
        x += w

def needle_cluster(mb, p, d, length, rng, n=16, nlen=0.04, nw=0.0045, spread=(0.55, 1.15)):
    d = d.normalized()
    a = d.cross(Vector((0, 0, 1)))
    if a.length < 1e-3:
        a = Vector((1, 0, 0))
    a.normalize(); b = d.cross(a)
    tris = []
    for k in range(n):
        t = (k + rng.random()) / n
        base = p + d * (t * length)
        ang = rng.random() * 2 * math.pi; cone = rng.uniform(*spread)
        nd = (d * math.cos(cone) + (a * math.cos(ang) + b * math.sin(ang)) * math.sin(cone)).normalized()
        L = nlen * rng.uniform(0.7, 1.25) * (1.0 - 0.45 * t)
        w = nd.cross(d if abs(nd.dot(d)) < 0.95 else a).normalized() * nw
        tris.append((base - w, base + w, base + nd * L))
    mb.tris(tris, rnd=rng.random())

# ----------------------------------------------------------------------------
# strings of bulbs / fairy lights, garlands
# ----------------------------------------------------------------------------
def bulb_string(pts, spacing, group_fn, start=0.5):
    wire = part('wire', (0.05, 0.05, 0.05))
    wire.tube(pts, 0.0016, 4)
    samples, _ = resample(pts, spacing, start)
    for p, t in samples:
        g = group_fn(p)
        part('metal', (0.2, 0.2, 0.2), smooth=True).cyl(p, p + Vector((0, 0, -0.032)), 0.010, 0.0135, seg=7, caps=True)
        part('bulb_g%d' % g, (1.0, 0.82, 0.45), smooth=True).sphere(p + Vector((0, 0, -0.064)), 0.028, 0.028, 0.035, seg=12, rings=7)

def fairy_string(pts, spacing, group_fn, radius=0.0075, start=0.5, wire=True, jitter=None):
    if wire:
        part('wire', (0.05, 0.05, 0.05)).tube(pts, 0.0011, 4)
    samples, _ = resample(pts, spacing, start)
    for p, t in samples:
        g = group_fn(p)
        part('fairy_g%d' % g, (1.0, 0.8, 0.4), smooth=True).sphere(p + Vector((0, 0, -0.004)), radius, seg=6, rings=4)

def garland(path, group_fn, rng, radius=0.05, density=150, facing=Vector((0, -1, 0)), n_baubles=0, fairy=0.11,
            sprig_len=(0.07, 0.13), name='garland', want_snow=None):
    """a fir garland along a polyline (core + needle sprigs + fairy lights + baubles)"""
    pts = [Vector(p) for p in path]
    part('core', (0.2, 0.15, 0.08)).tube(pts, radius * 0.75, 6)
    samples, total = resample(pts, 1.0 / density, 0.5)
    G = part('needle_g', (0.1, 0.4, 0.15))
    frames = []
    for p, t in samples:
        a = t.cross(Vector((0, 0, 1)))
        if a.length < 1e-3:
            a = Vector((1, 0, 0))
        a.normalize(); b = t.cross(a)
        ang = rng.random() * 2 * math.pi
        # bias towards the viewer, so the front reads fuller
        out = (a * math.cos(ang) + b * math.sin(ang)) + facing * 0.55
        out.normalize()
        frames.append((p, t, out))
        if out.z > 0.35:
            GARLAND_TOPS.append((p + out * radius, radius))
        sgn = 1 if rng.random() < 0.5 else -1
        d = (out * 0.9 + t * 0.55 * sgn + Vector((0, 0, -0.18))).normalized()
        needle_cluster(G, p + out * radius * 0.35, d, rng.uniform(*sprig_len), rng, n=17, nlen=0.042, nw=0.005)
    # fairy lights, riding on the front of the garland
    pos = []
    if fairy:
        s2, _ = resample(pts, fairy, 0.5)
        for p, t in s2:
            a = t.cross(Vector((0, 0, 1)))
            a = a.normalized() if a.length > 1e-3 else Vector((1, 0, 0))
            o = (facing * 0.8 + a * rng.uniform(-0.5, 0.5) + Vector((0, 0, rng.uniform(-0.2, 0.2)))).normalized()
            q = p + o * radius * 1.15
            g = group_fn(q)
            part('fairy_g%d' % g, (1.0, 0.8, 0.4), smooth=True).sphere(q, 0.0075, seg=6, rings=4)
            pos.append(q)
        # thin wire connecting the beads
        if len(pos) > 1:
            part('wire', (0.05, 0.05, 0.05)).tube(pos, 0.0009, 3)
    # baubles
    for i in range(n_baubles):
        p, t, out = frames[int((i + 0.5) * len(frames) / max(n_baubles, 1))]
        q = p + (out * 0.5 + facing * 0.6).normalized() * radius * 1.25
        key = 'bauble_red' if i % 2 == 0 else 'bauble_gold'
        part(key, (0.8, 0.1, 0.1) if i % 2 == 0 else (0.9, 0.7, 0.2), smooth=True).sphere(q + Vector((0, 0, -0.02)), 0.021, seg=10, rings=7)
        part('metal', (0.2, 0.2, 0.2)).cyl(q + Vector((0, 0, -0.002)), q + Vector((0, 0, 0.008)), 0.006, 0.006, seg=5)
    return frames

# ----------------------------------------------------------------------------
# the stall
# ----------------------------------------------------------------------------
def build_stall():
    rng = RNG('stall')
    P = part('post', (0.45, 0.28, 0.14))
    for sx in (-1, 1):
        for sy in (-1, 1):
            P.box(T((sx * 1.20, sy * 0.55, 1.075)), (0.09, 0.09, 2.15), rnd=rng.random())
    for sy in (-1, 1):
        P.box(T((0, sy * 0.55, 2.09)), (2.62, 0.10, 0.12), rnd=rng.random())
    for sx in (-1, 1):
        P.box(T((sx * 1.20, 0, 2.09)), (0.10, 1.12, 0.12), rnd=rng.random())
    # low side rails
    for sx in (-1, 1):
        P.box(T((sx * 1.20, 0, 0.30)), (0.06, 1.1, 0.07), rnd=rng.random())

    # roof: boards running down the slope, rafters below, ridge cap, fascia
    R = part('roofwood', (0.30, 0.16, 0.10))
    L = 1.1503 + 0.06
    for sign in (-1, 1):
        x = -1.42
        while x < 1.42 - 0.02:
            w = rng.uniform(0.18, 0.24)
            w = min(w, 1.42 - x)
            if 1.42 - (x + w) < 0.08:
                w = 1.42 - x
            R.box(roof_xf(sign, x + w / 2, -0.03 + L / 2, -0.026 + rng.uniform(-0.002, 0.002)), (w - 0.004, L, 0.05), rnd=rng.random())
            x += w
        for i in range(9):
            xx = -1.30 + 0.325 * i
            R.box(roof_xf(sign, xx, 0.55, -0.05 - 0.035), (0.05, 1.12, 0.07), rnd=rng.random())
        R.box(roof_xf(sign, 0, 0.045, 0.0125), (2.88, 0.15, 0.026), rnd=rng.random())
        R.box(T((0, sign * 0.965, 2.10)), (2.88, 0.022, 0.10), rnd=rng.random())   # fascia
    for sx in (-1, 1):                                     # verge boards
        for sign in (-1, 1):
            R.box(roof_xf(sign, sx * 1.43, 0.575, -0.03), (0.024, 1.21, 0.10), rnd=rng.random())

    # counter, front planks, trim
    part('counter', (0.7, 0.45, 0.2)).box(T((0, -0.49, 1.0075)), (2.60, 0.58, 0.045), rnd=0.3)
    pl = part('pine', (0.55, 0.36, 0.17))
    plank_row(pl, -1.22, 1.22, -0.72, 0.026, 0.0, 0.985, 0.152, 0.006, rng)
    pl.box(T((0, -0.755, 0.955)), (2.56, 0.03, 0.06), rnd=0.6)
    pl.box(T((0, -0.74, 0.07)), (2.50, 0.04, 0.07), rnd=0.2)
    plank_row(pl, -1.26, 1.26, 0.495, 0.026, 0.0, 2.43, 0.15, 0.005, rng, top_var=0.004)
    # shelves + brackets
    S = part('shelf', (0.6, 0.4, 0.2))
    for zt in (1.50, 1.95):
        S.box(T((0, 0.34, zt - 0.015)), (2.34, 0.27, 0.03), rnd=rng.random())
        for bx in (-1.0, 0.0, 1.0):
            S.box(T((bx, 0.44, zt - 0.11)), (0.035, 0.06, 0.16), rnd=rng.random())
            S.box(T((bx, 0.32, zt - 0.045)), (0.035, 0.26, 0.03), rnd=rng.random())

    # pole
    ph = part('post', (0.45, 0.28, 0.14))
    ph.cyl((1.75, -0.75, 0.0), (1.75, -0.75, 3.0), 0.055, 0.048, seg=10, caps=False, rnd=0.35)
    ph.box(T((1.75, -0.75, 3.025)), (0.15, 0.15, 0.05), rnd=0.5)

# ----------------------------------------------------------------------------
# goods
# ----------------------------------------------------------------------------
def gift(pos, size, paper, rib, rotz, rng, bow=True):
    w, d, h = size
    pos = Vector(pos)
    flat_p = {'gift_red_stripe': (0.8, 0.1, 0.1), 'gift_green_dots': (0.1, 0.5, 0.2), 'gift_cream_plain': (0.9, 0.85, 0.7),
              'gift_kraft_dots': (0.6, 0.42, 0.25), 'gift_navy_stripe': (0.1, 0.15, 0.45), 'gift_red_dots': (0.75, 0.1, 0.1)}[paper]
    flat_r = {'rib_red': (0.85, 0.05, 0.05), 'rib_gold': (0.9, 0.7, 0.2), 'rib_white': (0.95, 0.95, 0.95), 'rib_green': (0.1, 0.5, 0.2)}[rib]
    xf = T(pos + Vector((0, 0, h / 2))) @ Rz(rotz)
    part(paper, flat_p).box(xf, size, rnd=rng.random())
    rw = min(w, d) * 0.15
    rb = part(rib, flat_r, smooth=True)
    rb.box(xf, (rw, d + 0.004, h + 0.004), rnd=0.5)
    rb.box(xf, (w + 0.004, rw, h + 0.004), rnd=0.5)
    if bow:
        base = T(pos + Vector((0, 0, h))) @ Rz(rotz)
        sz = min(w, d)
        for s in (-1, 1):
            c = base @ Vector((s * sz * 0.17, 0.0, sz * 0.10))
            rot = Matrix.Rotation(rotz, 3, 'Z') @ Euler((0, s * 0.55, 0)).to_matrix()
            rb.sphere(c, sz * 0.19, sz * 0.055, sz * 0.12, seg=10, rings=6, rot=rot, rnd=0.5)
        rb.sphere(base @ Vector((0, 0, sz * 0.06)), sz * 0.055, seg=8, rings=5, rnd=0.5)
        for s in (-1, 1):
            c = base @ Vector((s * sz * 0.07, -0.0, sz * 0.012))
            rot = Matrix.Rotation(rotz, 3, 'Z') @ Euler((0, 0, s * 0.35)).to_matrix()
            rb.box(T(c) @ rot.to_4x4(), (sz * 0.07, sz * 0.38, 0.004), rnd=0.5)

def jar(pos, jam_key, ging_key, rng, scale=1.0, rotz=0.0):
    xf = T(pos) @ Rz(rotz) @ Matrix.Diagonal((scale, scale, scale, 1))
    gl = [(0, 0), (0.030, 0), (0.036, 0.005), (0.037, 0.03), (0.037, 0.078), (0.033, 0.088), (0.031, 0.096), (0.0, 0.096)]
    part('glass', (0.7, 0.85, 0.9), smooth=True).lathe(gl, 16, xf)
    jm = [(0, 0.004), (0.0325, 0.004), (0.0355, 0.010), (0.0355, 0.072), (0.032, 0.080), (0, 0.082)]
    jf = {'jam_red': (0.5, 0.05, 0.08), 'jam_plum': (0.25, 0.05, 0.2), 'jam_amber': (0.8, 0.4, 0.05)}[jam_key]
    part(jam_key, jf, smooth=True).lathe(jm, 16, xf)
    ff = {'ging_red': (0.85, 0.2, 0.2), 'ging_green': (0.2, 0.55, 0.3), 'ging_blue': (0.25, 0.35, 0.7)}[ging_key]
    lid = [(0, 0.102), (0.030, 0.1015), (0.043, 0.097), (0.0505, 0.087), (0.0535, 0.073)]
    part(ging_key, ff, smooth=True).lathe(lid, 16, xf)
    part('twine', (0.55, 0.42, 0.25), smooth=True).lathe([(0.0545, 0.0745), (0.0545, 0.0815)], 16, xf)

def mug(pos, key, rng, rotz=0.0, scale=1.0):
    flat = {'mug_red': (0.8, 0.1, 0.1), 'mug_green': (0.1, 0.5, 0.2), 'mug_white': (0.95, 0.95, 0.9)}[key]
    xf = T(pos) @ Rz(rotz) @ Matrix.Diagonal((scale, scale, scale, 1))
    prof = [(0, 0), (0.030, 0), (0.036, 0.005), (0.038, 0.03), (0.038, 0.080), (0.0365, 0.085), (0.0335, 0.085), (0.0345, 0.080),
            (0.0345, 0.012), (0, 0.012)]
    mb = part(key, flat, smooth=True)
    mb.lathe(prof, 18, xf)
    arc = [(0.0372 + 0.032 * math.cos(a), 0.0, 0.046 + 0.030 * math.sin(a)) for a in [math.radians(v) for v in range(-80, 81, 10)]]
    mb.tube(arc, 0.0062, 6, xf=xf)

def heart_outline(n=56):
    pts = []
    for i in range(n):
        t = 2 * math.pi * i / n
        x = 16 * math.sin(t) ** 3
        y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        pts.append((x / 34.0, (y + 3.0) / 34.0))
    pts.reverse()                              # ccw
    return pts

def gingerbread_heart(pos, rotz, size=0.10, cord=0.12):
    pos = Vector(pos)
    xf = T(pos) @ Rz(rotz) @ Matrix.Rotation(math.radians(90), 4, 'X') @ Matrix.Diagonal((size, size, size, 1))
    o = heart_outline()
    th = 0.075
    r0 = [(x, y, 0.0) for x, y in o]
    r1 = [(x, y, th) for x, y in o]
    r2 = [(x * 0.88, y * 0.88, th + 0.03) for x, y in o]
    part('ginger', (0.5, 0.3, 0.12), smooth=True).skin([r0, r1, r2], top=(0, 0, th + 0.04), bottom=(0, 0, 0), xf=xf)
    ia = [(x * 0.74, y * 0.74, th + 0.0305) for x, y in o]
    ib = [(x * 0.80, y * 0.80, th + 0.0305) for x, y in o]
    ib = [(x * 0.80, y * 0.80, th + 0.0305) for x, y in o]
    part('icing', (0.95, 0.95, 0.9), smooth=True).strip(ia, ib, xf=xf)
    # two icing dots
    for dx in (-0.14, 0.14):
        part('icing', (0.95, 0.95, 0.9), smooth=True).sphere(xf @ Vector((dx, 0.12, th + 0.034)), 0.0035, 0.0035, 0.002, seg=6, rings=4)
    # cord up to the roof
    top = xf @ Vector((0, 0.18, th * 0.5))
    part('twine', (0.55, 0.42, 0.25)).tube([top, top + Vector((0, 0, cord))], 0.0012, 4)

def lantern(c, rng, scale=1.0):
    c = Vector(c)
    xf = T(c) @ Matrix.Diagonal((scale, scale, scale, 1))
    M = part('metal', (0.1, 0.1, 0.1), smooth=True)
    base = [(0, -0.075), (0.047, -0.075), (0.047, -0.062), (0.041, -0.056)]
    M.lathe(base, 6, xf)
    top = [(0.047, 0.062), (0.052, 0.066), (0.018, 0.098), (0.012, 0.102), (0.0, 0.102)]
    M.lathe(top, 6, xf)
    for k in range(6):
        a = 2 * math.pi * (k + 0.5) / 6
        p0 = xf @ Vector((0.044 * math.cos(a), 0.044 * math.sin(a), -0.060))
        p1 = xf @ Vector((0.044 * math.cos(a), 0.044 * math.sin(a), 0.064))
        M.cyl(p0, p1, 0.0028, 0.0028, seg=5, caps=False)
    ring_c = xf @ Vector((0, 0, 0.125))
    M.tube([ring_c + Vector((0.012 * math.cos(a), 0, 0.012 * math.sin(a))) for a in [i * 0.5 for i in range(14)]], 0.0016, 4)
    part('lantern_glass', (0.8, 0.85, 0.8), smooth=True).lathe([(0.0405, -0.058), (0.0425, 0.0), (0.0405, 0.062)], 12, xf)
    part('flame_g6', (1.0, 0.8, 0.4), smooth=True).sphere(c + Vector((0, 0, -0.012)) * scale, 0.0105 * scale, 0.0105 * scale, 0.018 * scale, seg=8, rings=6)
    # chain up to the roof beam
    part('metal', (0.1, 0.1, 0.1)).tube([c + Vector((0, 0, 0.13 * scale)), Vector((c.x, c.y, RIDGE_Z - abs(c.y) * 0.684 - 0.095))], 0.0022, 4)

def build_goods():
    rng = RNG('goods')
    z0 = 1.03
    # ---- counter ----
    gift((-1.04, -0.50, z0), (0.20, 0.20, 0.15), 'gift_red_stripe', 'rib_gold', 0.14, rng)
    gift((-1.04, -0.50, z0 + 0.15), (0.12, 0.12, 0.10), 'gift_cream_plain', 'rib_red', 0.45, rng)
    gift((-0.76, -0.44, z0), (0.15, 0.15, 0.20), 'gift_green_dots', 'rib_red', -0.18, rng)
    gift((-0.62, -0.66, z0), (0.13, 0.11, 0.10), 'gift_navy_stripe', 'rib_gold', 0.30, rng)
    gift((0.98, -0.52, z0), (0.19, 0.19, 0.13), 'gift_kraft_dots', 'rib_red', -0.12, rng)
    gift((1.12, -0.34, z0), (0.14, 0.14, 0.17), 'gift_red_dots', 'rib_white', 0.4, rng)
    gift((0.80, -0.30, z0), (0.12, 0.16, 0.09), 'gift_cream_plain', 'rib_green', -0.3, rng)
    jam = ['jam_red', 'jam_plum', 'jam_amber', 'jam_red', 'jam_plum', 'jam_amber']
    gg = ['ging_red', 'ging_green', 'ging_blue', 'ging_green', 'ging_red', 'ging_blue']
    jp = [(-0.34, -0.40), (-0.22, -0.55), (-0.10, -0.40), (0.02, -0.55), (0.14, -0.40), (0.26, -0.55)]
    for (x, y), j_, g_ in zip(jp, jam, gg):
        jar((x, y, z0), j_, g_, rng, rotz=rng.uniform(0, 6))
    mug((0.52, -0.46, z0), 'mug_red', rng, 0.5)
    mug((0.64, -0.62, z0), 'mug_green', rng, 2.4)
    mug((0.76, -0.42, z0), 'mug_white', rng, -0.7)
    mug((0.60, -0.34, z0), 'mug_white', rng, 1.2)
    # ---- shelf 1 (z=1.50) ----
    zs = 1.50
    gift((-1.00, 0.34, zs), (0.20, 0.18, 0.16), 'gift_navy_stripe', 'rib_red', 0.1, rng)
    gift((-0.70, 0.36, zs), (0.14, 0.14, 0.12), 'gift_red_dots', 'rib_gold', -0.25, rng)
    for i, (x, j_, g_) in enumerate(zip((-0.35, -0.22, -0.09, 0.04), jam[:4], gg[:4])):
        jar((x, 0.34, zs), j_, g_, rng, scale=0.95, rotz=rng.uniform(0, 6))
    mug((0.30, 0.30, zs), 'mug_green', rng, 3.0)
    mug((0.44, 0.38, zs), 'mug_red', rng, 0.9)
    mug((0.58, 0.30, zs), 'mug_white', rng, -1.1)
    gift((0.92, 0.35, zs), (0.20, 0.20, 0.14), 'gift_green_dots', 'rib_gold', 0.2, rng)
    # ---- shelf 2 (z=1.95) ----
    zs = 1.95
    gift((-0.95, 0.33, zs), (0.18, 0.18, 0.18), 'gift_red_stripe', 'rib_white', -0.2, rng)
    gift((-0.62, 0.34, zs), (0.13, 0.13, 0.12), 'gift_kraft_dots', 'rib_red', 0.3, rng)
    mug((-0.28, 0.30, zs), 'mug_red', rng, 1.0)
    mug((-0.14, 0.38, zs), 'mug_white', rng, 2.0)
    for x, j_, g_ in zip((0.12, 0.25, 0.38), jam[3:], gg[3:]):
        jar((x, 0.34, zs), j_, g_, rng, scale=0.95, rotz=rng.uniform(0, 6))
    gift((0.75, 0.35, zs), (0.16, 0.16, 0.20), 'gift_cream_plain', 'rib_red', -0.1, rng)
    gift((1.00, 0.33, zs), (0.14, 0.14, 0.10), 'gift_navy_stripe', 'rib_gold', 0.4, rng)
    # gingerbread hearts under the eave
    for x, z, a in ((-1.00, 1.95, 0.12), (-0.50, 1.88, -0.10), (0.02, 1.93, 0.08), (0.52, 1.87, -0.14), (1.02, 1.94, 0.10)):
        gingerbread_heart((x, -0.86, z), a, size=0.105 if abs(x) < 0.8 else 0.095, cord=2.07 - z - 0.04)
    # lanterns
    for x, y, z, s in ((-0.78, -0.22, 1.86, 1.0), (0.10, -0.10, 1.80, 1.1), (0.86, -0.25, 1.88, 1.0)):
        lantern((x, y, z), rng, s)

# ----------------------------------------------------------------------------
# all strings, garlands
# ----------------------------------------------------------------------------
def build_lights_and_garlands():
    rng = RNG('garlands')
    eave_group = lambda p: 3 if p.x < 0 else 4
    # eave bulbs (4 spans between hooks)
    hooks = [-1.42, -0.71, 0.0, 0.71, 1.42]
    y_b = -1.045
    for a, b in zip(hooks[:-1], hooks[1:]):
        pts = catenary((a, y_b, 2.185), (b, y_b, 2.185), 0.075, 32)
        bulb_string(pts, 0.21, eave_group, 0.5)
    for hx in hooks:
        part('metal', (0.2, 0.2, 0.2)).cyl((hx, -0.975, 2.19), (hx, y_b, 2.185), 0.0035, 0.0035, seg=5, caps=False)

    # eave garland: swags along the fascia, offset half a span from the bulbs
    ghooks = [-1.42, -1.065, -0.355, 0.355, 1.065, 1.42]
    for a, b in zip(ghooks[:-1], ghooks[1:]):
        path = catenary((a, -0.99, 2.00), (b, -0.99, 2.00), 0.10 * (b - a) / 0.71, 24)
        garland(path, eave_group, rng, radius=0.048, density=170, facing=Vector((0, -1, 0.1)), n_baubles=2, fairy=0.10)
    # front opening: swags between the posts under the plate
    for a, b in ((-1.20, -0.40), (-0.40, 0.40), (0.40, 1.20)):
        path = catenary((a, -0.625, 2.00), (b, -0.625, 2.00), 0.13, 24)
        garland(path, eave_group, rng, radius=0.05, density=170, facing=Vector((0, -1, 0)), n_baubles=2, fairy=0.10)
    # helices down the two front posts
    for sx in (-1, 1):
        pts = []
        for i in range(60):
            t = i / 59
            ang = t * 2 * math.pi * 2.5 * sx
            z = 1.98 - t * 0.88
            pts.append(Vector((sx * 1.20 + 0.075 * math.cos(ang), -0.55 + 0.075 * math.sin(ang) - 0.0, z)))
        garland(pts, eave_group, rng, radius=0.042, density=160, facing=Vector((0, -1, 0)), n_baubles=2, fairy=0.10)

    # string from the roof corner to the pole and on out of frame
    A = Vector((1.42, -1.045, 2.185)); Bp = Vector((1.75, -0.75, 2.93))
    pts = catenary(A, Bp, 0.10, 40)
    bulb_string(pts, 0.19, lambda p: 5, 0.5)
    C = Vector((7.5, 0.6, 2.75))
    mid = Vector((4.4, -0.2, 2.9))
    pts = catenary(Bp, mid, 0.32, 40) + catenary(mid, C, 0.30, 40)[1:]
    bulb_string(pts, 0.19, lambda p: 5, 0.5)
    part('metal', (0.2, 0.2, 0.2)).cyl((1.75, -0.75, 2.90), Bp, 0.006, 0.006, seg=5, caps=False)

    # swag of fairy lights under the counter edge
    pts = catenary((-0.62, -0.80, 0.955), (0.62, -0.80, 0.955), 0.085, 40)
    fairy_string(pts, 0.085, lambda p: 6, 0.0075)

    # far strings: two poles behind the plaza, bulbs between them
    for px, py in ((-3.2, 5.3), (9.0, 6.4)):
        part('post', (0.45, 0.28, 0.14)).cyl((px, py, 0.0), (px, py, 3.4), 0.07, 0.06, seg=8, caps=True, rnd=0.7)
    pts = catenary((-3.2, 5.3, 3.35), (9.0, 6.4, 3.35), 1.05, 90)
    bulb_string(pts, 0.55, lambda p: 1, 0.5)

def build_tree():
    """small fir in a planter at (-1.8,-1.0), fairy lights"""
    rng = RNG('hero_tree')
    px, py = -1.8, -1.0
    # planter: slatted tub
    mb = part('planter', (0.4, 0.25, 0.12))
    for i in range(14):
        a = 2 * math.pi * i / 14
        r = 0.27
        xf = T((px + r * math.cos(a), py + r * math.sin(a), 0.17)) @ Matrix.Rotation(a, 4, 'Z')
        mb.box(xf, (0.025, 0.12, 0.34), rnd=rng.random())
    for z in (0.08, 0.27):
        mb.tube([(px + 0.285 * math.cos(2 * math.pi * i / 24), py + 0.285 * math.sin(2 * math.pi * i / 24), z) for i in range(25)], 0.012, 5)
    part('core', (0.15, 0.1, 0.05)).lathe([(0.26, 0.30), (0, 0.30)], 16, T((px, py, 0)))
    # the tree itself
    H, Rr = 1.5, 0.46
    geo = tree_geo(RNG('hero_tree_shape'), H, Rr, tiers=15, seg=22, droop=0.22, jag=0.30, snow=(STAGE >= 5), detail=True)
    me = geo_to_mesh('hero_tree', geo['needle'], [('needle', (0.1, 0.4, 0.15)), ('trunk', (0.3, 0.2, 0.1))])
    ob = bpy.data.objects.new('hero_tree', me); sc.collection.objects.link(ob)
    ob.location = (px, py, 0.31)
    if STAGE >= 5:
        me2 = geo_to_mesh('hero_tree_snow', geo['snow'], [('snow_lite', (0.95, 0.95, 1.0))])
        ob2 = bpy.data.objects.new('hero_tree_snow', me2); sc.collection.objects.link(ob2)
        ob2.location = (px, py, 0.31)
    # fairy lights spiralling up
    pts = []
    n = 90
    for i in range(n + 1):
        t = i / n
        z = 0.31 + 0.26 + t * (H * 0.80)
        rad = (Rr * (1 - (z - 0.31) / (H * 1.02)) ** 1.0) * 0.9 + 0.035
        ang = t * 2 * math.pi * 5.0
        pts.append(Vector((px + rad * math.cos(ang), py + rad * math.sin(ang), z)))
    fairy_string(pts, 0.075, lambda p: 2, 0.0085)
    # a few baubles
    for i, key in enumerate(('bauble_red', 'bauble_gold', 'bauble_red', 'bauble_gold', 'bauble_red', 'bauble_gold')):
        t = (i + 0.5) / 6
        z = 0.31 + 0.3 + t * H * 0.7
        rad = Rr * (1 - (z - 0.31) / (H * 1.02)) * 0.85 + 0.03
        ang = 1.2 + i * 2.3
        part(key, (0.8, 0.1, 0.1) if 'red' in key else (0.9, 0.7, 0.2), smooth=True).sphere(
            (px + rad * math.cos(ang), py + rad * math.sin(ang), z), 0.024, seg=10, rings=7)
    # a little star on top
    st = [(0.0, 0.0)]
    pts5 = []
    for i in range(10):
        a = math.pi / 2 + i * math.pi / 5
        r = 0.045 if i % 2 == 0 else 0.019
        pts5.append((r * math.cos(a), r * math.sin(a), 0.0))
    xf = T((px, py + 0.0, 0.31 + H * 1.0)) @ Matrix.Rotation(math.radians(90), 4, 'X')
    part('fairy_g2', (1.0, 0.8, 0.4)).skin([pts5, [(x * 0.9, y * 0.9, 0.012) for x, y, _ in pts5]], top=(0, 0, 0.016), bottom=(0, 0, -0.004), xf=xf)

# ----------------------------------------------------------------------------
# trees (needle tiers) - used by the forest and the hero tree
# ----------------------------------------------------------------------------
def tree_geo(rng, H, R, tiers, seg, droop=0.12, jag=0.15, snow=False, detail=False):
    nv = []; nf = []; nm = []        # needles + trunk
    sv = []; sf = []
    def addv(lst, p):
        lst.append(p); return len(lst) - 1
    # trunk (slot 1)
    tr = 7
    z0, z1 = -0.35, H * 0.30
    r0, r1 = R * 0.075, R * 0.03
    b0 = [addv(nv, (r0 * math.cos(2 * math.pi * i / tr), r0 * math.sin(2 * math.pi * i / tr), z0)) for i in range(tr)]
    b1 = [addv(nv, (r1 * math.cos(2 * math.pi * i / tr), r1 * math.sin(2 * math.pi * i / tr), z1)) for i in range(tr)]
    for i in range(tr):
        j = (i + 1) % tr
        nf.append((b0[i], b0[j], b1[j], b1[i])); nm.append(1)
    zfirst = H * 0.12
    span = H * 0.80 - zfirst
    for k in range(tiers):
        f = k / max(tiers - 1, 1)
        zb = zfirst + span * f ** 0.9
        r = R * (1.0 - f * 0.88) * rng.uniform(0.88, 1.12)
        hk = (span / tiers) * 2.6 * (1.0 - 0.3 * f)
        zt = zb + hk
        ring = []
        for i in range(seg):
            a = 2 * math.pi * i / seg + rng.uniform(-0.10, 0.10)
            if i % 2 == 0:       # branch tip: long, drooping
                rr = r * (1.0 + jag * rng.uniform(0.2, 1.0)); dz = -droop * r * rng.uniform(0.7, 1.3)
            else:                # valley between branches: short, higher
                rr = r * rng.uniform(0.60, 0.74); dz = droop * r * 0.15
            ring.append((rr * math.cos(a), rr * math.sin(a), zb + dz))
        ap = addv(nv, (0.0, 0.0, zt)); un = addv(nv, (0.0, 0.0, zb + 0.45 * hk))
        ri = [addv(nv, p) for p in ring]
        for i in range(seg):
            j = (i + 1) % seg
            nf.append((ri[i], ri[j], ap)); nm.append(0)
            nf.append((ri[j], ri[i], un)); nm.append(0)
        if snow and rng.random() < 0.9:
            # thin, broken snow clinging to the upper side of the branches
            lift = 0.006 + 0.006 * R
            sp = addv(sv, (0.0, 0.0, zt + lift * 1.2))
            cover = rng.uniform(0.28, 0.62)
            sr = []
            for i in range(seg):
                fr = cover * (rng.uniform(0.55, 1.15) if i % 2 == 0 else rng.uniform(0.7, 1.3))
                p = ring[i]
                q = (p[0] * fr, p[1] * fr, zt + (p[2] - zt) * fr + lift)
                sr.append(addv(sv, q))
            for i in range(seg):
                j = (i + 1) % seg
                sf.append((sr[i], sr[j], sp))
    return {'needle': (nv, nf, nm), 'snow': (sv, sf, [0] * len(sf))}

def geo_to_mesh(name, geo, mats):
    v, f, m = geo
    me = bpy.data.meshes.new(name)
    me.from_pydata(v, [], f); me.update()
    for p, mi in zip(me.polygons, m):
        p.material_index = mi
        p.use_smooth = False
    multi_material(me, mats)
    return me

TREE_VARIANTS = [   # H, R, tiers, seg
    (8.0, 1.8, 12, 18), (6.6, 2.3, 10, 18), (10.0, 2.0, 14, 18), (7.4, 2.5, 9, 20)]

def terrain_z(x, y):
    u = y - 3.0
    if u <= 0:
        return 0.0
    base = 0.52 * u * u / (u + 1.2)
    k = smoothstep(3.0, 7.0, y)
    return base + k * (0.35 * math.sin(0.31 * x + 0.8) * math.sin(0.23 * y) + 0.2 * math.sin(0.9 * x - 0.5 * y))

def forest_positions(n):
    rng = RNG('forest')
    out = []
    tries = 0
    while len(out) < n and tries < n * 80:
        tries += 1
        u = rng.uniform(-1.18, 1.18); v = rng.uniform(-0.26, 0.56)
        d = (_fwd + _right * (u * _TANX) + _up * (v * _TANY)).normalized()
        if d.z < 0:
            tg = (CAM.z) / (-d.z)
            if CAM.y + d.y * tg < 3.6:
                continue
        t = 3.0; prev = 3.0; hit = None
        while t < 160:
            p = CAM + d * t
            if p.z <= terrain_z(p.x, p.y):
                lo, hi = prev, t
                for _ in range(12):
                    mid = (lo + hi) / 2
                    q = CAM + d * mid
                    if q.z <= terrain_z(q.x, q.y):
                        hi = mid
                    else:
                        lo = mid
                hit = CAM + d * hi
                break
            prev = t; t += 0.6
        if hit is None or hit.y < 3.6 or hit.y > 52:
            continue
        var = rng.randrange(len(TREE_VARIANTS))
        H = TREE_VARIANTS[var][0]
        s = rng.uniform(0.75, 1.3)
        # keep the tree tops inside the forest band (top fifth of the frame)
        while s > 0.4:
            pj = project((hit.x, hit.y, hit.z + H * s))
            if pj is None or pj[1] <= 0.64:
                break
            s *= 0.93
        if s <= 0.4:
            continue
        out.append((hit.x, hit.y, hit.z - 0.25, s, rng.uniform(0, 2 * math.pi), var, rng.uniform(-0.04, 0.04), rng.uniform(-0.04, 0.04)))
    out.sort(key=lambda o: -o[1])
    return out

def build_forest():
    pos = forest_positions(360)
    meshes = []; snows = []
    for k, (H, R, tiers, seg) in enumerate(TREE_VARIANTS):
        g = tree_geo(RNG('tree%d' % k), H, R, tiers, seg, droop=0.30, jag=0.35, snow=(STAGE >= 5))
        meshes.append(geo_to_mesh('fir%d' % k, g['needle'], [('needle_f', (0.1, 0.35, 0.2)), ('trunk', (0.3, 0.2, 0.1))]))
        if STAGE >= 5:
            snows.append(geo_to_mesh('fir%d_snow' % k, g['snow'], [('snow_lite', (0.95, 0.95, 1.0))]))
    coll = bpy.data.collections.new('forest'); sc.collection.children.link(coll)
    for i, (x, y, z, s, rot, var, tx, ty) in enumerate(pos):
        ob = bpy.data.objects.new('fir_%d' % i, meshes[var])
        ob.location = (x, y, z); ob.rotation_euler = (tx, ty, rot); ob.scale = (s * 1.0, s * 1.0, s)
        coll.objects.link(ob)
        if STAGE >= 5:
            ob2 = bpy.data.objects.new('firs_%d' % i, snows[var])
            ob2.location = ob.location; ob2.rotation_euler = ob.rotation_euler; ob2.scale = ob.scale
            coll.objects.link(ob2)
    print('[stall] forest trees:', len(pos))
    return pos

# ----------------------------------------------------------------------------
# ground: terrain, cobbles, snow sheet
# ----------------------------------------------------------------------------
GRID_X0, GRID_Y0, CELL = -40.5, -10.5, 1.5

def build_terrain():
    nx = int((80.0 - GRID_X0) / CELL) + 1; ny = int((75.0 - GRID_Y0) / CELL) + 1
    xs = GRID_X0 + np.arange(nx) * CELL; ys = GRID_Y0 + np.arange(ny) * CELL
    X, Y = np.meshgrid(xs, ys)
    Z = np.vectorize(terrain_z)(X, Y)
    V = np.stack([X, Y, Z], -1).reshape(-1, 3)
    F = []; mi = []
    x0, x1, y0, y1 = PLAZA
    for i in range(ny - 1):
        for j in range(nx - 1):
            a = i * nx + j
            F.append((a, a + 1, a + nx + 1, a + nx))
            cx = xs[j] + CELL / 2; cy = ys[i] + CELL / 2
            mi.append(0 if (x0 < cx < x1 and y0 < cy < y1) else 1)
    me = bpy.data.meshes.new('terrain')
    me.from_pydata(V.tolist(), [], F); me.update()
    for p, m in zip(me.polygons, mi):
        p.material_index = m; p.use_smooth = True
    multi_material(me, [('mortar', (0.32, 0.29, 0.27)), ('earth', (0.2, 0.3, 0.2))])
    ob = bpy.data.objects.new('terrain', me); sc.collection.objects.link(ob)
    return ob

def drift(x, y):
    """slow large-scale variation of the snow depth (numpy, shared by sheet and terrain snow)"""
    a = np.sin(0.43 * x + 1.7 * np.sin(0.19 * y) + 0.6)
    b = np.sin(0.31 * y + 1.3 * np.sin(0.23 * x) + 2.0)
    return np.clip(0.5 + 0.35 * a + 0.25 * b, 0, 1)

def outer_snow_h(x, y):
    return SNOW_Z + 0.012 * drift(x, y)

# the trodden patch: a union of a few footprints, with a ragged, noisy border
PATCH_ELL = [(-0.55, -1.72, 0.74, 0.46, 12), (0.02, -1.50, 0.46, 0.32, -22), (-1.05, -1.42, 0.36, 0.28, 35), (-0.40, -2.05, 0.42, 0.20, 5)]
PATCH_BOX = (-2.0, 0.7, -2.7, -0.9)
_prng = RNG('patch')
PATCH_BLOBS = []
for _i in range(16):
    _e = PATCH_ELL[_prng.randrange(len(PATCH_ELL))]
    _a = _prng.uniform(0, 2 * math.pi); _r = _prng.uniform(0.0, 0.85)
    PATCH_BLOBS.append((_e[0] + math.cos(_a) * _r * _e[2], _e[1] + math.sin(_a) * _r * _e[3],
                        _prng.uniform(0.04, 0.12), _prng.uniform(0.7, 1.3)))

def patch_f(x, y):
    f = -9.0
    for (cx, cy, a, b, rot) in PATCH_ELL:
        r = math.radians(rot); c = math.cos(r); s_ = math.sin(r)
        dx = x - cx; dy = y - cy
        u = (dx * c + dy * s_) / a; v = (-dx * s_ + dy * c) / b
        f = max(f, 1.0 - (u * u + v * v))
    f += 0.34 * noise.noise(Vector((x * 1.5, y * 1.5, 3.1)))
    f += 0.16 * noise.noise(Vector((x * 5.0, y * 5.0, 7.7)))
    f += 0.09 * noise.noise(Vector((x * 15.0, y * 15.0, 1.3)))
    f += 0.04 * noise.noise(Vector((x * 40.0, y * 40.0, 4.1)))
    for bx, by, sg, amp in PATCH_BLOBS:
        f -= amp * math.exp(-((x - bx) ** 2 + (y - by) ** 2) / (2 * sg * sg))
    return f

def patch_t(x, y):
    if not (PATCH_BOX[0] < x < PATCH_BOX[1] and PATCH_BOX[2] < y < PATCH_BOX[3]):
        return 0.0
    return smoothstep(0.0, 0.34, patch_f(x, y))

def box_blur(a, r):
    k = 2 * r + 1
    pad = np.pad(a, r, mode='edge')
    c = np.cumsum(pad, axis=0, dtype=np.float64)
    c = np.vstack([np.zeros((1, c.shape[1])), c])
    a1 = (c[k:] - c[:-k]) / k
    c = np.cumsum(a1, axis=1)
    c = np.hstack([np.zeros((c.shape[0], 1)), c])
    return (c[:, k:] - c[:, :-k]) / k

STONES = {}
def build_cobbles():
    rng = np.random.default_rng(SEED + 1)
    s = 0.12
    x0, x1, y0, y1 = PLAZA
    nx = int((x1 - x0) / s); ny = int((y1 - y0) / s)
    ii, jj = np.meshgrid(np.arange(nx), np.arange(ny))
    cx = (x0 + (ii + 0.5) * s + rng.uniform(-0.016, 0.016, ii.shape)).ravel()
    cy = (y0 + (jj + 0.5) * s + rng.uniform(-0.016, 0.016, ii.shape)).ravel()
    S = len(cx)
    rx = rng.uniform(0.042, 0.056, S); ry = rng.uniform(0.042, 0.056, S); phi = rng.uniform(0, np.pi, S)
    h = rng.uniform(0.016, 0.032, S)
    N = 10
    ang = 2 * np.pi * np.arange(N)[None, :] / N + rng.uniform(-0.15, 0.15, (S, N))
    rmul = rng.uniform(0.86, 1.10, (S, N))
    ex = np.cos(ang) * rmul * rx[:, None]; ey = np.sin(ang) * rmul * ry[:, None]
    c_ = np.cos(phi)[:, None]; s_ = np.sin(phi)[:, None]
    gx = ex * c_ - ey * s_; gy = ex * s_ + ey * c_
    scales = [1.0, 0.98, 0.92, 0.72]; zf = [-0.15, 0.55, 0.90, 0.985]
    V = np.zeros((S, 4 * N + 1, 3))
    for r in range(4):
        V[:, r * N:(r + 1) * N, 0] = cx[:, None] + gx * scales[r]
        V[:, r * N:(r + 1) * N, 1] = cy[:, None] + gy * scales[r]
        V[:, r * N:(r + 1) * N, 2] = zf[r] * h[:, None] + rng.uniform(-0.0015, 0.0015, (S, N))
    V[:, 4 * N, 0] = cx; V[:, 4 * N, 1] = cy; V[:, 4 * N, 2] = h
    K = np.arange(N)
    quads = []
    for r in range(3):
        a = r * N + K; b = r * N + (K + 1) % N; c = (r + 1) * N + (K + 1) % N; d = (r + 1) * N + K
        quads.append(np.stack([a, b, c, d], -1))
    quads = np.concatenate(quads, 0)                              # (3N,4)
    tris = np.stack([3 * N + K, 3 * N + (K + 1) % N, np.full(N, 4 * N)], -1)   # (N,3)
    off = (np.arange(S) * (4 * N + 1))[:, None, None]
    Fq = (quads[None] + off).reshape(-1, 4); Ft = (tris[None] + off).reshape(-1, 3)
    F = Fq.tolist() + Ft.tolist()
    rnd = np.repeat(rng.random(S)[:, None], 4 * N + 1, axis=1)
    # trodden patch attribute (only stones near the patch need the noisy field)
    patch = np.zeros((S, 4 * N + 1))
    if STAGE >= 5:
        near = np.where((cx > PATCH_BOX[0]) & (cx < PATCH_BOX[1]) & (cy > PATCH_BOX[2]) & (cy < PATCH_BOX[3]))[0]
        for si in near:
            for vi in range(4 * N + 1):
                patch[si, vi] = patch_t(V[si, vi, 0], V[si, vi, 1])
    STONES.update(cx=cx, cy=cy, rx=rx, ry=ry, phi=phi, h=h)
    mesh_from_arrays('cobbles', V.reshape(-1, 3), F, 'cobble', (0.6, 0.6, 0.65), smooth=True,
                     attrs={'rnd': rnd.ravel(), 'patch': patch.ravel()})

def closed_grid(Pt, Pb, up):
    ny, nx, _ = Pt.shape
    V = np.concatenate([Pt.reshape(-1, 3), Pb.reshape(-1, 3)], 0)
    Nn = ny * nx
    idx = lambda i, j: i * nx + j
    I, J = np.meshgrid(np.arange(ny - 1), np.arange(nx - 1), indexing='ij')
    a = idx(I, J).ravel(); b = idx(I, J + 1).ravel(); c = idx(I + 1, J + 1).ravel(); d = idx(I + 1, J).ravel()
    top = np.stack([a, b, c, d], -1)
    bot = np.stack([a + Nn, d + Nn, c + Nn, b + Nn], -1)
    j = np.arange(nx - 1)
    s_ = np.stack([idx(0, j), idx(0, j) + Nn, idx(0, j + 1) + Nn, idx(0, j + 1)], -1)
    n_ = np.stack([idx(ny - 1, j + 1), idx(ny - 1, j + 1) + Nn, idx(ny - 1, j) + Nn, idx(ny - 1, j)], -1)
    i = np.arange(ny - 1)
    w_ = np.stack([idx(i + 1, 0), idx(i + 1, 0) + Nn, idx(i, 0) + Nn, idx(i, 0)], -1)
    e_ = np.stack([idx(i, nx - 1), idx(i, nx - 1) + Nn, idx(i + 1, nx - 1) + Nn, idx(i + 1, nx - 1)], -1)
    F = np.concatenate([top, bot, s_, n_, w_, e_], 0)
    # orient: nominal normal of the first top quad must agree with 'up'
    q = F[0]
    nrm = np.cross(V[q[1]] - V[q[0]], V[q[3]] - V[q[0]])
    if np.dot(nrm, up) < 0:
        F = F[:, ::-1]
    return V, F.tolist()

def build_snow_sheet():
    """thin sheet over the cobbles; stays >= 1 cm above every stone, except in the trodden patch"""
    x0, x1, y0, y1 = PLAZA
    res = 0.03
    nx = int(round((x1 - x0) / res)) + 1; ny = int(round((y1 - y0) / res)) + 1
    xs = x0 + np.arange(nx) * res; ys = y0 + np.arange(ny) * res
    X, Y = np.meshgrid(xs, ys)
    # stone raster on the same grid
    R = np.zeros((ny, nx))
    st = STONES
    for dx in range(-3, 4):
        for dy in range(-3, 4):
            ix = np.round((st['cx'] - x0) / res).astype(int) + dx
            iy = np.round((st['cy'] - y0) / res).astype(int) + dy
            ok = (ix >= 0) & (ix < nx) & (iy >= 0) & (iy < ny)
            px = x0 + ix * res; py = y0 + iy * res
            ddx = px - st['cx']; ddy = py - st['cy']
            u = (ddx * np.cos(st['phi']) + ddy * np.sin(st['phi'])) / st['rx']
            v = (-ddx * np.sin(st['phi']) + ddy * np.cos(st['phi'])) / st['ry']
            d2 = u * u + v * v
            val = st['h'] * np.sqrt(np.clip(1 - d2, 0, 1)) ** 0.7
            np.maximum.at(R, (iy[ok], ix[ok]), val[ok])
    Fn = box_blur(R, 3) / 0.026
    Fn = np.clip(Fn, 0, 1)
    fine = SNOW_Z + 0.012 * Fn + 0.0012 * np.sin(X * 83.0 + Y * 41.0) * np.sin(Y * 67.0 - X * 29.0)
    fine = fine + 0.012 * drift(X, Y)
    e = np.minimum(np.minimum(X - x0, x1 - X), np.minimum(Y - y0, y1 - Y))
    tb = np.vectorize(lambda t: smoothstep(0.0, 0.35, t))(e)
    H = outer_snow_h(X, Y) * (1 - tb) + fine * tb
    # trodden patch: sheet sinks below the cobbles with a noisy, feathered border
    T_ = np.zeros_like(H)
    ix0 = max(0, int((PATCH_BOX[0] - x0) / res)); ix1 = min(nx, int((PATCH_BOX[1] - x0) / res) + 2)
    iy0 = max(0, int((PATCH_BOX[2] - y0) / res)); iy1 = min(ny, int((PATCH_BOX[3] - y0) / res) + 2)
    for iy in range(iy0, iy1):
        for ix in range(ix0, ix1):
            T_[iy, ix] = patch_t(xs[ix], ys[iy])
    H = H * (1 - T_) + (-0.030) * T_
    Pt = np.stack([X, Y, H], -1)
    Pb = np.stack([X, Y, np.full_like(H, -0.055)], -1)
    V, F = closed_grid(Pt, Pb, np.array([0, 0, 1.0]))
    print('[stall] snow sheet min clearance over stones (outside patch): %.4f m' %
          float(np.min((H - R)[T_ < 0.001])))
    return mesh_from_arrays('ground_snow', V, F, 'snow', (0.95, 0.97, 1.0), smooth=True)

def build_terrain_snow():
    nx = int((80.0 - GRID_X0) / CELL) + 1; ny = int((75.0 - GRID_Y0) / CELL) + 1
    xs = GRID_X0 + np.arange(nx) * CELL; ys = GRID_Y0 + np.arange(ny) * CELL
    X, Y = np.meshgrid(xs, ys)
    Z = np.vectorize(terrain_z)(X, Y) + outer_snow_h(X, Y)
    V = np.stack([X, Y, Z], -1).reshape(-1, 3)
    x0, x1, y0, y1 = PLAZA
    F = []
    for i in range(ny - 1):
        for j in range(nx - 1):
            cx = xs[j] + CELL / 2; cy = ys[i] + CELL / 2
            if x0 < cx < x1 and y0 < cy < y1:
                continue
            a = i * nx + j
            F.append((a, a + 1, a + nx + 1, a + nx))
    return mesh_from_arrays('terrain_snow', V, F, 'snow_lite', (0.95, 0.97, 1.0), smooth=True)

# ----------------------------------------------------------------------------
# fence
# ----------------------------------------------------------------------------
FENCE_A = Vector((0.60, -1.72)); FENCE_B = Vector((4.30, -0.40))

def build_fence():
    rng = RNG('fence')
    d = (FENCE_B - FENCE_A); L = d.length; dn = d.normalized()
    n_vec = Vector((dn.y, -dn.x))            # horizontal normal, towards the camera side
    if n_vec.dot(Vector((CAM.x, CAM.y)) - FENCE_A) < 0:
        n_vec = -n_vec
    ang = math.atan2(dn.y, dn.x)
    npost = int(L / 0.95) + 1
    sp = L / (npost - 1)
    P = part('whitewood', (0.9, 0.9, 0.9))
    cap_pts = []; rails = []
    for i in range(npost):
        c = FENCE_A + dn * (i * sp)
        P.box(T((c.x, c.y, 0.42)) @ Rz(ang), (0.08, 0.08, 0.84), rnd=rng.random())
        P.box(T((c.x, c.y, 0.855)) @ Rz(ang), (0.105, 0.105, 0.035), rnd=rng.random())
        cap_pts.append(Vector((c.x, c.y, 0.875)))
    for z in (0.36, 0.64):
        for i in range(npost - 1):
            a = FENCE_A + dn * (i * sp) + n_vec * 0.055
            b = FENCE_A + dn * ((i + 1) * sp) + n_vec * 0.055
            m = (a + b) / 2
            P.box(T((m.x, m.y, z)) @ Rz(ang), (sp - 0.07, 0.03, 0.05), rnd=rng.random())
            rails.append((a + dn * 0.035, b - dn * 0.035, z + 0.025))
    # fine string of small warm lights along the top rail
    for i in range(npost - 1):
        a = FENCE_A + dn * (i * sp) + n_vec * 0.075
        b = FENCE_A + dn * ((i + 1) * sp) + n_vec * 0.075
        pts = catenary((a.x, a.y, 0.80), (b.x, b.y, 0.80), 0.07, 24)
        fairy_string(pts, 0.095, lambda p: 1, 0.0075, 0.5)
    return {'caps': cap_pts, 'rails': rails}

# ----------------------------------------------------------------------------
# snow (stage 5)
# ----------------------------------------------------------------------------
def mb_grid(mb, rows, rnd=0.0):
    """rows: list of lists of points; quads between neighbouring rows, normal = across x along"""
    bm = mb.bm
    R = [[bm.verts.new(p) for p in row] for row in rows]
    faces = []
    for a, b in zip(R[:-1], R[1:]):
        for k in range(len(a) - 1):
            faces.append(bm.faces.new((a[k], a[k + 1], b[k + 1], b[k])))
    mb._uvs(faces)
    for row in R:
        for v in row:
            v[mb.rl] = rnd

def snow_strip(p0, p1, width, height, rng, per_m=70, gapfreq=2.6, key='snow_lite'):
    mb = part(key, (0.95, 0.97, 1.0), smooth=True)
    p0 = Vector(p0); p1 = Vector(p1)
    d = p1 - p0; L = d.length; dn = d / L
    side = dn.cross(Vector((0, 0, 1))).normalized()
    n = max(3, int(L * per_m)); m = 7
    ph = rng.uniform(0, 100)
    rows = []
    for i in range(n + 1):
        s = i / n
        g = noise.noise(Vector((s * L * gapfreq + ph, 0.3, 0.7))) * 0.5 + 0.55
        g2 = noise.noise(Vector((s * L * gapfreq * 3.1 + ph, 1.3, 2.7))) * 0.5 + 0.5
        amp = smoothstep(0.30, 0.62, g) * height * (0.65 + 0.7 * g2)
        amp *= smoothstep(0.0, 0.03, s) * smoothstep(0.0, 0.03, 1 - s)
        row = []
        for k in range(m):
            c = -1 + 2 * k / (m - 1)
            hh = amp * max(0.0, 1 - c * c) ** 0.45
            row.append(p0 + dn * (s * L) + side * (c * width / 2) + Vector((0, 0, hh)))
        rows.append(row)
    mb_grid(mb, rows)

def snow_dome(c, rx, rz, rng, key='snow_lite', seg=9):
    part(key, (0.95, 0.97, 1.0), smooth=True).sphere(Vector(c) + Vector((0, 0, -rz * 0.25)), rx, rx * rng.uniform(0.9, 1.1), rz,
                                                     seg=seg, rings=5, rnd=rng.random())

def build_roof_snow():
    rng = RNG('roofsnow')
    for sign in (-1, 1):
        res = 0.04
        xs = np.linspace(-1.455, 1.455, int(2.91 / res) + 1)
        s_end = 1.1503 + 0.036
        ss = np.linspace(-0.05, s_end, int((s_end + 0.05) / res) + 1)
        X, S = np.meshgrid(xs, ss)
        e = np.minimum(np.minimum(X + 1.455, 1.455 - X), s_end - S)
        Rr = 0.05
        q = np.sqrt(1 - (1 - np.clip(e / Rr, 0, 1)) ** 2)
        Tn = 0.040 + 0.012 * drift(X * 2.1 + sign * 3.0, S * 2.7)
        lip = 0.030
        h = -lip + (Tn + lip) * q
        h = h + 0.005 * np.sin(X * 11.0 + S * 3.0) * np.sin(S * 8.0 - X * 4.0) * q
        # eave side: thicken a little into a soft roll
        h = h + 0.012 * np.exp(-((s_end - S) / 0.10) ** 2) * q
        Pt = np.zeros(X.shape + (3,))
        Pt[..., 0] = X
        Pt[..., 1] = sign * (CT * S + ST * h)
        Pt[..., 2] = RIDGE_Z - ST * S + CT * h
        hb = np.minimum(h, -0.012)
        Pb = np.zeros_like(Pt)
        Pb[..., 0] = X
        Pb[..., 1] = sign * (CT * S + ST * hb)
        Pb[..., 2] = RIDGE_Z - ST * S + CT * hb
        up = np.array([0, sign * ST, CT])
        V, F = closed_grid(Pt, Pb, up)
        mesh_from_arrays('roof_snow_%s' % ('f' if sign < 0 else 'b'), V, F, 'snow', (0.95, 0.97, 1.0), smooth=True)
    # icicles on the front eave
    x = -1.36
    mb = part('ice', (0.7, 0.85, 0.95), smooth=True)
    while x < 1.36:
        L = rng.uniform(0.06, 0.24) * (0.55 + 0.6 * rng.random())
        r = rng.uniform(0.011, 0.017)
        y = -(1.012 + rng.uniform(-0.004, 0.004))
        top = Vector((x, y, 2.128))
        tip = top + Vector((rng.uniform(-0.004, 0.004), -0.002, -L))
        mb.cyl(top, tip, r, 0.0007, seg=6, caps=False)
        x += rng.uniform(0.07, 0.19)

def build_small_snow(fence):
    rng = RNG('smallsnow')
    # dusting along the counter edge
    snow_strip((-1.28, -0.752, 1.03), (1.28, -0.752, 1.03), 0.05, 0.012, rng)
    # pole cap
    snow_dome((1.75, -0.75, 3.05), 0.095, 0.05, rng)
    # fence rails and post caps
    for a, b, zt in fence['rails']:
        snow_strip((a.x, a.y, zt), (b.x, b.y, zt), 0.045, 0.017 if zt > 0.5 else 0.010, rng, per_m=80)
    for c in fence['caps']:
        snow_dome((c.x, c.y, c.z + 0.012), 0.068, 0.034, rng)
    # garlands: blobs on the upper side
    for (q, r) in GARLAND_TOPS:
        if rng.random() < 0.38:
            snow_dome((q.x, q.y, q.z + 0.002), rng.uniform(0.018, 0.034), rng.uniform(0.007, 0.014), rng, seg=7)

# ----------------------------------------------------------------------------
# falling snow (stage 6) and haze
# ----------------------------------------------------------------------------
def build_snowfall():
    rng = np.random.default_rng(SEED + 5)
    # unit flake template: flattened 6-sided bi-pyramid with a belt
    prof = [(0.0, -1.0), (0.87, -0.5), (1.0, 0.0), (0.87, 0.5), (0.0, 1.0)]
    tv = [(0, 0, -1.0)]
    for (r, z) in prof[1:-1]:
        for i in range(6):
            a = 2 * np.pi * i / 6
            tv.append((r * np.cos(a), r * np.sin(a), z))
    tv.append((0, 0, 1.0))
    tv = np.array(tv)
    tf = []
    for i in range(6):
        j = (i + 1) % 6
        tf.append((0, 1 + j, 1 + i))
    for k in range(2):
        for i in range(6):
            j = (i + 1) % 6
            tf.append((1 + k * 6 + i, 1 + k * 6 + j, 1 + (k + 1) * 6 + j, 1 + (k + 1) * 6 + i))
    top = len(tv) - 1
    for i in range(6):
        j = (i + 1) % 6
        tf.append((1 + 12 + i, 1 + 12 + j, top))
    bands = [(0.55, 2.0, 70, 0.0045, 0.016), (2.0, 6.0, 900, 0.0020, 0.0042), (6.0, 20.0, 2900, 0.0009, 0.0019)]
    Vs = []; Fs = []; rn = []; so = []
    nv = len(tv)
    cnt = 0
    for (d0, d1, n, a0, a1) in bands:
        got = 0
        while got < n:
            t = rng.uniform(d0, d1)
            u = rng.uniform(-1.2, 1.2); v = rng.uniform(-1.2, 1.2)
            c = CAM + (_fwd + _right * (u * _TANX) + _up * (v * _TANY)) * t
            if c.z < 0.06:
                continue
            got += 1
            R_ = t * rng.uniform(a0, a1)
            q = Quaternion(rng.normal(size=4).tolist()); q.normalize()
            M = np.array(q.to_matrix())
            sc_ = np.array([1.0, 1.0, rng.uniform(0.45, 0.8)]) * R_
            P = (tv * sc_) @ M.T + np.array(c)
            Vs.append(P); Fs += [tuple(i + cnt * nv for i in f) for f in tf]
            rn.append(np.full(nv, rng.random()))
            so.append(np.full(nv, 1.0 - smoothstep(0.8, 7.0, t)))
            cnt += 1
    V = np.concatenate(Vs, 0)
    mesh_from_arrays('snowfall', V, Fs, 'flake', (1, 1, 1), smooth=True,
                     attrs={'rnd': np.concatenate(rn), 'soft': np.concatenate(so)})
    ob = bpy.data.objects['snowfall']
    ob.visible_shadow = False
    print('[stall] flakes:', cnt)

def build_haze(density=0.006):
    mb = MB()
    mb.box(T((10.0, 22.0, 10.0)), (70.0, 62.0, 21.0))
    me = bpy.data.meshes.new('haze'); mb.bm.to_mesh(me); mb.bm.free()
    ob = bpy.data.objects.new('haze', me); sc.collection.objects.link(ob)
    me.materials.append(haze_mat('haze', density))
    ob.visible_shadow = False

# ----------------------------------------------------------------------------
# compositor (stage 7)
# ----------------------------------------------------------------------------
def setup_compositor():
    sc.render.use_compositing = True
    try:
        sc.render.compositor_device = 'CPU'
    except Exception:
        pass
    if hasattr(sc, 'compositing_node_group'):
        tree = bpy.data.node_groups.new('Comp', 'CompositorNodeTree')
        sc.compositing_node_group = tree
        try:
            tree.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
        except Exception:
            pass
    else:
        sc.use_nodes = True
        tree = sc.node_tree
        tree.nodes.clear()
    N = tree.nodes
    rl = N.new('CompositorNodeRLayers')
    gl = N.new('CompositorNodeGlare')
    # soft glow around the lights
    def setin(node, name, val):
        if name in node.inputs:
            try:
                node.inputs[name].default_value = val
                return True
            except Exception:
                return False
        return False
    if 'Type' in gl.inputs:
        for v in ('Bloom', 'BLOOM', 'Fog Glow', 'FOG_GLOW'):
            if setin(gl, 'Type', v):
                break
        setin(gl, 'Quality', 'High')
        setin(gl, 'Threshold', 1.6)
        setin(gl, 'Strength', 0.55)
        setin(gl, 'Smoothness', 0.7)
        setin(gl, 'Size', 0.62)
        setin(gl, 'Saturation', 1.0)
    else:
        for v in ('BLOOM', 'FOG_GLOW'):
            try:
                gl.glare_type = v; break
            except Exception:
                pass
        gl.quality = 'HIGH'; gl.threshold = 1.6; gl.mix = -0.5
        try:
            gl.size = 8
        except Exception:
            pass
    cb = N.new('CompositorNodeColorBalance')
    try:
        cb.correction_method = 'LIFT_GAMMA_GAIN'
    except Exception:
        pass
    # tiny cool lift in the shadows, a touch of warmth in the highlights
    for nm, val in (('Lift', (0.985, 0.995, 1.02, 1.0)), ('Gain', (1.03, 1.0, 0.965, 1.0))):
        for s in cb.inputs:
            if s.name == nm and s.enabled and s.type == 'RGBA':
                s.default_value = val
    cc = N.new('CompositorNodeColorCorrection')
    for nm, val in (('Contrast', 1.10), ('Saturation', 1.06)):
        for s in cc.inputs:
            if s.name == nm and s.type != 'RGBA':
                s.default_value = val
                break
    try:
        out = N.new('CompositorNodeComposite')
        out_in = out.inputs['Image']
    except Exception:
        out = N.new('NodeGroupOutput')
        out_in = out.inputs[0]
    L = tree.links
    L.new(rl.outputs['Image'], gl.inputs['Image'])
    L.new(gl.outputs['Image'], cb.inputs['Image'])
    L.new(cb.outputs['Image'], cc.inputs['Image'])
    L.new(cc.outputs['Image'], out_in)

# ----------------------------------------------------------------------------
# stage 0: the toy
# ----------------------------------------------------------------------------
def build_toy():
    cols = {'wood': (0.98, 0.52, 0.12), 'roof': (0.92, 0.12, 0.18), 'counter': (1.0, 0.85, 0.1), 'pole': (0.55, 0.25, 0.95),
            'cone': (0.1, 0.8, 0.3), 'pot': (0.55, 0.3, 0.12), 'fence': (0.95, 0.95, 1.0), 'ground': (0.55, 0.78, 0.95),
            'hill': (0.35, 0.85, 0.5)}
    P = part('toy_wood', cols['wood'])
    for sx in (-1, 1):
        for sy in (-1, 1):
            P.box(T((sx * 1.20, sy * 0.55, 1.075)), (0.12, 0.12, 2.15))
    P.box(T((0, 0.49, 1.075)), (2.5, 0.08, 2.15))
    P.box(T((0, -0.72, 0.49)), (2.5, 0.08, 0.98))
    part('toy_counter', cols['counter']).box(T((0, -0.49, 1.0075)), (2.6, 0.58, 0.05))
    for sh in (1.50, 1.95):
        part('toy_counter', cols['counter']).box(T((0, 0.34, sh - 0.015)), (2.3, 0.27, 0.03))
    R = part('toy_roof', cols['roof'])
    for sign in (-1, 1):
        R.box(roof_xf(sign, 0, 0.575, -0.026), (2.84, 1.21, 0.07))
    goods = [((-0.9, -0.5), (0.22, 0.22, 0.2), (0.2, 0.55, 1.0)), ((-0.35, -0.45), (0.16, 0.16, 0.26), (1.0, 0.35, 0.7)),
             ((0.35, -0.5), (0.2, 0.14, 0.14), (0.2, 0.9, 0.5)), ((0.95, -0.45), (0.22, 0.22, 0.22), (0.7, 0.4, 1.0))]
    for i, ((x, y), sz, c) in enumerate(goods):
        part('toy_goods%d' % i, c).box(T((x, y, 1.03 + sz[2] / 2)), sz)
    part('toy_pole', cols['pole']).box(T((1.75, -0.75, 1.525)), (0.12, 0.12, 3.05))
    part('toy_pot', cols['pot']).box(T((-1.8, -1.0, 0.16)), (0.5, 0.5, 0.32))
    part('toy_cone', cols['cone']).cyl((-1.8, -1.0, 0.32), (-1.8, -1.0, 1.8), 0.46, 0.0, seg=12, caps=True)
    d = FENCE_B - FENCE_A; L = d.length; dn = d.normalized(); ang = math.atan2(dn.y, dn.x)
    npost = int(L / 0.95) + 1; sp = L / (npost - 1)
    F = part('toy_fence', cols['fence'])
    for i in range(npost):
        c = FENCE_A + dn * (i * sp)
        F.box(T((c.x, c.y, 0.42)) @ Rz(ang), (0.12, 0.12, 0.84))
    for z in (0.36, 0.64):
        m = (FENCE_A + FENCE_B) / 2
        F.box(T((m.x, m.y, z)) @ Rz(ang), (L, 0.06, 0.08))
    # forest: tall boxes on the same slope
    pos = forest_positions(360)
    forest_cols = [(0.1, 0.65, 0.35), (0.05, 0.55, 0.55), (0.3, 0.75, 0.25), (0.1, 0.45, 0.65)]
    for i, (x, y, z, s, rot, var, tx, ty) in enumerate(pos[::6]):
        H, R_, _, _ = TREE_VARIANTS[var]
        w = R_ * 1.1 * s
        part('toy_forest%d' % var, forest_cols[var]).box(T((x, y, z + H * s / 2 + 0.25)) @ Rz(rot), (w, w, H * s))
    build_terrain()

# ----------------------------------------------------------------------------
# lights for the stages
# ----------------------------------------------------------------------------
def build_scene_lights():
    if STAGE == 0:
        add_sun('sun', (0.45, 0.55, -0.62), 3.4, 2.0, (1.0, 0.96, 0.9))
        return
    if STAGE <= 3:
        # soft overcast: big, soft key from above-left-front on top of the dim dome
        add_sun('overcast_key', (0.35, 0.55, -0.75), 1.4, 28.0, (0.95, 0.97, 1.0))
        return
    # blue hour: no sun. The sky dome gives the cool fill; a very dim, huge cool panel adds shape.
    add_sun('sky_fill', (0.35, 0.8, -0.55), 1.0, 75.0, (0.40, 0.58, 1.0))
    if LIT >= 6:
        add_area('inside_roof', (0.0, -0.05, 2.46), 2.2, 70.0, WARM, rot=(0, 0, 0), size_y=0.55)
        add_area('inside_front', (0.0, -0.58, 1.98), 2.3, 16.0, WARM, rot=(math.radians(8), 0, 0), size_y=0.12)
        for x, y, z in ((-0.78, -0.22, 1.86), (0.10, -0.10, 1.80), (0.86, -0.25, 1.88)):
            add_point('lantern_light', (x, y, z), 18.0, WARM, 0.03)

# ----------------------------------------------------------------------------
# main
# ----------------------------------------------------------------------------
def main():
    setup_render()
    world_setup()
    build_scene_lights()
    global GARLAND_TOPS
    if STAGE == 0:
        build_toy()
    else:
        build_stall()
        build_goods()
        build_lights_and_garlands()
        build_tree()
        fence = build_fence()
        if STAGE >= 5:
            build_roof_snow()
            build_small_snow(fence)
        flush_parts()
        build_terrain()
        build_cobbles()
        build_forest()
        if STAGE >= 5:
            build_snow_sheet()
            build_terrain_snow()
        if STAGE >= 6:
            build_snowfall()
            build_haze(0.006)
        if STAGE >= 7:
            setup_compositor()
    flush_parts()
    print('[stall] scene built in %.1fs; objects: %d' % (time.time() - T_START, len(bpy.data.objects)))
    if A.save_blend:
        bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(A.save_blend))
    if A.no_render:
        return
    t0 = time.time()
    bpy.ops.render.render(write_still=True)
    dt = time.time() - t0
    print('[stall] RENDER_SECONDS stage=%d %.1f' % (STAGE, dt))
    print('[stall] TOTAL_SECONDS stage=%d %.1f' % (STAGE, time.time() - T_START))

GARLAND_TOPS = []
main()
