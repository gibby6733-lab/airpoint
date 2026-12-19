"""Build the full ~69 s film (Phase 5) as one .blend.

Run:
  blender -b -P src/build_film.py -- <obj_dir> <element_parts.txt> <out.blend>

Timeline (24 fps, frame = round(t*24)+1; film time includes the +0.4 s voice offset):
  body (0-13 s) | neuron field (13-18.3) | one neuron (18.3-28.8) | synapse (28.8-37.7)
  body: sensory/motor (37.7-46.3) | reflex (46.3-51.4) | body: autonomic + close (51.4-69)
Each scene lives at its own x-offset so lights never interfere. One camera per scene, bound
by timeline markers. Only skin, brain, heart and stomach come from BodyParts3D (CC BY 4.0);
nerves, spinal cord, neurons, synapse and the reflex arc are SIMPLIFIED code-built illustrations.
"""
import os
import sys
import csv
import math
import random

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bpy
from mathutils import Vector
from scene_lib import (smoothstep, lerp, emission_mat, glass_rim_mat, diffuse_mat, additive_glass_mat,
                       add_emission_mat, key_strength, key_color, Path, tube, sphere)

obj_dir, parts_file, out_blend = sys.argv[sys.argv.index("--") + 1:][:3]
FPS = 24


def fr(t):
    return int(round(t * FPS)) + 1


END = fr(69.0) - 1
tiny = (1e-4, 1e-4, 1e-4)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = FPS
scene.frame_start, scene.frame_end = 1, END


def link(o):
    if o.name not in scene.collection.objects:
        scene.collection.objects.link(o)
    return o


def make_cam(name, lens=50):
    cd = bpy.data.cameras.new(name)
    cd.lens = lens
    cd.sensor_fit = "VERTICAL"
    cd.sensor_height = 36
    co = bpy.data.objects.new(name, cd)
    link(co)
    tg = bpy.data.objects.new(name + "_tgt", None)
    link(tg)
    c = co.constraints.new("TRACK_TO")
    c.target, c.track_axis, c.up_axis = tg, "TRACK_NEGATIVE_Z", "UP_Y"
    return co, tg


def key_cam(cam, tgt, f0, f1, fn):
    for f in range(f0, f1 + 1):
        loc, tl = fn(f)
        cam.location, tgt.location = loc, tl
        cam.keyframe_insert("location", frame=f)
        tgt.keyframe_insert("location", frame=f)


def add_lights(off, target, specs):
    for loc, e, col, size in specs:
        ld = bpy.data.lights.new("L", "AREA")
        ld.energy, ld.size, ld.color = e, size, col
        lo = bpy.data.objects.new("L", ld)
        lo.location = off + Vector(loc)
        link(lo)
        c = lo.constraints.new("TRACK_TO")
        c.target, c.track_axis, c.up_axis = target, "TRACK_NEGATIVE_Z", "UP_Y"


def pulse(name, at, wins, size, strength, color):
    """Glowing dot moving along at(u), u in 0..1, during each (f0, f1) window; invisible otherwise."""
    mat = emission_mat(name + "_m", color, strength)
    ob = sphere(name, at(0.0), size, mat, seg=16)
    ob.scale = tiny
    ob.keyframe_insert("scale", frame=1)
    for f0, f1 in wins:
        ob.scale = tiny
        ob.keyframe_insert("scale", frame=max(1, f0 - 1))
        for f in range(f0, f1 + 1):
            ob.location = at(smoothstep((f - f0) / max(1, f1 - f0)))
            ob.scale = (1, 1, 1)
            ob.keyframe_insert("location", frame=f)
            ob.keyframe_insert("scale", frame=f)
        ob.scale = tiny
        ob.keyframe_insert("scale", frame=f1 + 1)
    return ob


def W_(ob_list, parent):
    bpy.context.view_layer.update()
    inv = parent.matrix_world.inverted()
    for o in ob_list:
        o.parent = parent
        o.matrix_parent_inverse = inv


# ================================================================ atlas parts
WANT = {"FMA7163": "skin", "FMA50801": "brain", "FMA7088": "heart", "FMA7148": "stomach"}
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
heart_mat = additive_glass_mat("heart", (1.0, 0.28, 0.25, 1), 0.28, 2.2)
stomach_mat = additive_glass_mat("stomach", (1.0, 0.72, 0.38, 1), 0.28, 2.2)
MATS = {"skin": skin_mat, "brain": brain_mat, "heart": heart_mat, "stomach": stomach_mat}
root = bpy.data.objects.new("bp3d_root", None)
link(root)
root.rotation_euler = (-math.pi / 2, 0, 0)  # BodyParts3D comes in head-down
atlas = {k: [] for k in WANT.values()}
for fma, label in WANT.items():
    for fj in files[fma]:
        before = set(bpy.data.objects)
        bpy.ops.wm.obj_import(filepath=f"{obj_dir}/{fj}.obj")
        for o in set(bpy.data.objects) - before:
            o.data.materials.clear()
            o.data.materials.append(MATS[label])
            o.scale = (0.001, 0.001, 0.001)
            o.parent = root
            atlas[label].append(o)
