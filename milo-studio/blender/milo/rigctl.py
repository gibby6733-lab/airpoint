"""Character animation controller.

Keys are collected in a Python-side timeline (so layering / restore-after-action / lookups are trivial and
deterministic) and flushed to Blender fcurves once by `Ctl.flush()`.

Pose conventions (armature space, degrees; Z up, character faces -Y, .L is +X):
  ax  + = bend forward for upright bones (head nod, spine lean) -- for hanging limbs + swings them BACKWARD
  ay  + = lean toward the character's left (+X); for hanging .L limbs + moves the limb inward
  az  + = turn left (yaw)
Names ending in ".*" are applied to both sides (ay/az mirrored automatically, x location mirrored).
Locations are in 'leg units' (fraction of the character's leg length).
"""
from __future__ import annotations
import math
import bpy
from mathutils import Vector, Matrix, Euler
from . import expressions as X

SIDES = ("L", "R")

def smooth(t): return t * t * (3 - 2 * t)

class Ctl:
    def __init__(self, ch, fps: int = 30, seed: int = 1):
        self.ch, self.rig, self.fps = ch, ch.rig, fps
        self.D = ch.dims; self.leg = self.D["leg"]
        self.chan: dict[tuple, dict[int, object]] = {}
        self.rest_rot = {b.name: b.matrix_local.to_3x3() for b in self.rig.data.bones}
        self.heading = 0.0                      # degrees, relative to placement
        self.pos = Vector((0.0, 0.0))           # root xy in armature space (meters)
        self.face = dict(X.NEUTRAL)             # current face control values
        self.face_t = 0
        self.seed = seed; self.crying: list = []
        self.place_pos = Vector((0, 0, 0)); self.place_yaw = 0.0
        self.objects_state = {}
        self.pose_state: dict[str, tuple] = {}  # last 'held' pose per persistent bone key (for restore)

    # ------------------------------------------------------------ timeline primitives
    def set(self, kind, ident, frame: int, value):
        self.chan.setdefault((kind, ident), {})[int(frame)] = value

    def get(self, kind, ident, frame: float, default):
        keys = self.chan.get((kind, ident))
        if not keys: return default
        fr = sorted(keys)
        if frame <= fr[0]: return keys[fr[0]]
        if frame >= fr[-1]: return keys[fr[-1]]
        for a, b in zip(fr[:-1], fr[1:]):
            if a <= frame <= b:
                t = smooth((frame - a) / max(b - a, 1)); va, vb = keys[a], keys[b]
                if isinstance(va, tuple): return tuple(x + (y - x) * t for x, y in zip(va, vb))
                return va + (vb - va) * t
        return default

    def clear_range(self, kind, ident, f0, f1):
        k = self.chan.get((kind, ident))
        if k:
            for f in [f for f in k if f0 < f < f1]: del k[f]

    # bone-level helpers (rotation in armature-space degrees, loc in leg units)
    def _mirror(self, name, rot=None, loc=None):
        if name.endswith(".*"):
            base = name[:-2]
            out = [(f"{base}.L", rot, loc)]
            out.append((f"{base}.R", (rot[0], -rot[1], -rot[2]) if rot else None, (-loc[0], loc[1], loc[2]) if loc else None))
            return out
        return [(name, rot, loc)]

    def rot(self, bone, frame, r):
        for n, rr, _ in self._mirror(bone, rot=tuple(r)): self.set("rot", n, frame, tuple(float(x) for x in rr))
    def loc(self, bone, frame, l):
        for n, _, ll in self._mirror(bone, loc=tuple(l)): self.set("loc", n, frame, tuple(float(x) for x in ll))
    def scl(self, bone, frame, s): self.set("scl", bone, frame, tuple(float(x) for x in s))
    def prop(self, kind, ident, frame, v): self.set(kind, ident, frame, float(v))

    def pose_now(self, bone_names, frame):
        """Snapshot of current (rot, loc) for bones at frame."""
        return {b: (self.get("rot", b, frame, (0, 0, 0)), self.get("loc", b, frame, (0, 0, 0))) for b in bone_names}

    def key_pose(self, frame, pose: dict):
        """pose: {bone: (ax,ay,az)} or {bone: {'r':(..), 'l':(..), 's':(..)}}"""
        for b, v in pose.items():
            if isinstance(v, dict):
                if "r" in v: self.rot(b, frame, v["r"])
                if "l" in v: self.loc(b, frame, v["l"])
                if "s" in v: self.scl(b, frame, v["s"])
            else: self.rot(b, frame, v)

    @staticmethod
    def bones_of(pose: dict) -> list[str]:
        out = []
        for b in pose:
            out += [f"{b[:-2]}.L", f"{b[:-2]}.R"] if b.endswith(".*") else [b]
        return out

    # ------------------------------------------------------------ placement / world queries
    def place(self, pos, yaw_deg):
        self.place_pos = Vector(pos); self.place_yaw = yaw_deg
        self.rig.location = Vector(pos); self.rig.rotation_euler = (0, 0, math.radians(yaw_deg))

    def to_local(self, world_xy):
        v = Vector((world_xy[0] - self.place_pos.x, world_xy[1] - self.place_pos.y, 0))
        v.rotate(Euler((0, 0, -math.radians(self.place_yaw)))); return Vector((v.x, v.y))

    def root_world(self, frame):
        l = self.get("loc", "root", frame, (0, 0, 0)); v = Vector((l[0] * self.leg, l[1] * self.leg, 0))
        ang = math.radians(self.get("rot", "root", frame, (0, 0, 0))[2] + self.place_yaw)
        # heading is applied around root origin, so position is the loc key rotated by placement
        v.rotate(Euler((0, 0, math.radians(self.place_yaw)))); return Vector((self.place_pos.x + v.x, self.place_pos.y + v.y, 0))

    def facing_yaw_world(self, frame):
        return self.get("rot", "root", frame, (0, 0, 0))[2] + self.place_yaw

    # ------------------------------------------------------------ flush
    def flush(self, ease="BEZIER"):
        rig = self.rig; pbs = rig.pose.bones
        if not rig.animation_data: rig.animation_data_create()
        act = bpy.data.actions.new(f"{self.ch.uid}_perf"); rig.animation_data.action = act
        try: rig.animation_data.action_slot = act.slots[0] if act.slots else rig.animation_data.action_suitable_slots[0]
        except Exception: pass
        last: dict[str, Euler] = {}
        for (kind, ident), keys in sorted(self.chan.items(), key=lambda kv: (kv[0][0], str(kv[0][1]))):
            frames = sorted(keys)
            if kind in ("rot", "loc", "scl"):
                pb = pbs.get(ident)
                if pb is None: continue
                R = self.rest_rot[ident]
                for f in frames:
                    v = keys[f]
                    if kind == "rot":
                        Ra = Euler([math.radians(x) for x in v], "XYZ").to_matrix()
                        Rb = R.inverted() @ Ra @ R
                        e = Rb.to_euler("XYZ", last.get(ident, Euler((0, 0, 0)))); last[ident] = e; pb.rotation_euler = e
                        pb.keyframe_insert("rotation_euler", frame=f, group=ident)
                    elif kind == "loc":
                        lv = R.inverted() @ Vector((v[0] * self.leg, v[1] * self.leg, v[2] * self.leg)); pb.location = lv
                        pb.keyframe_insert("location", frame=f, group=ident)
                    else:
                        pb.scale = v; pb.keyframe_insert("scale", frame=f, group=ident)
            elif kind == "sk":      # shape key (object name, key name)
                obn, kn = ident; ob = bpy.data.objects.get(obn)
                if ob and ob.data.shape_keys and kn in ob.data.shape_keys.key_blocks:
                    kb = ob.data.shape_keys.key_blocks[kn]
                    for f in frames: kb.value = keys[f]; kb.keyframe_insert("value", frame=f)
            elif kind == "con":     # constraint influence (bone, constraint)
                bn, cn = ident; c = pbs[bn].constraints.get(cn)
                if c:
                    for f in frames: c.influence = keys[f]; c.keyframe_insert("influence", frame=f)
            elif kind == "mat":     # material node value (material name, node name)
                mn, nn = ident; m = bpy.data.materials.get(mn)
                if m and m.node_tree and nn in m.node_tree.nodes:
                    sock = m.node_tree.nodes[nn].outputs[0]
                    for f in frames:
                        sock.default_value = keys[f]; sock.keyframe_insert("default_value", frame=f)
            elif kind == "obj_scale":
                ob = bpy.data.objects.get(ident)
                if ob:
                    for f in frames: ob.scale = keys[f]; ob.keyframe_insert("scale", frame=f)
            elif kind == "obj_loc":
                ob = bpy.data.objects.get(ident)
                if ob:
                    for f in frames: ob.location = keys[f]; ob.keyframe_insert("location", frame=f)
            elif kind == "obj_hide":
                ob = bpy.data.objects.get(ident)
                if ob:
                    for f in frames:
                        ob.hide_render = ob.hide_viewport = bool(keys[f]); ob.keyframe_insert("hide_render", frame=f); ob.keyframe_insert("hide_viewport", frame=f)
        from .util import fcurves
        for fc in fcurves(rig):
            for kp in fc.keyframe_points:
                kp.interpolation = ease
                if ease == "BEZIER": kp.handle_left_type = kp.handle_right_type = "AUTO_CLAMPED"
        # reset pose after baking so rest state is neutral until frame_set evaluates
        for pb in pbs: pb.rotation_euler = (0, 0, 0); pb.location = (0, 0, 0); pb.scale = (1, 1, 1)
        return act
