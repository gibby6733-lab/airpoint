"""Phase 3: mesh-level intersection, clearance and camera-clearance check over the film timeline (frame f -> t = f/30 s).
  blender -b renders/engine_phase2.blend -P src/clearance_film.py -- 0 449 analysis/p3_clearance_a.json 4
Every pair of objects whose world bounding boxes overlap is tested with exact BVH triangle intersection
(no pair is excluded, so intended contacts would show up).  Minimum distances for named pair classes are
measured vertex-to-surface on a sample of frames."""
import json, math, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import scene
import kinematics as K
import choreography as C
from engine_params import *

args = sys.argv[sys.argv.index('--') + 1:]
f0, f1, out = int(args[0]), int(args[1]), args[2]
dist_step = int(args[3]) if len(args) > 3 else 4

scene.REG.clear()
for ob in bpy.data.objects:
    scene.REG[ob.name] = dict(obj=ob, kind='x')
MOVING_PRE = ('crank', 'camshaft', 'rod_', 'rodbrg_', 'piston_', 'pin_', 'valve_', 'spring_', 'lifter_', 'pushrod_', 'rocker_')
STATIC = ['block']          # the only part that never moves (heads, bedplate, crank unit, rocker gear all travel now)
MOVING_PRE = MOVING_PRE + ('bedplate', 'mainbearings', 'head_', 'rockershaft_', 'rodcap_', 'capbrg_')
moving = [o.name for o in bpy.data.objects if o.name.startswith(MOVING_PRE)]
names = moving + STATIC
dg = bpy.context.evaluated_depsgraph_get()

def aabb(ob):
    ev = ob.evaluated_get(dg)
    cs = [ev.matrix_world @ Vector(c) for c in ev.bound_box]
    return (min(c.x for c in cs), min(c.y for c in cs), min(c.z for c in cs), max(c.x for c in cs), max(c.y for c in cs), max(c.z for c in cs))

def tree(ob):
    """World-space BVH from the evaluated mesh.  (BVHTree.FromObject is object-local, which is wrong for posed parts.)"""
    ev = ob.evaluated_get(dg)
    me = ev.to_mesh()
    me.transform(ev.matrix_world)
    me.calc_loop_triangles()
    flat = [0.0] * (3 * len(me.vertices))
    me.vertices.foreach_get('co', flat)
    verts = list(zip(flat[0::3], flat[1::3], flat[2::3]))
    tris = [tuple(t.vertices) for t in me.loop_triangles]
    ev.to_mesh_clear()
    return BVHTree.FromPolygons(verts, tris, all_triangles=True)