bpy.context.view_layer.update()

# heart & stomach: re-parent to scale-animated group empties placed at their centres
HEART_C, STOM_C = Vector((0.022, -0.123, 1.227)), Vector((0.038, -0.138, 1.098))
groups = {}
for label, c in (("heart", HEART_C), ("stomach", STOM_C)):
    g = bpy.data.objects.new(label + "_grp", None)
    g.location = c
    link(g)
    bpy.context.view_layer.update()
    for o in atlas[label]:
        o.parent = g
        o.matrix_parent_inverse = g.matrix_world.inverted() @ root.matrix_world
        # world = g.world @ inv(g.world) @ root.world @ local  == unchanged
    groups[label] = g

# ================================================================ BODY scene (origin)
nerve_mat = emission_mat("nerve", (0.2, 0.85, 0.9, 1), 1.6)
cord_mat = emission_mat("cord", (0.25, 0.9, 0.95, 1), 2.2)
CORD_PTS = [(0, -0.040, 1.00), (0, -0.020, 1.10), (0, -0.020, 1.22),
            (0, -0.035, 1.33), (0, -0.058, 1.45), (0, -0.066, 1.50)]
cord = Path(CORD_PTS)
tube("spinal_cord_simplified", cord, 0.0065, cord_mat)


def limb(side, kind):
    s = -1 if side == "R" else 1  # person's right hand is at -x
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


def route(side, kind):
    pts = limb(side, kind)
    tail = [(0, -0.058, 1.45), (0, -0.066, 1.50), (0, -0.07, 1.56)] if kind == "arm" else CORD_PTS[1:] + [(0, -0.07, 1.56)]
    return Path(pts + tail)


# small peripheral branches (fade in during "nerves branching out")
branch_mat = add_emission_mat("branch_m", (0.25, 0.9, 0.95, 1), 0.0)
random.seed(11)
for (side, kind), p in limb_paths.items():
    for fr_ in (0.3, 0.5, 0.7):
        for sgn in (-1, 1):
            a, b = p.at(fr_), p.at(min(1.0, fr_ + 0.03))
            tdir = (b - a).normalized()
            side_v = tdir.cross(Vector((0, 1, 0))).normalized() * sgn
            d = side_v * random.uniform(0.04, 0.07) + Vector((0, -0.015, 0))
            tube("branch", Path([tuple(a), tuple(a + d * 0.5 + tdir * 0.02), tuple(a + d)]), 0.0024, branch_mat)
key_strength(branch_mat, [(1, 0.0), (fr(8.1), 0.0), (fr(9.6), 1.3), (fr(13.0), 1.3), (END, 1.3)])

# CNS / PNS emphasis (strengths of the shared materials)
key_strength(cord_mat, [(1, 2.2), (fr(3.9), 2.2), (fr(5.0), 5.0), (fr(7.6), 5.0), (fr(8.6), 1.2),
                        (fr(12.8), 1.2), (fr(14.0), 2.2), (END, 2.2)])
key_strength(nerve_mat, [(1, 1.6), (fr(3.9), 1.6), (fr(5.0), 0.5), (fr(7.6), 0.5), (fr(8.6), 3.2),
                         (fr(12.8), 3.2), (fr(14.0), 1.6), (END, 1.6)])
_be = brain_mat.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"]
for f, v in ((1, 0.12), (62 - 3, 0.12), (62 + 5, 2.4), (62 + 24, 0.3), (fr(3.9), 0.3), (fr(5.0), 1.3),
             (fr(7.6), 1.3), (fr(8.6), 0.15), (END, 0.15)):
    _be.default_value = v
    _be.keyframe_insert("default_value", frame=f)

# hook pulses (as in the approved motion test)
main_route = route("R", "arm")
A_PULSE0, A_PULSE1 = 1, 62
pulse("pulse_main", main_route.at, [(A_PULSE0, A_PULSE1)], 0.017, 60, (1.0, 0.78, 0.45, 1))
pulse("pulse_leg_R", route("R", "leg").at, [(22, 78)], 0.014, 45, (1.0, 0.78, 0.45, 1))
pulse("pulse_leg_L", route("L", "leg").at, [(30, 86)], 0.014, 45, (1.0, 0.78, 0.45, 1))
pulse("pulse_arm_L", route("L", "arm").at, [(14, 72)], 0.014, 45, (1.0, 0.78, 0.45, 1))

