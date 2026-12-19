"""Build the motion-test scene (Phase 3) and save it as a .blend.

Run:
  blender -b -P src/build_scene.py -- <obj_dir> <element_parts.txt> <out.blend>

Shot A (frames 1-96, 4 s @ 24 fps): hook. Pulses race along simplified nerves
toward the spinal cord and brain while the camera pulls back to the whole body.
Shot B (frames 97-192, 4 s): one neuron; the signal hops between gaps in the myelin.

Everything except the BodyParts3D meshes (skin, brain) is generated here.
Nerve paths, the spinal cord and the neuron are SIMPLIFIED illustrations.
"""
import sys
import csv
import math
import bpy
from mathutils import Vector

obj_dir, parts_file, out_blend = sys.argv[sys.argv.index("--") + 1:][:3]
FPS = 24
F_A0, F_A1, F_B0, F_B1 = 1, 96, 97, 192

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = FPS
scene.frame_start, scene.frame_end = F_A0, F_B1


# ---------------------------------------------------------------- helpers
def smoothstep(x):
    x = max(0.0, min(1.0, x))
    return x * x * (3 - 2 * x)


def lerp(a, b, t):
    return a + (b - a) * t


def emission_mat(name, color, strength):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    em = nt.nodes.new("ShaderNodeEmission")
    em.name = "Emission"
    em.inputs[0].default_value = color
    em.inputs[1].default_value = strength
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(em.outputs[0], out.inputs[0])
    return m


def glass_rim_mat(name, rim_color, rim_strength, base=0.012, power=2.4):
    """Transparent, glowing at grazing angles; back faces are invisible (cheap hologram skin)."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    fres = nt.nodes.new("ShaderNodeLayerWeight")
    fres.inputs[0].default_value = 0.3
    pw = nt.nodes.new("ShaderNodeMath")
    pw.operation = "POWER"
    pw.inputs[1].default_value = power
    nt.links.new(fres.outputs["Fresnel"], pw.inputs[0])
    madd = nt.nodes.new("ShaderNodeMath")
    madd.operation = "MULTIPLY_ADD"
    madd.inputs[1].default_value = 0.95
    madd.inputs[2].default_value = base
    nt.links.new(pw.outputs[0], madd.inputs[0])
    # Mask: no skin glow around the pelvis (shader only; the mesh is not edited).
    pos = nt.nodes.new("ShaderNodeNewGeometry")
    dist = nt.nodes.new("ShaderNodeVectorMath")
    dist.operation = "DISTANCE"
    dist.inputs[1].default_value = (0.0, -0.17, 0.80)
    nt.links.new(pos.outputs["Position"], dist.inputs[0])
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs[1].default_value, mr.inputs[2].default_value = 0.11, 0.19
    mr.inputs[3].default_value, mr.inputs[4].default_value = 0.0, 1.0
    nt.links.new(dist.outputs["Value"], mr.inputs[0])
    masked = nt.nodes.new("ShaderNodeMath")
    masked.operation = "MULTIPLY"
    nt.links.new(madd.outputs[0], masked.inputs[0])
    nt.links.new(mr.outputs[0], masked.inputs[1])
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs[0].default_value = rim_color
    em.inputs[1].default_value = rim_strength
    mix = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(masked.outputs[0], mix.inputs[0])
    nt.links.new(tr.outputs[0], mix.inputs[1])
    nt.links.new(em.outputs[0], mix.inputs[2])
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    tr2 = nt.nodes.new("ShaderNodeBsdfTransparent")
    mix2 = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(geo.outputs["Backfacing"], mix2.inputs[0])
    nt.links.new(mix.outputs[0], mix2.inputs[1])
    nt.links.new(tr2.outputs[0], mix2.inputs[2])
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(mix2.outputs[0], out.inputs[0])
    return m


def diffuse_mat(name, color, rough=0.55):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = color
    b.inputs["Roughness"].default_value = rough
    return m


def translucent_mat(name, color, opacity):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    df = nt.nodes.new("ShaderNodeBsdfDiffuse")
    df.inputs[0].default_value = color
    mix = nt.nodes.new("ShaderNodeMixShader")
    mix.inputs[0].default_value = opacity
    nt.links.new(tr.outputs[0], mix.inputs[1])
    nt.links.new(df.outputs[0], mix.inputs[2])
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(mix.outputs[0], out.inputs[0])
    return m


def additive_glass_mat(name, color, base, rim):
    """Transparent + emission added together; brighter at grazing angles. Noise-free."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    lw = nt.nodes.new("ShaderNodeLayerWeight")
    lw.inputs[0].default_value = 0.35
    ma = nt.nodes.new("ShaderNodeMath")
    ma.operation = "MULTIPLY_ADD"
    ma.inputs[1].default_value = rim
    ma.inputs[2].default_value = base
    nt.links.new(lw.outputs["Fresnel"], ma.inputs[0])
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs[0].default_value = color
    nt.links.new(ma.outputs[0], em.inputs[1])
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    add = nt.nodes.new("ShaderNodeAddShader")
    nt.links.new(tr.outputs[0], add.inputs[0])
    nt.links.new(em.outputs[0], add.inputs[1])
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(add.outputs[0], out.inputs[0])
    return m


