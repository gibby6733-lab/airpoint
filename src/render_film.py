"""Render film frames (Phase 3).  Frame f shows film time t = f / 30 s.  Pure function of the frame number.
  blender -b renders/engine_phase2.blend -P src/render_film.py -- --frames 0,150,300 --res 360x640 --samples 16 --out renders/p3/test_
  blender -b renders/engine_phase2.blend -P src/render_film.py -- --start 0 --end 1799 --res 1080x1920 --samples 64 --out renders/film/f_
"""
import argparse, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import scene
import choreography as C

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument('--frames'); ap.add_argument('--start', type=int); ap.add_argument('--end', type=int)
ap.add_argument('--step', type=int, default=1)
ap.add_argument('--res', default='1080x1920'); ap.add_argument('--samples', type=int, default=64)
ap.add_argument('--clamp-direct', type=float, default=0.0); ap.add_argument('--clamp-indirect', type=float, default=0.0)  # 0 = off
ap.add_argument('--out', required=True); ap.add_argument('--exposure', type=float, default=0.0)
a = ap.parse_args(argv)

scene.REG.clear()
for ob in bpy.data.objects:
    scene.REG[ob.name] = dict(obj=ob, kind='x')
sc = bpy.context.scene
sc.render.resolution_x, sc.render.resolution_y = [int(v) for v in a.res.split('x')]
sc.render.resolution_percentage = 100
sc.cycles.samples = a.samples
sc.cycles.sample_clamp_direct = a.clamp_direct; sc.cycles.sample_clamp_indirect = a.clamp_indirect
sc.view_settings.exposure = a.exposure
sc.render.image_settings.file_format = 'PNG'
frames = [int(f) for f in a.frames.split(',')] if a.frames else list(range(a.start, a.end + 1, a.step))
os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
for f in frames:
    t = f / C.FPS
    scene.pose_t(t)
    scene.set_camera(t)
    bpy.context.view_layer.update()
    path = '%s%04d.png' % (a.out, f)
    if os.path.exists(path) and '--force' not in sys.argv:
        pass
    sc.render.filepath = path
    t0 = time.time()
    bpy.ops.render.render(write_still=True)
    print('RENDERED frame %d t=%.2f -> %s in %.1f s' % (f, t, path, time.time() - t0), flush=True)