# PNS: outward pulses along the limbs (command direction), 8.1-13 s
OUT = (1.0, 0.55, 0.2, 1)
for i, (side, kind) in enumerate((("R", "arm"), ("L", "arm"), ("R", "leg"), ("L", "leg"))):
    rt = route(side, kind)
    t0 = 8.5 + 0.35 * i
    pulse(f"out_{side}{kind}", lambda u, rt=rt: rt.at(1 - u), [(fr(t0), fr(t0 + 2.3))], 0.014, 45, OUT)

# sensory (teal, hand -> brain) and motor (orange, brain -> hand), 37.7-46.3 s
TEAL = (0.3, 0.95, 0.9, 1)
arm_R = route("R", "arm")
pulse("sens", arm_R.at, [(fr(t), fr(t + 1.7)) for t in (37.9, 38.9, 39.9)], 0.016, 55, TEAL)
pulse("motor", lambda u: arm_R.at(1 - u), [(fr(t), fr(t + 1.7)) for t in (42.4, 43.4, 44.4)], 0.016, 55, OUT)
muscle_mat = add_emission_mat("muscle_m", (1.0, 0.5, 0.2, 1), 0.0)
mus = sphere("forearm_muscle_glow", (-0.245, -0.09, 0.97), 1.0, muscle_mat, seg=20)
mus.scale = (0.03, 0.03, 0.12)
mk = []
for t in (42.4, 43.4, 44.4):
    a = fr(t + 1.7)
    mk += [(a - 2, 0.0), (a + 2, 5.0), (a + 14, 0.0)]
key_strength(muscle_mat, [(1, 0.0)] + mk + [(END, 0.0)])

# autonomic nerves: sympathetic from the thoracic cord, vagus (parasympathetic) from the brainstem
sym_mat = add_emission_mat("sympathetic_m", (0.5, 0.9, 0.9, 1), 0.0)
para_mat = add_emission_mat("vagus_m", (0.5, 0.9, 0.9, 1), 0.0)
sym_heart = Path([(0, -0.025, 1.24), (0.012, -0.07, 1.25), tuple(HEART_C + Vector((0.0, 0.03, 0.0)))])
sym_stom = Path([(0, -0.03, 1.15), (0.02, -0.09, 1.12), tuple(STOM_C + Vector((0.0, 0.03, 0.0)))])
vag_heart = Path([(0.012, -0.075, 1.50), (0.04, -0.09, 1.38), (0.06, -0.11, 1.28), tuple(HEART_C + Vector((0.03, 0.0, 0.03)))])
vag_stom = Path([(0.012, -0.075, 1.50), (0.045, -0.095, 1.38), (0.075, -0.125, 1.22), tuple(STOM_C + Vector((0.04, 0.0, 0.04)))])
for nm, p, m in (("sym_h", sym_heart, sym_mat), ("sym_s", sym_stom, sym_mat),
                 ("vag_h", vag_heart, para_mat), ("vag_s", vag_stom, para_mat)):
    tube(nm, p, 0.0035, m)
NEUT = (0.5, 0.9, 0.9, 1)
ORG, GRN = (1.0, 0.5, 0.15, 1), (0.35, 1.0, 0.6, 1)
t_sym, t_para, t_end = 56.8, 60.0, 63.9
key_strength(sym_mat, [(1, 0.0), (fr(51.5), 0.0), (fr(53.2), 1.6), (fr(t_sym - 0.1), 1.6), (fr(t_sym + 0.4), 4.0),
                       (fr(t_para), 4.0), (fr(t_para + 0.8), 0.5), (fr(t_end), 0.5), (fr(t_end + 1.2), 0.0), (END, 0.0)])
key_color(sym_mat, [(1, NEUT), (fr(t_sym - 0.1), NEUT), (fr(t_sym + 0.4), ORG), (END, ORG)])
key_strength(para_mat, [(1, 0.0), (fr(51.5), 0.0), (fr(53.2), 1.6), (fr(t_para - 0.1), 1.6), (fr(t_para + 0.4), 4.0),
                        (fr(t_end), 4.0), (fr(t_end + 1.2), 0.0), (END, 0.0)])
key_color(para_mat, [(1, NEUT), (fr(t_para - 0.1), NEUT), (fr(t_para + 0.4), GRN), (END, GRN)])
for nm, p in (("symp_h", sym_heart), ("symp_s", sym_stom)):
    t = t_sym + 0.2
    ws = []
    while t < t_para - 1.2:
        ws.append((fr(t), fr(t + 1.0)))
        t += 0.8
    pulse(nm, p.at, ws, 0.011, 50, ORG)