def catmull(pts, per_seg=12):
    """Uniform Catmull-Rom through pts -> dense polyline (list of Vector)."""
    P = [pts[0]] + list(pts) + [pts[-1]]
    out = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for s in range(per_seg):
            t = s / per_seg
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t +
                              (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t +
                              (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    out.append(pts[-1])
    return out


class Path:
    def __init__(self, pts):
        self.poly = catmull([Vector(p) for p in pts])
        self.cum = [0.0]
        for a, b in zip(self.poly, self.poly[1:]):
            self.cum.append(self.cum[-1] + (b - a).length)
        self.length = self.cum[-1]

    def at(self, s):
        d = max(0.0, min(1.0, s)) * self.length
        lo, hi = 0, len(self.cum) - 1
        while hi - lo > 1:
            mid = (lo + hi) // 2
            if self.cum[mid] <= d:
                lo = mid
            else:
                hi = mid
        seg = self.cum[hi] - self.cum[lo]
        t = 0 if seg == 0 else (d - self.cum[lo]) / seg
        return self.poly[lo].lerp(self.poly[hi], t)


def tube(name, path, radius, mat):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = radius
    cu.bevel_resolution = 3
    cu.use_fill_caps = True
    sp = cu.splines.new("POLY")
    sp.points.add(len(path.poly) - 1)
    for p, v in zip(sp.points, path.poly):
        p.co = (v.x, v.y, v.z, 1)
    ob = bpy.data.objects.new(name, cu)
    ob.data.materials.append(mat)
    scene.collection.objects.link(ob)
    return ob


def sphere(name, loc, r, mat, seg=24):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=seg, ring_count=seg // 2)
    ob = bpy.context.object
    ob.name = name
    ob.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    return ob


# ---------------------------------------------------------------- atlas parts
WANT = {"FMA7163": "skin", "FMA50801": "brain"}
files = {k: [] for k in WANT}
with open(parts_file, newline="") as fh:
    for row in csv.reader(fh, delimiter="\t"):
        if row and row[0] in files:
            files[row[0]].append(row[2])

skin_mat = glass_rim_mat("skin_holo", (0.4, 0.68, 1.0, 1), 3.2)
brain_mat = diffuse_mat("brain", (0.82, 0.5, 0.5, 1), 0.55)
_bb = brain_mat.node_tree.nodes["Principled BSDF"]
_bb.inputs["Emission Color"].default_value = (0.95, 0.5, 0.55, 1)
_bb.inputs["Emission Strength"].default_value = 0.12
root = bpy.data.objects.new("bp3d_root", None)
scene.collection.objects.link(root)
root.rotation_euler = (-math.pi / 2, 0, 0)  # BodyParts3D comes in head-down
atlas = {"skin": [], "brain": []}
for fma, label in WANT.items():
    mat = skin_mat if label == "skin" else brain_mat
    for fj in files[fma]:
        before = set(bpy.data.objects)
        bpy.ops.wm.obj_import(filepath=f"{obj_dir}/{fj}.obj")
        for o in set(bpy.data.objects) - before:
            o.data.materials.clear()
            o.data.materials.append(mat)
            o.scale = (0.001, 0.001, 0.001)
            o.parent = root
            atlas[label].append(o)
bpy.context.view_layer.update()

# ---------------------------------------------------------------- shot A: body nerves
nerve_mat = emission_mat("nerve", (0.2, 0.85, 0.9, 1), 1.6)
cord_mat = emission_mat("cord", (0.25, 0.9, 0.95, 1), 2.2)
CORD_PTS = [(0, -0.040, 1.00), (0, -0.020, 1.10), (0, -0.020, 1.22),
            (0, -0.035, 1.33), (0, -0.058, 1.45), (0, -0.066, 1.50)]
cord = Path(CORD_PTS)
tube("spinal_cord_simplified", cord, 0.0065, cord_mat)


def limb(side, kind):
    s = -1 if side == "R" else 1  # data: person's right hand is at -x
    if kind == "arm":
        return [(s * 0.27, -0.10, 0.80), (s * 0.24, -0.09, 1.05), (s * 0.19, -0.07, 1.30),
                (s * 0.08, -0.045, 1.34), (0, -0.035, 1.33)]
    return [(s * 0.10, -0.08, 0.08), (s * 0.10, -0.08, 0.50), (s * 0.08, -0.06, 0.88),
            (s * 0.03, -0.045, 0.99), (0, -0.040, 1.00)]


limb_paths = {}
for side in ("R", "L"):
    for kind in ("arm", "leg"):
        p = Path(limb(side, kind))
        limb_paths[(side, kind)] = p
        tube(f"nerve_{side}_{kind}", p, 0.0045, nerve_mat)

# convenient full routes (extremity -> cord -> brain)
def route(side, kind):
    pts = limb(side, kind)
    if kind == "arm":
        tail = [(0, -0.058, 1.45), (0, -0.066, 1.50), (0, -0.07, 1.56)]
    else:
        tail = CORD_PTS[1:] + [(0, -0.07, 1.56)]
    return Path(pts + tail)


def keyframe_pulse(name, path, f0, f1, size, strength, color=(1.0, 0.78, 0.45, 1)):
    mat = emission_mat(name + "_m", color, strength)
    ob = sphere(name, path.at(0), size, mat, seg=16)
    for f in range(F_A0, F_B1 + 1):
        if f0 <= f <= f1:
            s = smoothstep((f - f0) / (f1 - f0))
            ob.location = path.at(s)
            k = 1.0
        else:
            k = 0.0001
        ob.scale = (k, k, k)
        ob.keyframe_insert("location", frame=f)
        ob.keyframe_insert("scale", frame=f)
    return ob


main_route = route("R", "arm")
A_PULSE0, A_PULSE1 = 1, 62
pulse_main = keyframe_pulse("pulse_main", main_route, A_PULSE0, A_PULSE1, 0.017, 60)
keyframe_pulse("pulse_leg_R", route("R", "leg"), 22, 78, 0.014, 45)
keyframe_pulse("pulse_leg_L", route("L", "leg"), 30, 86, 0.014, 45)
keyframe_pulse("pulse_arm_L", route("L", "arm"), 14, 72, 0.014, 45)

# brain glows briefly when the main pulse arrives (real brain mesh, no extra object)
_be = brain_mat.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"]
for f, v in ((F_A0, 0.12), (A_PULSE1 - 3, 0.12), (A_PULSE1 + 5, 2.4), (A_PULSE1 + 24, 0.3), (F_B1, 0.3)):
    _be.default_value = v
    _be.keyframe_insert("default_value", frame=f)

# ---------------------------------------------------------------- shot B: neuron (offset)
# Neuron axis runs along world +Z so it fills the tall 9:16 frame; the signal travels upward.
OFF = Vector((12, 0, 0))


def W(x, y=0.0, z=0.0):
    """Neuron-local (axis x, sideways y, z) -> world, axis mapped to +Z."""
    return OFF + Vector((y, z, x))


soma_mat = additive_glass_mat("soma", (0.6, 0.5, 0.95, 1), 0.3, 1.8)
dend_mat = emission_mat("dendrite", (0.5, 0.45, 0.9, 1), 0.9)
axon_mat = emission_mat("axon", (0.2, 0.8, 0.95, 1), 1.6)
myelin_mat = additive_glass_mat("myelin", (0.95, 0.78, 0.48, 1), 0.28, 1.6)
sphere("soma", W(-0.95), 0.13, soma_mat, seg=32)
for i, (dy, dz) in enumerate(((0.28, 0.2), (0.3, -0.15), (-0.25, 0.25), (-0.28, -0.2), (0.0, 0.34))):
    base = W(-1.0)
    tip = W(-1.0 - 0.28, dy, dz)
    mid = W(-1.0 - 0.12, dy * 0.45, dz * 0.45 + 0.03)
    tube(f"dendrite{i}", Path([tuple(base), tuple(mid), tuple(tip)]), 0.012, dend_mat)
    sphere(f"dtip{i}", tip, 0.018, dend_mat, seg=12)

AX0, AX1 = -0.82, 1.98
tube("axon", Path([tuple(W(AX0)), tuple(W(AX1))]), 0.018, axon_mat)
SHEATH_LEN, PITCH, SHEATH_START, N_SHEATH = 0.34, 0.39, -0.58, 6
node_x = []
ring_mats = []
for k in range(N_SHEATH):
    x0 = SHEATH_START + k * PITCH
    bpy.ops.mesh.primitive_cylinder_add(radius=0.052, depth=SHEATH_LEN, vertices=40,
                                        location=tuple(W(x0 + SHEATH_LEN / 2)))
    sh = bpy.context.object
    sh.name = f"myelin{k}"
    sh.data.materials.append(myelin_mat)
    bpy.ops.object.shade_smooth()
    nx = x0 + SHEATH_LEN + (PITCH - SHEATH_LEN) / 2
    node_x.append(nx)
    rm = emission_mat(f"node{k}_m", (1.0, 0.75, 0.35, 1), 0.5)
    ring_mats.append(rm)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.03, minor_radius=0.008, location=tuple(W(nx)))
    r = bpy.context.object
    r.name = f"node_ring{k}"
    r.data.materials.append(rm)
# terminal branches
for i, (dy, dz) in enumerate(((0.12, 0.09), (0.14, -0.08), (-0.12, 0.06))):
    tip = W(AX1 + 0.2, dy, dz)
    tube(f"term{i}", Path([tuple(W(AX1)), tuple(W(AX1 + 0.1, dy * 0.5, dz * 0.5)), tuple(tip)]), 0.01, axon_mat)
    sphere(f"bulb{i}", tip, 0.03, emission_mat(f"bulb{i}_m", (0.3, 0.9, 1.0, 1), 2.2), seg=16)

# saltatory pulse: quick hops between nodes, short dwell with a flash
stops = [AX0 + 0.05] + node_x + [AX1 - 0.02]
B_T0, B_T1 = F_B0 + 6, F_B1 - 6
span = (B_T1 - B_T0) / (len(stops) - 1)
pm = emission_mat("pulseB_m", (1.0, 0.78, 0.45, 1), 40)
pb = sphere("pulse_neuron", W(stops[0]), 0.03, pm, seg=20)


def pulse_x(f):
    if f <= B_T0:
        return stops[0]
    if f >= B_T1:
        return stops[-1]
    i = min(int((f - B_T0) // span), len(stops) - 2)
    u = ((f - B_T0) - i * span) / span
    move = smoothstep(u / 0.45)  # hop in the first 45 % of each interval
    return lerp(stops[i], stops[i + 1], move)


for f in range(F_B0, F_B1 + 1):
    pb.location = W(pulse_x(f))
    pb.keyframe_insert("location", frame=f)
# ring flashes when the pulse reaches each node
for k, rm in enumerate(ring_mats):
    arrive = B_T0 + (k + 1) * span - 0.55 * span + 0.45 * span
    inp = rm.node_tree.nodes["Emission"].inputs[1]
    for f, v in ((F_B0, 0.5), (arrive - 2, 0.5), (arrive + 1, 14.0), (arrive + 9, 0.5), (F_B1, 0.5)):
        inp.default_value = v
        inp.keyframe_insert("default_value", frame=f)

# ---------------------------------------------------------------- cameras
def make_cam(name, lens=50):
    cd = bpy.data.cameras.new(name)
    cd.lens = lens
    cd.sensor_fit = "VERTICAL"
    cd.sensor_height = 36
    co = bpy.data.objects.new(name, cd)
    scene.collection.objects.link(co)
    return co


camA, camB = make_cam("camA"), make_cam("camB")
tgtA = bpy.data.objects.new("tgtA", None)
tgtB = bpy.data.objects.new("tgtB", None)
scene.collection.objects.link(tgtA)
scene.collection.objects.link(tgtB)
for cam, tgt in ((camA, tgtA), (camB, tgtB)):
    c = cam.constraints.new("TRACK_TO")
    c.target, c.track_axis, c.up_axis = tgt, "TRACK_NEGATIVE_Z", "UP_Y"

body_centre = Vector((0, -0.10, 0.46))  # look low so the figure sits in the upper ~65 % of the frame
far_cam = Vector((1.69, -3.72, 0.61))
for f in range(F_A0, F_A1 + 1):
    t = (f - F_A0) / (F_A1 - F_A0)
    ppos = pulse_main.matrix_world.translation.copy() if False else main_route.at(
        smoothstep((f - A_PULSE0) / (A_PULSE1 - A_PULSE0)))
    near_cam = ppos + Vector((0.32, -0.50, 0.10))
    e_cam = smoothstep((t - 0.10) / 0.85)
    e_tgt = smoothstep((t - 0.22) / 0.70)
    camA.location = near_cam.lerp(far_cam, e_cam)
    tgtA.location = ppos.lerp(body_centre, e_tgt)
    camA.keyframe_insert("location", frame=f)
    tgtA.keyframe_insert("location", frame=f)

def px_smooth(f, k=14):
    vals = [pulse_x(max(F_B0, min(F_B1, f + d))) for d in range(-k, k + 1)]
    return sum(vals) / len(vals)


for f in range(F_B0, F_B1 + 1):
    t = (f - F_B0) / (F_B1 - F_B0)
    # aim ~0.11 m below the pulse so it rides about 38 % from the top, clear of the caption band
    fx = px_smooth(f, k=10) - 0.11
    camB.location = W(fx - 0.03, 0.16, -1.25 + 0.15 * t)
    tgtB.location = W(fx + 0.02, 0.0, 0.0)
    camB.keyframe_insert("location", frame=f)
    tgtB.keyframe_insert("location", frame=f)
camB.data.dof.use_dof = True
camB.data.dof.focus_object = pb
camB.data.dof.aperture_fstop = 8.0

scene.timeline_markers.clear()
mA = scene.timeline_markers.new("shotA", frame=F_A0)
mA.camera = camA
mB = scene.timeline_markers.new("shotB", frame=F_B0)
mB.camera = camB
scene.camera = camA

# ---------------------------------------------------------------- lights, world, render
for loc, e, col in (((1.8, -2.2, 3.0), 700, (1.0, 0.82, 0.66)), ((-2.2, -1.2, 1.2), 250, (0.55, 0.7, 1.0))):
    ld = bpy.data.lights.new("key", "AREA")
    ld.energy, ld.size, ld.color = e, 2.5, col
    lo = bpy.data.objects.new("key", ld)
    lo.location = loc
    scene.collection.objects.link(lo)
    c = lo.constraints.new("TRACK_TO")
    c.target, c.track_axis, c.up_axis = tgtA, "TRACK_NEGATIVE_Z", "UP_Y"
for loc, e, col in (((0.2, -1.6, 1.4), 120, (1.0, 0.85, 0.7)), ((-1.2, -1.0, -0.5), 50, (0.5, 0.7, 1.0))):
    ld = bpy.data.lights.new("keyB", "AREA")
    ld.energy, ld.size, ld.color = e, 1.5, col
    lo = bpy.data.objects.new("keyB", ld)
    lo.location = OFF + Vector(loc)
    scene.collection.objects.link(lo)
    c = lo.constraints.new("TRACK_TO")
    c.target, c.track_axis, c.up_axis = tgtB, "TRACK_NEGATIVE_Z", "UP_Y"

scene.world = bpy.data.worlds.new("w")
scene.world.use_nodes = True
bg = scene.world.node_tree.nodes["Background"]
bg.inputs[0].default_value = (0.010, 0.017, 0.035, 1)
bg.inputs[1].default_value = 1.0

r = scene.render
r.engine = "CYCLES"
r.resolution_x, r.resolution_y = 720, 1280
r.fps = FPS
r.image_settings.file_format = "PNG"
cy = scene.cycles
cy.device = "CPU"
cy.samples = 32
cy.use_adaptive_sampling = True
cy.use_denoising = False
cy.seed = 7
cy.use_animated_seed = True  # different, but repeatable, noise each frame
cy.max_bounces = 4
cy.diffuse_bounces = 2
cy.glossy_bounces = 2
cy.transmission_bounces = 2
cy.transparent_max_bounces = 16
scene.view_settings.view_transform = "Filmic"

# bloom via compositor glare
scene.use_nodes = True
nt = scene.node_tree
nt.nodes.clear()
rl = nt.nodes.new("CompositorNodeRLayers")
gl = nt.nodes.new("CompositorNodeGlare")
gl.glare_type, gl.quality, gl.threshold, gl.size, gl.mix = "FOG_GLOW", "MEDIUM", 1.0, 6, 0.0
co = nt.nodes.new("CompositorNodeComposite")
nt.links.new(rl.outputs["Image"], gl.inputs["Image"])
nt.links.new(gl.outputs["Image"], co.inputs["Image"])

bpy.ops.wm.save_as_mainfile(filepath=out_blend)
print("SAVED", out_blend, "objects:", len(bpy.data.objects))
