"""Render a frame range of a saved scene to a PNG sequence (resumable).

Run:
  blender -b <scene.blend> -P src/render_frames.py -- <out_dir> <start> <end> <res_x> <res_y> <samples> [step]

Existing frames are skipped, so an interrupted run can be repeated.
"""
import sys
import time
import os
import bpy

out_dir, start, end, rx, ry, samples = sys.argv[sys.argv.index("--") + 1:][:6]
rest = sys.argv[sys.argv.index("--") + 1:][6:]
step = int(rest[0]) if rest else 1
start, end, rx, ry, samples = int(start), int(end), int(rx), int(ry), int(samples)

sc = bpy.context.scene
sc.render.resolution_x, sc.render.resolution_y = rx, ry
sc.render.resolution_percentage = 100
sc.cycles.samples = samples
sc.render.use_overwrite = False
sc.render.use_placeholder = False
if os.environ.get("ENGINE", "").upper() == "EEVEE":
    sc.render.engine = "BLENDER_EEVEE"
    ee = sc.eevee
    ee.taa_render_samples = int(os.environ.get("EEVEE_SAMPLES", samples))
    ee.use_gtao = True
    ee.use_soft_shadows = True
    for m in bpy.data.materials:
        if m.name in ("skin_holo", "myelin"):
            m.blend_method = "BLEND"
            m.show_transparent_back = False
            m.shadow_method = "NONE"
os.makedirs(out_dir, exist_ok=True)

t_all = time.time()
done = 0
for f in range(start, end + 1, step):
    path = os.path.join(out_dir, f"frame_{f:04d}.png")
    if os.path.exists(path):
        continue
    sc.frame_set(f)
    sc.render.filepath = path
    t = time.time()
    bpy.ops.render.render(write_still=True)
    done += 1
    print(f"FRAME {f} {time.time() - t:.1f}s", flush=True)
print(f"DONE {done} frames in {time.time() - t_all:.1f}s", flush=True)