for nm, p in (("vagus_h", vag_heart), ("vagus_s", vag_stom)):
    t = t_para + 0.3
    ws = []
    while t < t_end - 1.2:
        ws.append((fr(t), fr(t + 1.3)))
        t += 1.2
    pulse(nm, p.at, ws, 0.011, 40, GRN)

# heart & stomach appear, beat / move
for label, g in groups.items():
    g.scale = tiny
    g.keyframe_insert("scale", frame=1)
    for f, v in ((fr(52.8), 1e-4), (fr(53.9), 1.0), (fr(64.0), 1.0), (fr(65.0), 1e-4)):
        s = (v, v, v)
        g.scale = s
        g.keyframe_insert("scale", frame=f)
    g.scale = tiny
    g.keyframe_insert("scale", frame=END)


def period_heart(t):
    if t < t_sym:
        return 1.0
    if t < t_sym + 0.6:
        return lerp(1.0, 0.62, smoothstep((t - t_sym) / 0.6))
    if t < t_para:
        return 0.62
    if t < t_para + 1.0:
        return lerp(0.62, 1.15, smoothstep((t - t_para) / 1.0))
    return 1.15


phase = 0.0
for f in range(fr(53.9), fr(64.0) + 1):
    t = (f - 1) / FPS
    phase += (1 / FPS) / period_heart(t)
    ph = phase % 1.0
    beat = math.exp(-((ph - 0.05) / 0.07) ** 2) + 0.55 * math.exp(-((ph - 0.30) / 0.09) ** 2)
    s = 1.0 + 0.075 * beat
    groups["heart"].scale = (s, s, s)
    groups["heart"].keyframe_insert("scale", frame=f)
    ps = (t - 53.9) / 3.4 if t < t_sym else 0
    if t < t_sym:
        per, amp = 3.2, 0.03
    elif t < t_para:
        per, amp = 4.6, 0.015
    else:
        per, amp = 2.2, 0.05
    s2 = 1.0 + amp * math.sin(2 * math.pi * (t - 53.9) / per)
    groups["stomach"].scale = (s2, s2, s2 * (1 + 0.5 * (s2 - 1)))
    groups["stomach"].keyframe_insert("scale", frame=f)

# close: many pulses along every route (64.1-68)
for i, (side, kind) in enumerate((("R", "arm"), ("L", "arm"), ("R", "leg"), ("L", "leg"))):
    rt = route(side, kind)
    ws = [(fr(64.1 + 0.9 * k + 0.2 * i), fr(64.1 + 0.9 * k + 0.2 * i + 1.6)) for k in range(4)]
    pulse(f"close_{side}{kind}", rt.at, ws, 0.014, 45, (1.0, 0.78, 0.45, 1))

# body camera
body_centre = Vector((0, -0.10, 0.46))
far_cam = Vector((1.69, -3.72, 0.61))
AZ0 = math.atan2(1.69, 3.72)


def body_cam(f):
    t = (f - 1) / FPS
    if f <= 96:
        tt = (f - 1) / 95
        ppos = main_route.at(smoothstep((f - A_PULSE0) / (A_PULSE1 - A_PULSE0)))
        near = ppos + Vector((0.32, -0.50, 0.10))
        e_cam = smoothstep((tt - 0.10) / 0.85)
        e_tgt = smoothstep((tt - 0.22) / 0.70)
        return near.lerp(far_cam, e_cam), ppos.lerp(body_centre, e_tgt)
    az = AZ0 + 0.20 * math.sin(2 * math.pi * (t - 4.0) / 40.0)
    w_sm = smoothstep((t - 37.2) / 1.0) * (1 - smoothstep((t - 46.0) / 1.0))
    w_au = smoothstep((t - 51.4) / 1.8) * (1 - smoothstep((t - 63.9) / 1.6))
    dist = 4.09
    dist = lerp(dist, 3.6, w_sm)
    dist = lerp(dist, 2.05, w_au)
    el = lerp(0.037, 0.07, w_au)
    tgt = body_centre.lerp(Vector((0.02, -0.12, 1.12)), w_au).lerp(Vector((0, -0.10, 0.62)), w_sm)
    pos = tgt + Vector((dist * math.sin(az) * math.cos(el), -dist * math.cos(az) * math.cos(el), dist * math.sin(el)))
    return pos, tgt


