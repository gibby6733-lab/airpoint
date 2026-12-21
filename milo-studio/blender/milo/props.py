"""Props + object ownership (hand-overs without visible jumps).

Ownership is a timeline of owners per prop: [(frame, "char:marker" | "world:anchor"), ...].
Each character owner becomes a ChildOf constraint whose inverse matrix is set at the hand-over frame so the
object's WORLD transform is continuous (no pop). World owners leave the object where it was.
"""
from __future__ import annotations
import math
import bpy, bmesh
from mathutils import Vector, Matrix
from . import materials as M
from .util import ellipsoid, tube, new_mesh_obj, link

MARKER_BONE = {"paw.L": "ATT_paw.L", "paw.R": "ATT_paw.R", "mouth": "ATT_mouth", "chest": "ATT_chest", "head": "ATT_head", "body": "ATT_body", "neck": "ATT_neck"}

def _box(name, size, mat, coll, loc=(0, 0, 0), bevel=0.0, subsurf=0):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0); bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    ob = new_mesh_obj(name, bm, mat, coll, smooth=bool(subsurf), subsurf=subsurf); ob.location = loc
    if bevel: b = ob.modifiers.new("Bevel", "BEVEL"); b.width = bevel; b.segments = 2
    return ob

def make_prop(ptype: str, pid: str, coll, scale: float = 1.0):
    """Returns (object, rest_offset). Prop origin = grip point."""
    s = scale
    if ptype in ("bread", "bread_loaf"):
        L, R = (0.075, 0.03) if ptype == "bread" else (0.18, 0.055)
        ob = ellipsoid(pid, (0, 0, 0), (L * .5 * s, R * s, R * .85 * s), M.bread_crust(f"{pid}.crust"), coll, 20, 12, 1)
        for k in range(3):   # score marks on the crust
            sc = ellipsoid(f"{pid}.score{k}", (0, 0, 0), (L * .08 * s, R * .1 * s, R * .06 * s), M.new(f"{pid}.score", "#E6C58A", .8), coll, 8, 6, 0)
            sc.location = ((k - 1) * L * .22 * s, 0, R * .8 * s); sc.parent = ob
        return ob
    if ptype == "scarf":
        mat = M.woven(f"{pid}.cloth", "#4F9FD9", 160)
        band = tube(f"{pid}", _ring((0, 0, 0), .105 * s, 28), [.017 * s] * 28, mat, coll, 10, 1, closed=True, cap=False, flat=(1.0, .55))
        ends = []
        for i, (dx, ln) in enumerate(((.045, .13), (.075, .09))):
            pts = [Vector((dx * s, -.095 * s, -.01 * s)), Vector((dx * s * 1.1, -.1 * s, -.06 * s)), Vector((dx * s * 1.3, -.095 * s, -.06 * s - ln * s * .6)), Vector((dx * s * 1.4, -.085 * s, -ln * s))]
            t = tube(f"{pid}.tail{i}", pts, [.016 * s, .018 * s, .019 * s, .018 * s], mat, coll, 8, 1, flat=(1, .3)); t.parent = band; ends.append(t)
            md = t.modifiers.new("Wind", "SIMPLE_DEFORM"); md.deform_method = "BEND"; md.deform_axis = "X"; md.angle = 0.0
        # frayed / torn edge on the faded scarf
        torn = ellipsoid(f"{pid}.torn", (0, 0, 0), (.012 * s, .004 * s, .02 * s), M.woven(f"{pid}.torn", "#6FA6CF", 90), coll, 6, 5, 0); torn.location = (.105 * s, -.085 * s, -.1 * s); torn.parent = band
        band["wind_mods"] = [e.name for e in ends]
        return band
    if ptype == "blanket":
        ob = _box(pid, (.34 * s, .26 * s, .03 * s), M.cloth(f"{pid}.cloth", "#C9785E", .95), coll, subsurf=2)
        for k in range(4):
            st = _box(f"{pid}.stripe{k}", (.34 * s, .02 * s, .032 * s), M.cloth(f"{pid}.st", "#F0D9B5"), coll); st.location = (0, (k - 1.5) * .06 * s, 0); st.parent = ob
        return ob
    if ptype in ("milk_bowl", "empty_bowl"):
        bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=12, radius=.07 * s)
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z > -.0], context="VERTS"); bmesh.ops.translate(bm, vec=(0, 0, .035 * s), verts=bm.verts)
        ob = new_mesh_obj(pid, bm, M.new(f"{pid}.ceramic", "#E8DCC4", .25, **{"coat_weight": .6}), coll, subsurf=1); ob.modifiers.new("Solid", "SOLIDIFY").thickness = .006 * s
        if ptype == "milk_bowl":
            mk = ellipsoid(f"{pid}.milk", (0, 0, 0), (.057 * s, .057 * s, .004 * s), M.milk(f"{pid}.milk"), coll, 20, 6, 0); mk.location = (0, 0, .0 * s); mk.parent = ob
        return ob
    if ptype == "shopping_bag":
        ob = _box(pid, (.09 * s, .05 * s, .11 * s), M.new(f"{pid}.kraft", "#E7D7B5", .9), coll, loc=(0, 0, -.05 * s), bevel=.004)
        h = tube(f"{pid}.handle", [Vector((-.03 * s, 0, .055 * s - .05 * s)), Vector((0, 0, .105 * s - .05 * s)), Vector((.03 * s, 0, .055 * s - .05 * s))], [.003 * s] * 3, M.new(f"{pid}.rope", "#9C6B3B", .8), coll, 6, 0); h.parent = ob
        return ob
    if ptype == "crate":
        ob = _box(pid, (.55 * s, .42 * s, .4 * s), M.wood(f"{pid}.w"), coll, loc=(0, 0, .2 * s), bevel=.01)
        for k in range(3):
            sl = _box(f"{pid}.slat{k}", (.57 * s, .02 * s, .09 * s), M.wood(f"{pid}.ws", "#6E4528"), coll); sl.location = (0, -.215 * s, (.07 + k * .13) * s); sl.parent = ob
        return ob
    if ptype == "door":     # origin at the hinge, door extends along +X
        ob = _box(pid, (.9 * s, .05 * s, 1.9 * s), M.wood(f"{pid}.w", "#5B3A22", .5), coll, loc=(0, 0, 0), bevel=.01); ob.location = (0, 0, 0)
        for me in ob.data.vertices: me.co.x += .45 * s; me.co.z += .95 * s
        knob = ellipsoid(f"{pid}.handle", (0, 0, 0), (.03 * s,) * 3, M.metal(f"{pid}.brass", "#C9A24B", .25), coll, 12, 8, 1); knob.location = (.8 * s, -.05 * s, .95 * s); knob.parent = ob
        return ob
    if ptype == "backpack":
        return ellipsoid(pid, (0, 0, 0), (.06, .035, .07), M.cloth(f"{pid}.c", "#D1514A"), coll, 14, 8, 1)
    return ellipsoid(pid, (0, 0, 0), (.04, .04, .04), M.new(f"{pid}.m", "#999999"), coll, 12, 8, 1)

