"""Phase 4: solve camera distance and look-at offset at the wide keyframes so the whole subject (every part) fits the portrait frame
with a margin and is centred.  Prints replacement CAM_KEYS lines; creative close-up / macro keys are left alone.
  blender -b renders/engine_phase4.blend -P src/autofit_keys.py -- 8.0,13.0,16.0"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector
import scene
import choreography as C
times = [float(x) for x in sys.argv[sys.argv.index('--') + 1].split(',')]
scene.REG.clear()
for ob in bpy.data.objects:
    scene.REG[ob.name] = dict(obj=ob, kind='x')
sc = bpy.context.scene
sc.render.resolution_x, sc.render.resolution_y = 1080, 1920
cam = scene.REG['camera']['obj']
parts = [o for o in bpy.data.objects if o.type == 'MESH' and o.name != 'floor']
FILL_W, FILL_H = 0.90, 0.92
def bbox():
    xs, ys = [], []
    for o in parts:
        for c in o.bound_box:
            p = world_to_camera_view(sc, cam, o.matrix_world @ Vector(c))
            if p.z > 0: xs.append(p.x); ys.append(p.y)
    return min(xs), max(xs), min(ys), max(ys)
for k in C.CAM_KEYS:
    if k[0] not in times: continue
    tk, (lx, ly, lz), (tx, ty, tz), lens, fst = k
    loc, tgt = Vector((lx, ly, lz)), Vector((tx, ty, tz))
    scene.pose_t(tk)
    for it in range(30):
        scene.look_at(loc, tgt, lens); bpy.context.view_layer.update()
        x0, x1, y0, y1 = bbox()
        w, h = x1 - x0, y1 - y0
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        d = (tgt - loc).length
        q = cam.matrix_world.to_quaternion()
        R, U = q @ Vector((1, 0, 0)), q @ Vector((0, 1, 0))
        shift = R * (cx - 0.5) * d * 20.25 / lens + U * (cy - 0.5) * d * 36.0 / lens
        loc += shift * 0.8; tgt += shift * 0.8
        scale = max(w / FILL_W, h / FILL_H)
        scale = scale ** 0.85          # damped
        loc = tgt + (loc - tgt) * scale
    scene.look_at(loc, tgt, lens); bpy.context.view_layer.update()
    x0, x1, y0, y1 = bbox()
    print('KEY %.1f  (%d, %d, %d),  (%d, %d, %d),  %d, %.1f   fit x %.2f-%.2f y %.2f-%.2f' % (tk, *[round(v) for v in loc], *[round(v) for v in tgt], lens, fst, x0, x1, y0, y1))
