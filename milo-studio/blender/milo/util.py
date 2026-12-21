"""Shared helpers: arg parsing, scene reset, bmesh builders, math, keyframing."""
from __future__ import annotations
import sys, json, math, random
import bpy, bmesh
from mathutils import Vector, Matrix, Euler, Quaternion

def script_args() -> list[str]:
    return sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []

def parse(argv=None) -> dict:
    a = argv if argv is not None else script_args(); out, i = {}, 0
    while i < len(a):
        if a[i].startswith("--"):
            k = a[i][2:].replace("-", "_")
            if i + 1 < len(a) and not a[i + 1].startswith("--"): out[k] = a[i + 1]; i += 2
            else: out[k] = True; i += 1
        else: i += 1
    return out

def hex_rgba(h: str, a=1.0):
    h = h.lstrip("#"); r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    f = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4   # sRGB -> linear
    return (f(r), f(g), f(b), a)

def reset_scene():
    bpy.ops.wm.read_homefile(use_empty=True, use_factory_startup=True)
    sc = bpy.context.scene
    for c in list(bpy.data.collections): bpy.data.collections.remove(c)
    return sc

def collection(name: str, parent=None):
    c = bpy.data.collections.get(name) or bpy.data.collections.new(name)
    p = parent or bpy.context.scene.collection
    if c.name not in [x.name for x in p.children]:
        try: p.children.link(c)
        except RuntimeError: pass
    return c

def link(obj, coll=None):
    coll = coll or bpy.context.scene.collection
    for c in list(obj.users_collection): c.objects.unlink(obj)
    coll.objects.link(obj); return obj

def new_mesh_obj(name, bm, mat=None, coll=None, smooth=True, subsurf=0):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    if smooth: me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    ob = bpy.data.objects.new(name, me); link(ob, coll)
    if mat: ob.data.materials.append(mat)
    if subsurf:
        m = ob.modifiers.new("Subsurf", "SUBSURF"); m.levels = subsurf; m.render_levels = subsurf
    return ob

def ellipsoid(name, center, radii, mat=None, coll=None, seg=24, rings=16, subsurf=0, rot=(0, 0, 0)):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=1.0)
    bmesh.ops.scale(bm, vec=Vector(radii), verts=bm.verts)
    if any(rot): bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=Euler([math.radians(r) for r in rot]).to_matrix(), verts=bm.verts)
    bmesh.ops.translate(bm, vec=Vector(center), verts=bm.verts)
    return new_mesh_obj(name, bm, mat, coll, subsurf=subsurf)

def cone(name, base, tip, r0, r1, mat=None, coll=None, seg=16, subsurf=1):
    """Tapered capsule-ish cone from base to tip (rounded by subsurf)."""
    return tube(name, [base, tip], [r0, r1], mat, coll, sides=seg, subsurf=subsurf)

def tube(name, pts, radii, mat=None, coll=None, sides=12, subsurf=1, cap=True, flat=(1.0, 1.0), closed=False):
    """Tube along polyline with per-point radii; closed ends (rounded by subsurf)."""
    pts = [Vector(p) for p in pts]; bm = bmesh.new(); rings = []
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        ref = Vector((0, 0, 1)) if abs(t.z) < 0.95 else Vector((1, 0, 0))
        u = t.cross(ref).normalized(); v = t.cross(u).normalized()
        r = radii[i] if isinstance(radii, (list, tuple)) else radii
        rings.append([bm.verts.new(p + (u * math.cos(2 * math.pi * k / sides) * flat[0] + v * math.sin(2 * math.pi * k / sides) * flat[1]) * r) for k in range(sides)])
    pairs = list(zip(rings[:-1], rings[1:])) + ([(rings[-1], rings[0])] if closed else [])
    for a, b in pairs:
        for k in range(sides): bm.faces.new((a[k], a[(k + 1) % sides], b[(k + 1) % sides], b[k]))
    if cap and not closed:
        bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return new_mesh_obj(name, bm, mat, coll, subsurf=subsurf)

def smooth_cap_shell(name, center, radius, mat=None, coll=None, keep_above=-0.1, seg=20, rings=12):
    """Dome (upper part of a sphere) used for eyelids."""
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=radius)
    dele = [v for v in bm.verts if v.co.z < keep_above * radius]
    bmesh.ops.delete(bm, geom=dele, context="VERTS")
    bmesh.ops.translate(bm, vec=Vector(center), verts=bm.verts)
    ob = new_mesh_obj(name, bm, mat, coll)
    ob.modifiers.new("Solid", "SOLIDIFY").thickness = radius * 0.06
    return ob

def join(objs, name):
    if len(objs) == 1: objs[0].name = name; return objs[0]
    for o in bpy.context.view_layer.objects: o.select_set(False)
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join(); objs[0].name = name; return objs[0]

def apply_modifiers(ob, only=None):
    dg = bpy.context.evaluated_depsgraph_get()
    for m in list(ob.modifiers):
        if only and m.type not in only: continue
        bpy.context.view_layer.objects.active = ob
        try: bpy.ops.object.modifier_apply(modifier=m.name)
        except RuntimeError: pass

def set_active(ob):
    for o in bpy.context.view_layer.objects: o.select_set(False)
    bpy.context.view_layer.objects.active = ob; ob.select_set(True)

def deg(*v): return tuple(math.radians(x) for x in v)

class Rng:
    """Deterministic RNG wrapper."""
    def __init__(self, seed): self.r = random.Random(seed)
    def f(self, a=0, b=1): return self.r.uniform(a, b)

def fcurves(idblock):
    ad = idblock.animation_data
    if not ad or not ad.action: return []
    act = ad.action
    try:  # Blender 4.4+/5.x layered actions
        from bpy_extras import anim_utils
        slot = ad.action_slot
        cb = anim_utils.action_get_channelbag_for_slot(act, slot)
        return list(cb.fcurves) if cb else []
    except Exception:
        return list(act.fcurves)

def set_interp(idblock, interp="BEZIER"):
    for fc in fcurves(idblock):
        for kp in fc.keyframe_points:
            kp.interpolation = interp
            if interp == "BEZIER": kp.handle_left_type = kp.handle_right_type = "AUTO_CLAMPED"

def ring_path(center, R, axis="y", n=24, phase=0.0):
    """Closed circle path (for torus-like tubes: glasses, collars). axis = normal axis."""
    c = Vector(center); pts = []
    for i in range(n):
        a = 2 * math.pi * i / n + phase; x, y = math.cos(a) * R, math.sin(a) * R
        pts.append(c + (Vector((x, 0, y)) if axis == "y" else Vector((x, y, 0)) if axis == "z" else Vector((0, x, y))))
    return pts

def seg_dist(p, a, b):
    ab = b - a; t = max(0.0, min(1.0, (p - a).dot(ab) / max(ab.length_squared, 1e-12))); return (p - (a + ab * t)).length

def bone_parent(ob, rig, bone_name):
    """Parent `ob` to a bone, preserving its current world transform (rest pose)."""
    world = ob.matrix_world.copy()
    ob.parent = rig; ob.parent_type = "BONE"; ob.parent_bone = bone_name
    b = rig.data.bones[bone_name]
    rest = rig.matrix_world @ b.matrix_local @ Matrix.Translation((0, b.length, 0))
    ob.matrix_parent_inverse = rest.inverted(); ob.matrix_world = world