camBody, tgtBody = make_cam("camBody")
key_cam(camBody, tgtBody, 1, END, body_cam)
lightT = bpy.data.objects.new("lightT", None)
lightT.location = (0, -0.1, 0.9)
link(lightT)
add_lights(Vector((0, 0, 0)), lightT, [((1.8, -2.2, 3.0), 700, (1.0, 0.82, 0.66), 2.5),
                                      ((-2.2, -1.2, 1.2), 250, (0.55, 0.7, 1.0), 2.5)])

# ================================================================ FIELD scene (13.0-18.3 s)
OF = Vector((60, 0, 0))
random.seed(5)
somaF = emission_mat("fsoma", (0.6, 0.5, 0.95, 1), 0.9)
dendF = emission_mat("fdend", (0.5, 0.45, 0.9, 1), 0.5)
axonF = emission_mat("faxon", (0.2, 0.75, 0.95, 1), 0.6)
NF = 95
flashers = random.sample(range(NF), 26)
fl_t = {}
for i in range(NF):
    c = OF + Vector((random.uniform(-0.40, 0.40), random.uniform(0.0, 2.0), random.uniform(-0.62, 0.62)))
    r = random.uniform(0.020, 0.034)
    if i in flashers:
        sm = emission_mat(f"fs{i}", (0.6, 0.5, 0.95, 1), 0.9)
        am = emission_mat(f"fa{i}", (0.2, 0.75, 0.95, 1), 0.9)
        t0 = random.uniform(13.4, 17.2)
        a = fr(t0)
        key_strength(sm, [(1, 0.9), (a - 1, 0.9), (a + 2, 12.0), (a + 14, 0.9), (END, 0.9)])
        key_strength(am, [(1, 0.9), (a + 3, 0.9), (a + 7, 8.0), (a + 18, 0.9), (END, 0.9)])
    else:
        sm, am = somaF, axonF
    sphere(f"fsoma{i}", c, r, sm, seg=12)
    for _ in range(random.randint(3, 5)):
        d = Vector((random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, 1))).normalized() * random.uniform(0.05, 0.10)
        mid = c + d * 0.5 + Vector((random.uniform(-.01, .01), random.uniform(-.01, .01), random.uniform(-.01, .01)))
        tube("fd", Path([tuple(c), tuple(mid), tuple(c + d)]), 0.0022, dendF)
    ad = Vector((random.gauss(0, 1), random.gauss(0, 0.5), random.gauss(0, 1))).normalized() * random.uniform(0.10, 0.22)
    tube("fa", Path([tuple(c), tuple(c + ad * 0.5 + Vector((0.02, 0, 0.02))), tuple(c + ad)]), 0.0028, am)


def field_cam(f):
    u = (f - fr(13.0)) / (fr(18.3) - fr(13.0))
    e = smoothstep(u) * 0.35 + u * 0.65
    x = 0.05 * math.sin(u * 3.0)
    z = lerp(-0.08, 0.10, u)
    cam = OF + Vector((x, lerp(-0.7, 0.5, e), z))
    return cam, cam + Vector((0, 1.0, 0.02))


camF, tgtF = make_cam("camF")
key_cam(camF, tgtF, fr(13.0), fr(18.3) - 1, field_cam)
camF.data.dof.use_dof = True
camF.data.dof.aperture_fstop = 5.6
camF.data.dof.focus_distance = 0.9
add_lights(OF, tgtF, [((0.3, -0.5, 0.5), 150, (1.0, 0.9, 0.8), 1.5), ((-0.4, 0.5, -0.3), 80, (0.6, 0.7, 1.0), 1.5)])

# ================================================================ NEURON scene (18.3-28.8 s)
OFF = Vector((120, 0, 0))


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
node_x, ring_mats = [], []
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
    r_ = bpy.context.object
    r_.name = f"node_ring{k}"
    r_.data.materials.append(rm)
for i, (dy, dz) in enumerate(((0.12, 0.09), (0.14, -0.08), (-0.12, 0.06))):
    tip = W(AX1 + 0.2, dy, dz)
    tube(f"term{i}", Path([tuple(W(AX1)), tuple(W(AX1 + 0.1, dy * 0.5, dz * 0.5)), tuple(tip)]), 0.01, axon_mat)
    sphere(f"bulb{i}", tip, 0.03, emission_mat(f"bulb{i}_m", (0.3, 0.9, 1.0, 1), 2.2), seg=16)

F_N0, F_N1 = fr(18.3), fr(28.8) - 1
stops = [AX0 + 0.05] + node_x + [AX1 - 0.02]
B_T0, B_T1 = fr(18.9), fr(28.2)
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
    return lerp(stops[i], stops[i + 1], smoothstep(u / 0.45))


for f in range(F_N0, F_N1 + 1):
    pb.location = W(pulse_x(f))
    pb.keyframe_insert("location", frame=f)