def _ring(center, R, n):
    c = Vector(center); return [c + Vector((math.cos(2 * math.pi * i / n) * R, math.sin(2 * math.pi * i / n) * R * .92, 0)) for i in range(n)]

def marker_world_rest(rig, marker: str) -> Matrix:
    b = rig.data.bones[MARKER_BONE[marker]]; return rig.matrix_world @ b.matrix_local

def attach_initial(ob, rig, marker, own_idx=0, extra_offset=Vector((0, 0, 0)), rot=None):
    """Attach prop so it sits at the marker in the rest pose, then follows the bone rigidly."""
    bone = MARKER_BONE[marker]; P0 = marker_world_rest(rig, marker)
    ob.location = P0.translation + extra_offset; ob.rotation_euler = rot or (0, 0, 0)
    bpy.context.view_layer.update()
    c = ob.constraints.new("CHILD_OF"); c.name = f"OWN{own_idx}"; c.target = rig; c.subtarget = bone
    c.inverse_matrix = P0.inverted(); return c

def build_ownership(ob, world, timeline: list[tuple[int, str]], frame_start: int, frame_end: int):
    """timeline: [(frame, owner), ...] first entry = initial owner. Must be called AFTER animation is flushed."""
    sc = bpy.context.scene; timeline = sorted(timeline, key=lambda t: t[0]); rigs = {}
    n = 0; cons: list[tuple[int, bpy.types.Constraint | None, int, int]] = []   # (idx, constraint, start, end)
    first_f, first_o = timeline[0]; kind, ref = first_o.split(":", 1)
    if kind == "char":
        cid, marker = ref.split(":"); rig = world.rig_of(cid)
        c = attach_initial(ob, rig, marker, 0, world.grip_offset(ob), world.grip_rot(ob, marker)); cons.append((0, c, frame_start, None))
    else:
        ob.location = Vector(world.resolve(ref)); cons.append((0, None, frame_start, None))
    basis_keys = []
    for i, (f, owner) in enumerate(timeline[1:], 1):
        sc.frame_set(f)    # evaluate world transform under the previous owner
        W = ob.matrix_world.copy(); kind, ref = owner.split(":", 1)
        prev_idx, prev_c, ps, _ = cons[-1]
        if prev_c: prev_c.influence = 1.0
        if kind == "char":
            cid, marker = ref.split(":"); rig = world.rig_of(cid)
            basis = Matrix.LocRotScale(ob.location, ob.rotation_euler, ob.scale)
            c = ob.constraints.new("CHILD_OF"); c.name = f"OWN{i}"; c.target = rig; c.subtarget = MARKER_BONE[marker]; c.influence = 0.0
            sc.frame_set(f); P = rig.matrix_world @ rig.pose.bones[MARKER_BONE[marker]].matrix
            c.inverse_matrix = P.inverted() @ W @ basis.inverted()
            cons.append((i, c, f, None))
        else:
            cons.append((i, None, f, None))
            # world owner: object stays where it is -> bake the world matrix as its basis from f onward
            basis_keys.append((f, W))
        cons[-2] = (cons[-2][0], cons[-2][1], cons[-2][2], f)
    # keyframe constraint influences (constant): 1 while owning, 0 otherwise
    for idx, c, s, e in cons:
        if not c: continue
        for fr, v in ((frame_start, 0.0), (max(frame_start, s - 1), 0.0), (s, 1.0), *(((e - 1, 1.0), (e, 0.0)) if e else ())):
            c.influence = v; c.keyframe_insert("influence", frame=fr)
    if basis_keys:
        for f, W in basis_keys:
            loc, rot, scl = W.decompose(); ob.keyframe_insert("location", frame=f - 1); ob.keyframe_insert("rotation_euler", frame=f - 1); ob.keyframe_insert("scale", frame=f - 1)
            ob.location, ob.rotation_euler, ob.scale = loc, rot.to_euler(), scl
            ob.keyframe_insert("location", frame=f); ob.keyframe_insert("rotation_euler", frame=f); ob.keyframe_insert("scale", frame=f)
    from .util import fcurves
    for fc in fcurves(ob):
        for kp in fc.keyframe_points: kp.interpolation = "CONSTANT"
    return cons

def scarf_wind(ob, f0, f1, wind: float, seed=0):
    """Secondary motion: bend the scarf tails with a deterministic sine (follow-through lag between the two tails)."""
    for i, name in enumerate(ob.get("wind_mods", [])):
        t = bpy.data.objects.get(name)
        if not t: continue
        md = t.modifiers.get("Wind")
        for f in range(f0, f1 + 6, 6):
            md.angle = math.radians((10 + 25 * wind) * math.sin(f / 30 * 3.2 - i * .9) + 8 * wind)
            md.keyframe_insert("angle", frame=f)
