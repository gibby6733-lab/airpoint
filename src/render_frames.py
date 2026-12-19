"""Render stills or a frame range from the saved scene.
  blender -b renders/engine_phase2.blend -P src/render_frames.py -- --shot wide --frame 0 --res 540x960 --samples 16 --out renders/test.png
  blender -b renders/engine_phase2.blend -P src/render_frames.py -- --shot wide --start 0 --end 119 --res 270x480 --samples 12 --out renders/preview/f_
The pose is a pure function of the frame number (frame -> crank angle), so any frame renders in isolation."""
import argparse, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import scene
import kinematics as K
from engine_params import *

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument('--shot', default='wide'); ap.add_argument('--frame', type=int); ap.add_argument('--phi', type=float)
ap.add_argument('--start', type=int); ap.add_argument('--end', type=int)
ap.add_argument('--res', default='1080x1920'); ap.add_argument('--samples', type=int, default=64)
ap.add_argument('--out', required=True); ap.add_argument('--exposure', type=float, default=0.0)
a = ap.parse_args(argv)

SHOTS = {  # camera location, target, focal length (mm, 36 mm vertical sensor)
    'wide': ((-1500, -1700, 800), (-20, 0, 85), 62),
    'valvetrain': ((-420, -560, 560), (-20, 60, 230), 85),
    'rods': ((-900, -150, -40), (-20, 0, 20), 70),
    'cam': ((-300, 0, 330), (-80, 0, 100), 85),
    'top': ((-700, 0, 1300), (0, 0, 100), 85),
}

# rebuild the Python-side registry from the loaded file
scene.REG.clear()
for ob in bpy.data.objects:
    scene.REG[ob.name] = dict(obj=ob, kind='x')
for ob in bpy.data.objects:
    n = ob.name
    for pre, key in (('crank', 'crank'),):
        pass
sc = bpy.context.scene
sc.render.resolution_x, sc.render.resolution_y = [int(v) for v in a.res.split('x')]
sc.render.resolution_percentage = 100
sc.cycles.samples = a.samples
sc.view_settings.exposure = a.exposure
loc, tgt, lens = SHOTS[a.shot]
scene.look_at(loc, tgt, lens)
sc.render.image_settings.file_format = 'PNG'

def render(frame, path):
    phi = a.phi if a.phi is not None else K.crank_angle(frame)
    scene.apply_pose(phi)
    bpy.context.view_layer.update()
    sc.render.filepath = path
    t = time.time()
    bpy.ops.render.render(write_still=True)
    print('RENDERED frame %d phi %.2f -> %s in %.1f s' % (frame, phi, path, time.time() - t), flush=True)

os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
if a.start is not None:
    for f in range(a.start, a.end + 1):
        render(f, '%s%04d.png' % (a.out, f))
else:
    render(a.frame or 0, a.out)