pb.scale = tiny
pb.keyframe_insert("scale", frame=1)
pb.scale = (1, 1, 1)
pb.keyframe_insert("scale", frame=F_N0 - 1)
pb.keyframe_insert("scale", frame=F_N1)
pb.scale = tiny
pb.keyframe_insert("scale", frame=F_N1 + 2)
for k, rm in enumerate(ring_mats):
    arrive = B_T0 + (k + 1) * span - 0.55 * span + 0.45 * span
    key_strength(rm, [(1, 0.5), (int(arrive) - 2, 0.5), (int(arrive) + 1, 14.0), (int(arrive) + 9, 0.5), (END, 0.5)])


def px_smooth(f, k=10):
    vals = [pulse_x(max(F_N0, min(F_N1, f + d))) for d in range(-k, k + 1)]
    return sum(vals) / len(vals)


def neuron_cam(f):
    t = (f - F_N0) / (F_N1 - F_N0)
    fx = px_smooth(f) - 0.11
    return W(fx - 0.03, 0.16, -1.25 + 0.15 * t), W(fx + 0.02, 0.0, 0.0)


camN, tgtN = make_cam("camN")
key_cam(camN, tgtN, F_N0, F_N1, neuron_cam)
camN.data.dof.use_dof = True
camN.data.dof.focus_object = pb
camN.data.dof.aperture_fstop = 8.0
add_lights(OFF, tgtN, [((0.2, -1.6, 1.4), 120, (1.0, 0.85, 0.7), 1.5), ((-1.2, -1.0, -0.5), 50, (0.5, 0.7, 1.0), 1.5)])

# ================================================================ SYNAPSE scene (28.8-37.7 s)
OS = Vector((180, 0, 0))


def S(x, y=0.0, z=0.0):
    return OS + Vector((x, y, z))


F_S0, F_S1 = fr(28.8), fr(37.7) - 1
ax_s = additive_glass_mat("syn_axon", (0.25, 0.85, 1.0, 1), 0.35, 1.6)
pre_s = additive_glass_mat("syn_pre", (0.25, 0.85, 1.0, 1), 0.25, 1.9)
post_s = additive_glass_mat("syn_post", (0.65, 0.5, 0.95, 1), 0.25, 1.9)
tube("syn_axon", Path([tuple(S(0, 0, 1.25)), tuple(S(0, 0, 0.55))]), 0.07, ax_s)
pre = sphere("syn_terminal", S(0, 0, 0.38), 1.0, pre_s, seg=48)
pre.scale = (0.30, 0.30, 0.27)
post = sphere("syn_post", S(0, 0, -0.30), 1.0, post_s, seg=48)
post.scale = (0.46, 0.34, 0.18)
tg_glow_m = add_emission_mat("term_glow", (0.4, 0.95, 1.0, 1), 0.0)
tg = sphere("term_glow", S(0, 0, 0.38), 1.0, tg_glow_m, seg=24)
tg.scale = (0.25, 0.25, 0.22)
key_strength(tg_glow_m, [(1, 0.0), (fr(30.2), 0.0), (fr(30.6), 1.8), (fr(31.8), 0.3), (END, 0.3)])
po_glow_m = add_emission_mat("post_glow", (0.7, 0.55, 1.0, 1), 0.0)
pg = sphere("post_glow", S(0, 0, -0.30), 1.0, po_glow_m, seg=24)
pg.scale = (0.40, 0.28, 0.13)
key_strength(po_glow_m, [(1, 0.0), (fr(35.6), 0.0), (fr(37.3), 0.55), (END, 0.55)])
pulse("syn_ap", lambda u: S(0, 0, lerp(1.2, 0.5, u)), [(fr(29.0), fr(30.5))], 0.045, 40, (1.0, 0.78, 0.45, 1))

random.seed(21)
vm = emission_mat("vesicle_m", (1.0, 0.7, 0.3, 1), 1.2)
vesicles = []
for i in range(11):
    a = random.uniform(0, 2 * math.pi)
    rr = random.uniform(0.0, 0.16)
    p0 = S(rr * math.cos(a), rr * math.sin(a), random.uniform(0.28, 0.5))
    v = sphere(f"vesicle{i}", p0, 0.03, vm, seg=14)
    vesicles.append((v, p0))
    t_rel = random.uniform(31.6, 33.1)
    f0, f1 = fr(t_rel), fr(t_rel + 0.7)
    p1 = Vector((p0.x, p0.y, OS.z + 0.15))
    v.location = p0
    v.keyframe_insert("location", frame=1)
    v.scale = (1, 1, 1)
    v.keyframe_insert("scale", frame=1)
    v.keyframe_insert("location", frame=f0)
    v.keyframe_insert("scale", frame=f0)
    v.location = p1
    v.keyframe_insert("location", frame=f1)
    v.scale = (1, 1, 1)
    v.keyframe_insert("scale", frame=f1)
    v.scale = tiny
    v.keyframe_insert("scale", frame=f1 + 2)

