"""Phase 2 check: import BodyParts3D parts and render plain stills.

Run:  blender -b -P src/phase2_stills.py -- <obj_dir> <element_parts.txt> <out_dir>
"""
import sys, math, time, csv
import bpy
from mathutils import Vector

obj_dir, parts_file, out_dir = sys.argv[sys.argv.index("--") + 1:][:3]

# concept id -> (label, colour RGBA, alpha)
WANT = {
    "FMA7163": ("skin", (0.55, 0.65, 0.8, 1.0), 0.08),
    "FMA50801": ("brain", (0.85, 0.55, 0.55, 1.0), 1.0),
    "FMA7647": ("spinal_cord", (0.95, 0.9, 0.6, 1.0), 1.0),
    "FMA7088": ("heart", (0.75, 0.1, 0.1, 1.0), 1.0),
    "FMA7148": ("stomach", (0.8, 0.6, 0.4, 1.0), 1.0),
    "FMA9713": ("right_hand", (0.9, 0.75, 0.65, 1.0), 1.0),
}

files = {k: [] for k in WANT}
with open(parts_file, newline="") as fh:
    for row in csv.reader(fh, delimiter="\t"):
        if row and row[0] in files:
            files[row[0]].append(row[2])

bpy.ops.wm.read_factory_settings(use_empty=True)
groups = {}
for fma, (label, col, alpha) in WANT.items():
    mat = bpy.data.materials.new(label)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = col
    bsdf.inputs["Roughness"].default_value = 0.55
    bsdf.inputs["Alpha"].default_value = alpha
    mat.blend_method = "BLEND"
    objs = []
    missing = []
    for fj in files[fma]:
        p = f"{obj_dir}/{fj}.obj"
        before = set(bpy.data.objects)
        try:
            bpy.ops.wm.obj_import(filepath=p)
        except Exception as e:  # noqa: BLE001
            missing.append((fj, str(e)[:60]))
            continue
        for o in set(bpy.data.objects) - before:
            o.data.materials.clear()
            o.data.materials.append(mat)
            o.scale = (0.001, 0.001, 0.001)  # mm -> m
            objs.append(o)
    groups[label] = objs
    print(f"PART {label}: {len(objs)} meshes, missing {len(missing)}")

# BodyParts3D data has the head toward -Y after import; rotate about X so the
# head is up (+Z). Parent everything to one root so the transform is reversible.
root = bpy.data.objects.new("bp3d_root", None)
bpy.context.scene.collection.objects.link(root)
root.rotation_euler = (-math.pi / 2, 0, 0)
for _objs in groups.values():
    for _o in _objs:
        _o.parent = root
bpy.context.view_layer.update()


def bbox(objs):
    lo = Vector((1e9, 1e9, 1e9)); hi = Vector((-1e9, -1e9, -1e9))
    for o in objs:
        for c in o.bound_box:
            w = o.matrix_world @ Vector(c)
            lo = Vector((min(lo[i], w[i]) for i in range(3)))
            hi = Vector((max(hi[i], w[i]) for i in range(3)))
    return lo, hi


for label, objs in groups.items():
    if objs:
        lo, hi = bbox(objs)
        print(f"BBOX {label}: size(m) x={hi.x-lo.x:.3f} y={hi.y-lo.y:.3f} z={hi.z-lo.z:.3f} "
              f"centre=({(lo.x+hi.x)/2:.3f},{(lo.y+hi.y)/2:.3f},{(lo.z+hi.z)/2:.3f})")

allobjs = [o for g in groups.values() for o in g]
lo, hi = bbox(allobjs)
centre = (lo + hi) / 2
height = max(hi - lo)

scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 24
scene.cycles.use_denoising = False
scene.cycles.film_transparent = False
scene.render.resolution_x, scene.render.resolution_y = 540, 960
scene.render.image_settings.file_format = "PNG"
scene.world = bpy.data.worlds.new("w")
scene.world.use_nodes = True
scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.02, 0.03, 0.05, 1)
scene.world.node_tree.nodes["Background"].inputs[1].default_value = 1.0

cam_data = bpy.data.cameras.new("cam")
cam_data.lens = 70
cam = bpy.data.objects.new("cam", cam_data)
scene.collection.objects.link(cam)
scene.camera = cam
for loc, energy in (((1.5, -2, 2.5), 900), ((-2, -1, 1), 400)):
    ld = bpy.data.lights.new("l", "AREA"); ld.energy = energy; ld.size = 3
    lo_ = bpy.data.objects.new("l", ld); lo_.location = centre + Vector(loc)
    scene.collection.objects.link(lo_)

# which axis is "up"? use the longest bbox axis of the whole assembly
span = hi - lo
up_axis = max(range(3), key=lambda i: span[i])
print("SPAN", tuple(round(v, 3) for v in span), "longest axis:", "xyz"[up_axis])


def shoot(name, azimuth_deg, focus, dist, elev=0.0):
    a = math.radians(azimuth_deg)
    if up_axis == 2:
        cam.location = focus + Vector((math.sin(a) * dist, -math.cos(a) * dist, elev))
    else:  # y-up data
        cam.location = focus + Vector((math.sin(a) * dist, elev, math.cos(a) * dist))
    direction = focus - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y" if up_axis == 1 else "Y").to_euler()
    scene.render.filepath = f"{out_dir}/{name}.png"
    t = time.time()
    bpy.ops.render.render(write_still=True)
    print(f"RENDER {name}: {time.time()-t:.1f}s")


t0 = time.time()
for name, az in (("body_front", 0), ("body_side", 90), ("body_back", 180), ("body_34", 35)):
    shoot(name, az, centre, height * 2.2)
if groups["brain"]:
    groups["skin"][0].hide_render = True  # skin would hide the brain
    blo, bhi = bbox(groups["brain"])
    bc = (blo + bhi) / 2
    for name, az in (("brain_side", 90), ("brain_front", 0), ("brain_top_34", 35)):
        shoot(name, az, bc, max(bhi - blo) * 3.0, elev=0.05)
print(f"TOTAL render time {time.time()-t0:.1f}s")
bpy.ops.wm.save_as_mainfile(filepath=f"{out_dir}/phase2_check.blend")