def world_verts(ob, k):
    ev = ob.evaluated_get(dg)
    vs = ev.data.vertices
    step = max(1, len(vs) // k)
    mw = ev.matrix_world
    return [mw @ vs[i].co for i in range(0, len(vs), step)]

def sets(fa, fb):
    return fa, fb

cyl = range(1, 9)
KINDS = 'IE'
CLASSES = {
 'piston skirt/rings vs bore wall (block)': [('piston_%d' % n, 'block') for n in cyl],
 'piston vs own connecting rod': [('piston_%d' % n, 'rod_%d' % n) for n in cyl],
 'piston vs crankshaft counterweights': [('piston_%d' % n, 'crank') for n in cyl],
 'rod vs crankshaft (webs, pins)': [('rod_%d' % n, 'crank') for n in cyl],
 'rod vs block (sleeve bottoms)': [('rod_%d' % n, 'block') for n in cyl],
 'rod vs bedplate': [('rod_%d' % n, 'bedplate') for n in cyl],
 'rod cap vs crankshaft (pin, webs)': [('rodcap_%d' % n, 'crank') for n in cyl],
 'rod cap vs bedplate / bearings': [('rodcap_%d' % n, b) for n in cyl for b in ('bedplate', 'mainbearings')],
 'rod cap vs rod (split joint)': [('rodcap_%d' % n, 'rod_%d' % n) for n in cyl],
 'rod vs neighbouring rod on same pin': [('rod_%d' % (2 * i + 1), 'rod_%d' % (2 * i + 2)) for i in range(4)],
 'crankshaft vs bedplate / bearings': [('crank', 'bedplate'), ('crank', 'mainbearings')],
 'crankshaft vs block': [('crank', 'block')],
 'valve vs piston crown': [('valve_%d%s' % (n, k), 'piston_%d' % n) for n in cyl for k in KINDS],
 'valve vs head (guide, pocket)': [('valve_%d%s' % (n, k), 'head_A' if cyl_bank(n) > 0 else 'head_B') for n in cyl for k in KINDS],
 'valve spring vs head / retainer': [('spring_%d%s' % (n, k), 'head_A' if cyl_bank(n) > 0 else 'head_B') for n in cyl for k in KINDS] + [('spring_%d%s' % (n, k), 'valve_%d%s' % (n, k)) for n in cyl for k in KINDS],
 'rocker vs valve / spring': [('rocker_%d%s' % (n, k), 'valve_%d%s' % (n, k)) for n in cyl for k in KINDS] + [('rocker_%d%s' % (n, k), 'spring_%d%s' % (n, k)) for n in cyl for k in KINDS],
 'rocker vs shaft / pedestals': [('rocker_%d%s' % (n, k), 'rockershaft_A' if cyl_bank(n) > 0 else 'rockershaft_B') for n in cyl for k in KINDS] + [('rocker_%d%s' % (n, k), 'head_A' if cyl_bank(n) > 0 else 'head_B') for n in cyl for k in KINDS],
 'pushrod vs rocker': [('pushrod_%d%s' % (n, k), 'rocker_%d%s' % (n, k)) for n in cyl for k in KINDS],
 'pushrod vs lifter': [('pushrod_%d%s' % (n, k), 'lifter_%d%s' % (n, k)) for n in cyl for k in KINDS],
 'pushrod vs head / block': [('pushrod_%d%s' % (n, k), b) for n in cyl for k in KINDS for b in ('head_A' if cyl_bank(n) > 0 else 'head_B', 'block')],
 'lifter vs block (guide tube, valley plate)': [('lifter_%d%s' % (n, k), 'block') for n in cyl for k in KINDS],
 'lifter face vs cam lobe (lash)': [('lifter_%d%s' % (n, k), 'camshaft') for n in cyl for k in KINDS],
 'camshaft vs block (bearing rings, plates)': [('camshaft', 'block')],
 'camshaft vs crankshaft': [('camshaft', 'crank')],
 'wrist pin vs piston bosses / rod': [('pin_%d' % n, 'piston_%d' % n) for n in cyl] + [('pin_%d' % n, 'rod_%d' % n) for n in cyl],
}
mind = {c: [1e9, None] for c in CLASSES}
camd = []
floord = []
overlaps = {}
static_trees = {s: tree(bpy.data.objects[s]) for s in STATIC}
t0 = time.time(); npairs = 0
for f in range(f0, f1 + 1):
    tfilm = f / C.FPS
    Sx = scene.pose_t(tfilm)
    camloc, camtgt, _l = scene.set_camera(tfilm)
    phi = Sx['phi']
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    boxes = {n: aabb(bpy.data.objects[n]) for n in names}
    cache = {}
    def T(n):
        if n in static_trees: return static_trees[n]
        if n not in cache: cache[n] = tree(bpy.data.objects[n])
        return cache[n]
    for i, a in enumerate(names):
        A = boxes[a]
        for b in names[i + 1:]:
            if a in STATIC and b in STATIC: continue
            B = boxes[b]
            if A[0] > B[3] or B[0] > A[3] or A[1] > B[4] or B[1] > A[4] or A[2] > B[5] or B[2] > A[5]: continue
            npairs += 1
            ov = T(a).overlap(T(b))
            if ov:
                key = a + ' x ' + b
                e = overlaps.setdefault(key, dict(frames=[], max_polys=0))
                e['frames'].append(f); e['max_polys'] = max(e['max_polys'], len(ov))
    cmin = 1e9
    for n in names:
        r = T(n).find_nearest(Vector(camloc))
        if r[0] is not None and r[3] < cmin: cmin, cwho = r[3], n
    camd.append((cmin, cwho, f))
    fz = bpy.data.objects['floor'].location.z
    floord.append((camloc[2] - fz, f))
    if (f - f0) % dist_step == 0:
        for cname, prs in CLASSES.items():
            for a, b in prs:
                tb = T(b)
                for v in world_verts(bpy.data.objects[a], 250):
                    r = tb.find_nearest(v)
                    if r[0] is not None and r[3] < mind[cname][0]:
                        mind[cname] = [r[3], (a, b, f, round(phi, 1))]
    if f % 20 == 0: print('frame %d/%d  %.0fs' % (f, f1, time.time() - t0), flush=True)
cm = min(camd)
fm = min(floord)
res = dict(frames=[f0, f1], camera_min_height_above_floor_mm=dict(mm=round(fm[0], 1), frame=fm[1]), camera_min_distance_mm=dict(mm=round(cm[0], 2), part=cm[1], frame=cm[2]), camera_dist_per_frame=[round(c[0], 1) for c in camd], aabb_pairs_tested_exactly=npairs, intersecting_pairs=overlaps,
           min_distance_mm={c: dict(mm=round(v[0], 3), at=v[1]) for c, v in mind.items()}, seconds=round(time.time() - t0, 1))
os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
json.dump(res, open(out, 'w'), indent=1)
print('\nPAIRS TESTED:', npairs, ' INTERSECTING PAIRS:', len(overlaps), ' time %.0fs' % res['seconds'])
print('  CAMERA lowest height above floor: %.1f mm (frame %d)' % fm)
print('  CAMERA closest approach to any part: %.1f mm (%s, frame %d)' % cm)
for k, v in overlaps.items(): print('  OVERLAP', k, 'frames', v['frames'][:6], '... n=%d' % len(v['frames']), 'max polys', v['max_polys'])
for c, v in res['min_distance_mm'].items(): print('  %-48s %8.3f mm  %s' % (c, v['mm'], v['at']))
