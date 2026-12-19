"""Phase 4 framing measurement: project every part's bounding-box corners through the film camera and report, per frame,
the subject's extent in normalised image coordinates (x right, y up, 0..1) and how much of it falls outside the frame.
  blender -b renders/engine_phase2.blend -P src/framing.py -- 0 1799 15 analysis/p4/framing_before.json"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector
import scene
import choreography as C
a = sys.argv[sys.argv.index('--') + 1:]
f0, f1, step, out = int(a[0]), int(a[1]), int(a[2]), a[3]
scene.REG.clear()
for ob in bpy.data.objects:
    scene.REG[ob.name] = dict(obj=ob, kind='x')
sc = bpy.context.scene
sc.render.resolution_x, sc.render.resolution_y = 1080, 1920
parts = [o for o in bpy.data.objects if o.type == 'MESH' and o.name != 'floor']
cam = scene.REG['camera']['obj']
rows = []
for f in range(f0, f1 + 1, step):
    t = f / C.FPS
    scene.pose_t(t); scene.set_camera(t)
    bpy.context.view_layer.update()
    xs, ys, out_n, tot = [], [], 0, 0
    for o in parts:
        pts = [world_to_camera_view(sc, cam, o.matrix_world @ Vector(c)) for c in o.bound_box]
        front = [p for p in pts if p.z > 0]
        if not front: continue
        tot += 1
        cx = [p.x for p in front]; cy = [p.y for p in front]
        xs += cx; ys += cy
        if max(cx) < 0 or min(cx) > 1 or max(cy) < 0 or min(cy) > 1: out_n += 1
    rows.append(dict(f=f, t=round(t, 2), x0=round(min(xs), 3), x1=round(max(xs), 3), y0=round(min(ys), 3), y1=round(max(ys), 3),
                     cx=round((min(xs) + max(xs)) / 2, 3), cy=round((min(ys) + max(ys)) / 2, 3), parts=tot, fully_outside=out_n))
json.dump(rows, open(out, 'w'))
print(' t(s)    x0    x1    y0    y1    cx    cy  parts outside')
for r in rows:
    print('%5.1f %5.2f %5.2f %5.2f %5.2f %5.2f %5.2f %5d %5d' % (r['t'], r['x0'], r['x1'], r['y0'], r['y1'], r['cx'], r['cy'], r['parts'], r['fully_outside']))