recept = []
for i in range(14):
    a = 2 * math.pi * i / 14 + 0.3
    rr = 0.30 * (0.45 + 0.55 * ((i * 7) % 5) / 4)
    recept.append((rr * math.cos(a) * 0.9, rr * math.sin(a) * 0.65))
pm_ = emission_mat("nt_m", (1.0, 0.72, 0.3, 1), 7.0)
for i, (rx, ry) in enumerate(recept):
    rm = add_emission_mat(f"rec{i}_m", (0.6, 0.5, 1.0, 1), 0.5)
    rc = sphere(f"receptor{i}", S(rx, ry, -0.125), 1.0, rm, seg=14)
    rc.scale = (0.035, 0.035, 0.02)
    bind_f = None
    for j in range(5):
        t_r = random.uniform(33.0, 35.2)
        dur = random.uniform(1.3, 1.9)
        f0, f1 = fr(t_r), fr(t_r + dur)
        sx, sy = random.uniform(-0.13, 0.13), random.uniform(-0.13, 0.13)
        start = S(sx, sy, 0.14)
        end = S(rx + random.uniform(-0.02, 0.02), ry + random.uniform(-0.02, 0.02), -0.105 + 0.012 * j)
        ob = sphere(f"nt{i}_{j}", start, 0.011, pm_, seg=10)
        ob.scale = tiny
        ob.keyframe_insert("scale", frame=1)
        ob.keyframe_insert("scale", frame=max(1, f0 - 1))
        for f in range(f0, f1 + 1):
            u = (f - f0) / (f1 - f0)
            w = math.sin(u * math.pi) * 0.04
            ob.location = start.lerp(end, smoothstep(u)) + Vector((w * math.sin(7 * u + j), w * math.cos(5 * u + i), 0))
            ob.scale = (1, 1, 1)
            ob.keyframe_insert("location", frame=f)
            ob.keyframe_insert("scale", frame=f)
        if bind_f is None or f1 < bind_f:
            bind_f = f1
    key_strength(rm, [(1, 0.5), (bind_f - 2, 0.5), (bind_f + 2, 9.0), (bind_f + 20, 3.0), (END, 3.0)])


def syn_cam(f):
    t = (f - F_S0) / (F_S1 - F_S0)
    dist = lerp(2.0, 1.75, smoothstep(t))
    ang = 0.18 * math.sin(t * 3.0)
    return S(dist * math.sin(ang), -dist * math.cos(ang), lerp(0.22, 0.10, t)), S(0, 0, lerp(0.24, 0.10, t))


camS, tgtS = make_cam("camS")
key_cam(camS, tgtS, F_S0, F_S1, syn_cam)
add_lights(OS, tgtS, [((0.4, -1.2, 0.8), 120, (1.0, 0.85, 0.7), 1.5), ((-0.8, -0.8, -0.4), 50, (0.5, 0.7, 1.0), 1.5)])

# ================================================================ REFLEX scene (46.3-51.4 s)
OR = Vector((240, 0, 0))


def R(x, z, y=0.0):
    return OR + Vector((x, y, z))


F_R0, F_R1 = fr(46.3), fr(51.4) - 1
wm_ = additive_glass_mat("cord_white", (0.75, 0.85, 1.0, 1), 0.30, 1.5)
gm_ = additive_glass_mat("cord_grey", (0.6, 0.5, 0.95, 1), 0.45, 1.6)
bpy.ops.mesh.primitive_cylinder_add(radius=0.24, depth=0.06, vertices=64, location=tuple(R(-0.15, -0.55)),
                                    rotation=(math.pi / 2, 0, 0))
bpy.context.object.data.materials.append(wm_)
bpy.context.object.name = "cord_section_white"
for nm, (cx, cz, sx, sz) in {"wingL": (-0.23, -0.55, 0.08, 0.13), "wingR": (-0.07, -0.55, 0.08, 0.13),
                             "bridge": (-0.15, -0.55, 0.05, 0.06), "hornTL": (-0.25, -0.43, 0.04, 0.07),
                             "hornTR": (-0.05, -0.43, 0.04, 0.07), "hornBL": (-0.27, -0.66, 0.05, 0.05),
                             "hornBR": (-0.03, -0.66, 0.05, 0.05)}.items():
    g_ = sphere(nm, R(cx, cz), 1.0, gm_, seg=20)
    g_.scale = (sx, 0.03, sz)
