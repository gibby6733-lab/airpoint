"""Build the engine scene and save it.   blender -b -P src/build_engine.py -- renders/engine_phase2.blend"""
import os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import scene

out = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'renders/engine_phase2.blend'
t = time.time()
reg = scene.build()
scene.look_at((-1500, -1700, 800), (-20, 0, 85), 62)
tris = 0
for name, d in reg.items():
    ob = d['obj']
    if ob.type == 'MESH':
        tris += sum(len(p.vertices) - 2 for p in ob.data.polygons)
print('objects: %d  moving: %d  static: %d  (shared-mesh triangles counted per object: %d)' % (
    len(reg), sum(1 for d in reg.values() if d['kind'] == 'moving'), sum(1 for d in reg.values() if d['kind'] == 'static'), tris))
os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(out))
print('built and saved %s in %.1f s' % (out, time.time() - t))