sens_p = Path([tuple(R(0.17, 0.62)), tuple(R(0.12, 0.25)), tuple(R(-0.02, -0.20)), tuple(R(-0.06, -0.40))])
inter_p = Path([tuple(R(-0.06, -0.40)), tuple(R(-0.10, -0.50)), tuple(R(-0.06, -0.64))])
motor_p = Path([tuple(R(-0.06, -0.64)), tuple(R(0.15, -0.78)), tuple(R(0.34, -0.45)), tuple(R(0.30, 0.00)), tuple(R(0.24, 0.30))])
tube("sensory_nerve", sens_p, 0.008, nerve_mat)
tube("interneuron", inter_p, 0.007, emission_mat("inter_m", (0.7, 0.55, 1.0, 1), 1.4))
tube("motor_nerve", motor_p, 0.008, emission_mat("motor_nerve_m", (1.0, 0.65, 0.35, 1), 1.4))
PIV = bpy.data.objects.new("elbow_pivot", None)
PIV.location = R(0.20, 0.10)
link(PIV)
skinm = additive_glass_mat("arm_skin", (0.6, 0.8, 1.0, 1), 0.3, 1.6)
parts = []
fa = tube("forearm", Path([tuple(R(0.20, 0.10)), tuple(R(0.20, 0.72))]), 0.05, skinm)
parts.append(fa)
hd = sphere("hand", R(0.20, 0.80), 1.0, skinm, seg=24)
hd.scale = (0.075, 0.035, 0.11)
parts.append(hd)
for i, dx in enumerate((-0.05, -0.017, 0.017, 0.05)):
    parts.append(tube(f"finger{i}", Path([tuple(R(0.20 + dx, 0.88)), tuple(R(0.20 + dx * 1.3, 0.97))]), 0.011, skinm))
mus_m = add_emission_mat("reflex_muscle_m", (1.0, 0.5, 0.2, 1), 0.0)
mus2 = sphere("reflex_muscle", R(0.22, 0.34), 1.0, mus_m, seg=20)
mus2.scale = (0.045, 0.035, 0.16)
parts.append(mus2)
W_(parts, PIV)
orb_m = emission_mat("warm_orb_m", (1.0, 0.45, 0.12, 1), 6.0)
sphere("warm_object", R(-0.06, 0.88), 0.075, orb_m, seg=24)
T_S0, T_S1 = fr(47.0), fr(48.3)
T_I1, T_M1 = fr(48.9), fr(49.7)
pulse("reflex_sens", sens_p.at, [(T_S0, T_S1)], 0.02, 55, TEAL)
pulse("reflex_inter", inter_p.at, [(T_S1, T_I1)], 0.02, 55, (0.8, 0.65, 1.0, 1))
pulse("reflex_motor", motor_p.at, [(T_I1, T_M1)], 0.02, 55, OUT)
key_strength(mus_m, [(1, 0.0), (T_M1 - 2, 0.0), (T_M1 + 2, 5.0), (fr(50.6), 1.5), (END, 0.0)])
for f, a in ((1, 0.0), (fr(49.7), 0.0), (fr(50.5), 0.45), (END, 0.45)):
    PIV.rotation_euler = (0, a, 0)
    PIV.keyframe_insert("rotation_euler", frame=f)


def reflex_cam2(f):
    t = (f - F_R0) / (F_R1 - F_R0)
    dist = lerp(3.0, 2.7, smoothstep(t))
    return OR + Vector((0.05 * math.sin(t * 2), -dist, 0.12)), R(0.03, 0.12)


camR, tgtR = make_cam("camR")
key_cam(camR, tgtR, F_R0, F_R1, reflex_cam2)
add_lights(OR, tgtR, [((0.4, -2.0, 1.2), 150, (1.0, 0.85, 0.7), 2.0)])

# ================================================================ cameras bound by markers
scene.timeline_markers.clear()
for name, f, cam in (("body1", 1, camBody), ("field", fr(13.0), camF), ("neuron", fr(18.3), camN),
                     ("synapse", fr(28.8), camS), ("body2", fr(37.7), camBody), ("reflex", fr(46.3), camR),
                     ("body3", fr(51.4), camBody)):
    m = scene.timeline_markers.new(name, frame=f)
    m.camera = cam
scene.camera = camBody

# ================================================================ world, render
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
cy.use_animated_seed = True
cy.max_bounces = 4
cy.diffuse_bounces = 2
cy.glossy_bounces = 2
cy.transmission_bounces = 2
cy.transparent_max_bounces = 12
scene.view_settings.view_transform = "Filmic"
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
print("SAVED", out_blend, "objects:", len(bpy.data.objects), "END", END)
