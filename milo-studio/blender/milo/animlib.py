"""Reusable animation action library (all names from data/catalog.json).

Each action is either a keyframe table (TABLE) or a procedural function (PROC). Everything is deterministic.
Principles built in: anticipation (pre-moves), follow-through (tail/ears lag), overlapping action (sequential
delays), ease in/out (Bezier auto-clamped), weight shifts, emotional holds.
Rotations: degrees in armature space (see rigctl.py). Locations: leg units.
"""
from __future__ import annotations
import math
import bpy
from mathutils import Vector
from . import expressions as X
from .rigctl import smooth

ARMS_HOLD = {"upper_arm.*": (-32, 24, 0), "forearm.*": (-70, 0, 0), "paw.*": (-10, 0, 0)}
ARMS_REST = {"upper_arm.*": (0, 0, 0), "forearm.*": (0, 0, 0), "paw.*": (0, 0, 0)}
CORE_REST = {"root": {"r": (0, 0, 0), "l": (0, 0, 0)}, "pelvis": (0, 0, 0), "spine": (0, 0, 0), "chest": (0, 0, 0), "neck": (0, 0, 0), "head": (0, 0, 0),
             "ik_foot.*": {"r": (0, 0, 0), "l": (0, 0, 0)}, "ik_knee.*": {"l": (0, 0, 0)}}

def _m(*ds):
    o = {}
    for d in ds: o.update(d)
    return o

# ---------------------------------------------------------------- keyframe tables: name -> dict(keys=[(t, pose)], ret=bool)
TABLE: dict[str, dict] = {
 "idle": dict(keys=[(0, {}), (.5, {"pelvis": (0, 1.5, 0), "spine": (0, -1.2, 0), "head": (0, 0, 1.5)}), (1, {"pelvis": (0, -1.5, 0), "spine": (0, 1.2, 0), "head": (0, 0, -1.5)})], ret=True),
 "breathe": dict(keys=[(0, {"chest": {"s": (1, 1, 1)}}), (.4, {"chest": {"s": (1.05, 1.04, 1.09)}, "head": (-3, 0, 0), "upper_arm.*": (0, -3, 0)}), (1, {"chest": {"s": (1, 1, 1)}, "head": (0, 0, 0)})], ret=True),
 "sit": dict(keys=[(0, {}), (.3, {"spine": (8, 0, 0), "head": (-6, 0, 0)}), (1, {"root": {"l": (0, 0, -.74)}, "ik_foot.*": {"l": (.05, -.62, .0), "r": (0, 0, 0)}, "spine": (-5, 0, 0), "head": (2, 0, 0), "upper_arm.*": (-18, 6, 0), "forearm.*": (-30, 0, 0), "tail_base": (-15, 0, 0)})]),
 "stand": dict(keys=[(0, {}), (1, _m(CORE_REST, ARMS_REST))]),
 "kneel": dict(keys=[(0, {}), (.35, {"spine": (6, 0, 0), "root": {"l": (0, 0, -.25)}}), (1, {"root": {"l": (0, 0, -.62)}, "ik_foot.*": {"l": (0, .55, .12)}, "spine": (4, 0, 0), "head": (-4, 0, 0), "upper_arm.*": (-14, 8, 0), "forearm.*": (-35, 0, 0)})]),
 "crouch": dict(keys=[(0, {}), (1, {"root": {"l": (0, 0, -.42)}, "ik_foot.*": {"l": (0, -.12, 0)}, "spine": (16, 0, 0), "head": (-12, 0, 0), "upper_arm.*": (-25, 8, 0), "forearm.*": (-40, 0, 0)})]),
 "stretch": dict(keys=[(0, {}), (.25, {"spine": (6, 0, 0), "head": (8, 0, 0)}), (.55, {"upper_arm.*": (-165, -8, 0), "forearm.*": (-5, 0, 0), "spine": (-14, 0, 0), "head": (-22, 0, 0), "chest": {"s": (1.04, 1.04, 1.07)}, "tail_base": (-25, 0, 0)}), (.8, {"upper_arm.*": (-165, -8, 0), "spine": (-14, 0, 0), "head": (-22, 0, 0)}), (1, {})], ret=True),
 "sleep": dict(keys=[(0, {}), (1, {"root": {"l": (0, 0, -.8)}, "ik_foot.*": {"l": (.06, -.55, 0)}, "spine": (24, 0, 0), "head": (34, 4, 0), "upper_arm.*": (-24, 14, 0), "forearm.*": (-60, 0, 0), "tail_base": (-20, 0, 0)})], face="sleepy"),
 "wake_up": dict(keys=[(0, {"root": {"l": (0, 0, -.8)}, "ik_foot.*": {"l": (.06, -.55, 0)}, "spine": (24, 0, 0), "head": (34, 4, 0), "upper_arm.*": (-24, 14, 0), "forearm.*": (-60, 0, 0)}), (.35, {"head": (26, 0, 6), "spine": (18, 0, 0)}), (.65, {"root": {"l": (0, 0, -.5)}, "head": (12, 0, -8), "spine": (10, 0, 0)}), (1, _m(CORE_REST, ARMS_REST))], face="neutral"),
 "stumble": dict(keys=[(0, {}), (.25, {"root": {"l": (0, -.12, -.05)}, "spine": (20, 0, 0), "upper_arm.*": (-50, -30, 0), "head": (-10, 0, 0)}), (.55, {"root": {"l": (0, -.18, -.1)}, "spine": (28, 4, 0), "upper_arm.*": (-70, -45, 0), "ik_foot.L": {"l": (0, -.4, .2)}}), (1, {})], ret=True),
 "look_down": dict(keys=[(0, {}), (.35, {"head": (26, 0, 0), "neck": (8, 0, 0)}), (.8, {"head": (26, 0, 0), "neck": (8, 0, 0)}), (1, {})], ret=True),
 "look_up": dict(keys=[(0, {}), (.35, {"head": (-24, 0, 0), "neck": (-8, 0, 0)}), (.8, {"head": (-24, 0, 0), "neck": (-8, 0, 0)}), (1, {})], ret=True),
 "head_tilt": dict(keys=[(0, {}), (.35, {"head": (3, 16, 0), "neck": (0, 5, 0)}), (.8, {"head": (3, 16, 0), "neck": (0, 5, 0)}), (1, {})], ret=True),
 "look_away": dict(keys=[(0, {}), (.3, {"head": (6, 0, 34), "neck": (0, 0, 10)}), (.85, {"head": (6, 0, 34), "neck": (0, 0, 10)}), (1, {})], ret=True),
 "look_surprised": dict(keys=[(0, {}), (.15, {"head": (-12, 0, 0), "spine": (-8, 0, 0), "root": {"l": (0, .06, 0)}, "upper_arm.*": (-12, -8, 0)}), (.7, {"head": (-8, 0, 0), "spine": (-5, 0, 0)}), (1, {})], ret=True, face="surprised"),
 "hold_stomach": dict(keys=[(0, {}), (.3, {"upper_arm.*": (-36, 30, 0), "forearm.*": (-78, 0, 0), "spine": (7, 0, 0), "head": (10, 0, 0)}), (.85, {"upper_arm.*": (-36, 30, 0), "forearm.*": (-78, 0, 0), "spine": (7, 0, 0), "head": (10, 0, 0)}), (1, {})], ret=True),
 "wipe_tears": dict(keys=[(0, {}), (.3, {"upper_arm.R": (-60, 20, 0), "forearm.R": (-110, 0, 0), "head": (8, 0, 0)}), (.5, {"upper_arm.R": (-60, 20, 0), "forearm.R": (-110, 0, 8)}), (.7, {"upper_arm.R": (-60, 20, 0), "forearm.R": (-110, 0, -8)}), (1, {})], ret=True),
 "reach": dict(keys=[(0, {}), (.3, {"spine": (6, 0, 0), "upper_arm.R": (-30, 0, 0)}), (.6, {"spine": (8, 0, 0), "upper_arm.R": (-82, -4, 0), "forearm.R": (-8, 0, 0)}), (.85, {"spine": (8, 0, 0), "upper_arm.R": (-82, -4, 0)}), (1, {})], ret=True),
 "pick_up": dict(keys=[(0, {}), (.3, {"spine": (24, 0, 0), "upper_arm.*": (-50, 4, 0), "forearm.*": (-30, 0, 0), "head": (6, 0, 0)}), (.5, {"spine": (26, 0, 0), "upper_arm.*": (-52, 12, 0), "forearm.*": (-34, 0, 0)}), (1, {"spine": (3, 0, 0), **ARMS_HOLD})]),
 "hold": dict(keys=[(0, {}), (.3, ARMS_HOLD), (1, ARMS_HOLD)]),
 "carry": dict(keys=[(0, {}), (.3, {"upper_arm.*": (-36, 20, 0), "forearm.*": (-62, 0, 0), "spine": (-3, 0, 0)}), (1, {"upper_arm.*": (-36, 20, 0), "forearm.*": (-62, 0, 0), "spine": (-3, 0, 0)})]),
 "give": dict(keys=[(0, {}), (.25, {"spine": (3, 0, 0), "upper_arm.*": (-38, 24, 0), "forearm.*": (-60, 0, 0)}), (.55, {"spine": (9, 0, 0), "upper_arm.*": (-78, 12, 0), "forearm.*": (-10, 0, 0), "head": (6, 0, 0)}), (.8, {"spine": (9, 0, 0), "upper_arm.*": (-78, 12, 0), "forearm.*": (-10, 0, 0)}), (1, {"spine": (2, 0, 0), "upper_arm.*": (-20, 8, 0), "forearm.*": (-30, 0, 0)})], ret=True),
 "receive": dict(keys=[(0, {}), (.35, {"spine": (4, 0, 0), "upper_arm.*": (-62, 10, 0), "forearm.*": (-28, 0, 0), "head": (8, 0, 0)}), (.6, {"upper_arm.*": (-62, 10, 0), "forearm.*": (-28, 0, 0)}), (1, ARMS_HOLD)]),
 "eat": dict(keys=[(0, {}), (.2, {**ARMS_HOLD, "forearm.*": (-100, 0, 0), "head": (12, 0, 0)}), (.35, {"forearm.*": (-112, 0, 0), "head": (16, 0, 0), "jaw": (10, 0, 0)}), (.5, {"forearm.*": (-100, 0, 0), "head": (12, 0, 0), "jaw": (0, 0, 0)}), (.65, {"forearm.*": (-112, 0, 0), "head": (16, 0, 0), "jaw": (10, 0, 0)}), (.8, {"forearm.*": (-100, 0, 0), "head": (12, 0, 0), "jaw": (0, 0, 0)}), (1, ARMS_HOLD)], ret=True),
 "drink": dict(keys=[(0, {}), (.3, {"spine": (20, 0, 0), "head": (34, 0, 0), "upper_arm.*": (-45, 10, 0), "forearm.*": (-35, 0, 0)}), (.5, {"spine": (20, 0, 0), "head": (38, 0, 0), "jaw": (8, 0, 0)}), (.7, {"head": (34, 0, 0), "jaw": (0, 0, 0)}), (.85, {"head": (38, 0, 0), "jaw": (8, 0, 0)}), (1, {})], ret=True),
 "hug": dict(keys=[(0, {}), (.3, {"spine": (6, 0, 0), "upper_arm.*": (-55, -40, 0), "forearm.*": (-35, 0, 0)}), (.7, {"spine": (8, 0, 0), "upper_arm.*": (-62, 42, 0), "forearm.*": (-70, 0, 0), "head": (10, 8, 0)}), (.92, {"spine": (8, 0, 0), "upper_arm.*": (-62, 42, 0), "forearm.*": (-70, 0, 0), "head": (10, 8, 0)}), (1, {})], ret=True, face="loving"),
 "wave": dict(keys=[(0, {}), (.25, {"upper_arm.R": (-20, 100, 0), "forearm.R": (-10, 0, 0)}), (.4, {"forearm.R": (-10, 0, 25)}), (.55, {"forearm.R": (-10, 0, -25)}), (.7, {"forearm.R": (-10, 0, 25)}), (.85, {"upper_arm.R": (-20, 100, 0), "forearm.R": (-10, 0, 0)}), (1, {})], ret=True),
 "point": dict(keys=[(0, {}), (.35, {"upper_arm.R": (-88, -3, 0), "forearm.R": (-4, 0, 0), "spine": (3, 0, 4)}), (.85, {"upper_arm.R": (-88, -3, 0), "forearm.R": (-4, 0, 0)}), (1, {})], ret=True),
 "open_door": dict(keys=[(0, {}), (.3, {"spine": (6, 0, 0), "upper_arm.R": (-68, -5, 0), "forearm.R": (-15, 0, 0)}), (.65, {"spine": (4, 0, 0), "upper_arm.R": (-50, 18, 0), "forearm.R": (-30, 0, 0)}), (1, {})], ret=True),
 "place_object": dict(keys=[(0, {}), (.3, ARMS_HOLD), (.65, {"spine": (14, 0, 0), "upper_arm.*": (-62, 8, 0), "forearm.*": (-16, 0, 0)}), (.85, {"spine": (14, 0, 0), "upper_arm.*": (-62, 8, 0), "forearm.*": (-16, 0, 0)}), (1, {})], ret=True),
 "wrap_scarf": dict(keys=[(0, {}), (.2, {"spine": (6, 0, 0), "upper_arm.*": (-60, 8, 0), "forearm.*": (-25, 0, 0)}), (.55, {"spine": (12, 0, 0), "upper_arm.*": (-70, -16, 0), "forearm.*": (-40, 0, 0), "head": (8, 0, 0)}), (.8, {"spine": (12, 0, 0), "upper_arm.*": (-60, 28, 0), "forearm.*": (-55, 0, 0)}), (1, {})], ret=True),
 "serve_food": dict(keys=[(0, {}), (.3, {**ARMS_HOLD, "spine": (4, 0, 0)}), (.6, {"upper_arm.*": (-66, 14, 0), "forearm.*": (-20, 0, 0), "spine": (12, 0, 0)}), (.85, {"upper_arm.*": (-66, 14, 0), "forearm.*": (-20, 0, 0), "spine": (12, 0, 0)}), (1, {})], ret=True),
 "arrange_bread": dict(keys=[(0, {}), (.2, {"upper_arm.*": (-82, 8, 0), "forearm.*": (-12, 0, 0), "head": (-8, 0, 0)}), (.4, {"upper_arm.R": (-90, 8, 0), "upper_arm.L": (-76, 8, 0)}), (.6, {"upper_arm.R": (-76, 8, 0), "upper_arm.L": (-90, 8, 0)}), (.8, {"upper_arm.R": (-90, 8, 0), "upper_arm.L": (-76, 8, 0)}), (1, {})], ret=True),
 "droop_ears": dict(keys=[(0, {}), (1, {})], ret=False),     # handled as PROC (face layer)
}

# ---------------------------------------------------------------- helpers
def _apply_table(ctl, name, f0, dur, spec, params):
    keys = spec["keys"]; amp = float(params.get("amp", 1.0)) if params else 1.0
    bones = set()
    for _, pose in keys: bones |= set(ctl.bones_of(pose))
    f1 = f0 + dur
    snap = ctl.pose_now(bones, f0)
    for b in bones: ctl.clear_range("rot", b, f0, f1 + 1); ctl.clear_range("loc", b, f0, f1 + 1)
    for b, (r, l) in snap.items(): ctl.rot(b, f0, r); ctl.loc(b, f0, l)
    for t, pose in keys:
        fr = f0 + int(round(t * dur)); scaled = {}
        for b, v in pose.items():
            if isinstance(v, dict): scaled[b] = {k: (tuple(x * amp for x in vv) if k in ("r", "l") else vv) for k, vv in v.items()}
            else: scaled[b] = tuple(x * amp for x in v)
        # bones present in other keys but absent in this one hold their previous value (smooth) -> key explicitly at pose end only if restoring
        ctl.key_pose(fr, scaled)
    if spec.get("ret"):
        for b, (r, l) in snap.items(): ctl.rot(b, f1 + 5, r); ctl.loc(b, f1 + 5, l)
    if spec.get("face"): X.set_expression(ctl.ch.uid, spec["face"], 0.85, f0, max(4, dur // 3), ctl=ctl)

def _tail_names(ctl): return [n for n in ctl.rig.data.bones.keys() if n.startswith("tail")]

# ---------------------------------------------------------------- procedural actions
def wag_tail(ctl, f0, dur, p, world):
    amp = float(p.get("amp", 1.0)) * 30; cycles = max(2, int(dur / ctl.fps * 3)); names = _tail_names(ctl)
    snap = ctl.pose_now(names, f0)
    for n in names: ctl.clear_range("rot", n, f0, f0 + dur + 1)
    for i, n in enumerate(names):
        ctl.rot(n, f0, snap[n][0])
        for c in range(cycles * 4 + 1):
            f = f0 + int(c * dur / (cycles * 4)) + i * 2   # overlapping action: later segments lag
            env = math.sin(math.pi * c / (cycles * 4)) ** .6
            ctl.rot(n, min(f, f0 + dur), (0, 0, amp * env * math.sin(c * math.pi / 2) * (0.6 + 0.2 * i)))
        ctl.rot(n, f0 + dur + 8, snap[n][0])
    ctl.rot("tail_base", f0 + int(dur * .2), (-20, 0, 0))

def shiver(ctl, f0, dur, p, world):
    amp = float(p.get("amp", 1.0))
    for f in range(f0, f0 + dur, 2):
        ph = f * 1.9
        for b, a in (("spine", 1.6), ("head", 1.3), ("pelvis", 1.0)):
            r, l = ctl.get("rot", b, f, (0, 0, 0)), None
            ctl.rot(b, f, (r[0] + a * amp * math.sin(ph), r[1], r[2] + a * .7 * amp * math.sin(ph * 1.3)))
        ctl.rot("upper_arm.*", f, tuple(x + y for x, y in zip(ctl.get("rot", "upper_arm.L", f, (0, 0, 0)), (1.5 * amp * math.sin(ph), 0, 0))))
        ctl.set("scl", "root", f, (1, 1, 1))
    for sd, s in (("L", 1), ("R", -1)):
        for f in range(f0, f0 + dur, 3): ctl.set("rot", f"ear.{sd}", f, (3 * amp * math.sin(f * 1.7), s * 6 * amp, 0))

def laugh(ctl, f0, dur, p, world):
    X.set_expression(ctl.ch.uid, "excited", .9, f0, 5, ctl=ctl)
    for i, f in enumerate(range(f0 + 4, f0 + dur, 4)):
        s = 1 if i % 2 == 0 else -1
        ctl.rot("head", f, (-8 + 5 * s, 0, 0)); ctl.rot("spine", f, (-3 + 2.5 * s, 0, 0)); ctl.rot("jaw", f, (10 + 6 * s, 0, 0))
        ctl.loc("root", f, (0, 0, .03 * (1 + s) / 2)); ctl.scl("chest", f, (1, 1, 1 + .04 * (1 + s) / 2))
    X.set_expression(ctl.ch.uid, "happy", .8, f0 + dur, 8, ctl=ctl)

def cry(ctl, f0, dur, p, world):
    lvl = float(p.get("amp", 1.0)); X.set_expression(ctl.ch.uid, "crying", min(1, .8 * lvl), f0, 10, ctl=ctl)
    X.crying_fx(ctl, f0 + 6, f0 + dur, lvl)
    for i, f in enumerate(range(f0 + 6, f0 + dur, 6)):
        s = math.sin(i * 1.4); ctl.rot("spine", f, (6 + 2.2 * s, 0, 0)); ctl.rot("head", f, (12 + 3 * s, 0, 0)); ctl.scl("chest", f, (1, 1, 1 + .035 * (1 + s) / 2))

def smile(ctl, f0, dur, p, world): X.set_expression(ctl.ch.uid, "happy", float(p.get("amp", .9)), f0, max(6, dur // 3), ctl=ctl)

def droop_ears(ctl, f0, dur, p, world):
    new = dict(ctl.face); new["ear"] = 1.0; X.apply_face(ctl, f0, ctl.face); X.apply_face(ctl, f0 + min(dur, 12), new); ctl.face = new
def raise_ears(ctl, f0, dur, p, world):
    new = dict(ctl.face); new["ear"] = -1.0; X.apply_face(ctl, f0, ctl.face); X.apply_face(ctl, f0 + min(dur, 8), new); ctl.face = new

def turn(ctl, f0, dur, p, world):
    yaw = p.get("yaw")
    if "to" in p and world is not None: yaw = world.yaw_to(ctl, p["to"], f0) - ctl.heading - ctl.place_yaw if yaw is None else yaw
    yaw = float(yaw or 0); h0 = ctl.heading; ctl.heading += yaw
    r = ctl.get("rot", "root", f0, (0, 0, 0)); ctl.rot("root", f0, r); ctl.rot("root", f0 + dur, (r[0], r[1], ctl.heading))
    ctl.rot("spine", f0 + dur // 3, (0, 0, yaw * .15)); ctl.rot("spine", f0 + dur, (0, 0, 0))    # head leads, body follows
    ctl.rot("head", f0, ctl.get("rot", "head", f0, (0, 0, 0))); ctl.rot("head", f0 + max(2, dur // 4), (0, 0, yaw * .35)); ctl.rot("head", f0 + dur, (0, 0, 0))
    for sd in ("L", "R"):
        ctl.rot(f"ik_foot.{sd}", f0, ctl.get("rot", f"ik_foot.{sd}", f0, (0, 0, 0))); ctl.rot(f"ik_foot.{sd}", f0 + dur, (0, 0, ctl.heading))

def jump(ctl, f0, dur, p, world):
    h = float(p.get("height", 0.8)); T = lambda t: f0 + int(t * dur)
    ctl.loc("root", T(0), (0, 0, 0)); ctl.loc("root", T(.2), (0, 0, -.32)); ctl.loc("root", T(.35), (0, 0, 0)); ctl.loc("root", T(.55), (0, 0, h)); ctl.loc("root", T(.75), (0, 0, 0)); ctl.loc("root", T(.85), (0, 0, -.25)); ctl.loc("root", T(1), (0, 0, 0))
    for sd in ("L", "R"):
        ctl.loc(f"ik_foot.{sd}", T(0), (0, 0, 0)); ctl.loc(f"ik_foot.{sd}", T(.35), (0, 0, 0)); ctl.loc(f"ik_foot.{sd}", T(.55), (0, 0, h * .75)); ctl.loc(f"ik_foot.{sd}", T(.75), (0, 0, 0)); ctl.loc(f"ik_foot.{sd}", T(1), (0, 0, 0))
    ctl.rot("upper_arm.*", T(.2), (20, 10, 0)); ctl.rot("upper_arm.*", T(.55), (-150, -20, 0)); ctl.rot("upper_arm.*", T(.9), (0, 0, 0)); ctl.rot("spine", T(.2), (18, 0, 0)); ctl.rot("spine", T(.55), (-8, 0, 0)); ctl.rot("spine", T(1), (0, 0, 0))

def _foot_lateral(ctl): return ctl.rig.data.bones["thigh.L"].head_local.x

def walk(ctl, f0, dur, p, world, run=False):
    """Plant-locked IK walk: root travels, feet plant in armature space (no sliding), arms/tail/spine overlap."""
    leg = ctl.leg; lat = _foot_lateral(ctl)
    tgt = p.get("to"); start = Vector(ctl.pos)
    if tgt is not None and world is not None: end = ctl.to_local(world.resolve(tgt)[:2])
    elif "distance" in p: d = float(p["distance"]); a = math.radians(ctl.heading); end = start + Vector((-math.sin(a) * d, -math.cos(a) * d))
    else: end = start
    delta = end - start; dist = delta.length
    if dist < 1e-3: return
    heading = math.degrees(math.atan2(-delta.x, -delta.y))     # yaw such that forward(-Y rotated by heading) points to target
    turn_f = min(8, dur // 4)
    if abs(heading - ctl.heading) > 3:                          # turn on the spot first (head leads)
        r = ctl.get("rot", "root", f0, (0, 0, 0)); ctl.rot("root", f0, r); ctl.rot("root", f0 + turn_f, (0, 0, heading))
        ctl.rot("head", f0, ctl.get("rot", "head", f0, (0, 0, 0))); ctl.rot("head", f0 + 2, (0, 0, (heading - ctl.heading) * .3)); ctl.rot("head", f0 + turn_f + 4, (0, 0, 0))
        for sd in ("L", "R"): ctl.rot(f"ik_foot.{sd}", f0, ctl.get("rot", f"ik_foot.{sd}", f0, (0, 0, 0))); ctl.rot(f"ik_foot.{sd}", f0 + turn_f, (0, 0, heading))
        ctl.heading = heading
    fwd = Vector((-math.sin(math.radians(heading)), -math.cos(math.radians(heading))))
    side = Vector((math.cos(math.radians(heading)), -math.sin(math.radians(heading))))   # character's left (+X rotated)
    step_len = leg * (0.95 if run else 0.62); n = max(2, int(round(dist / step_len)))
    n += n % 2; n = max(n, 2)
    t0, t1 = f0 + turn_f, f0 + dur - 2; moving = t1 - t0
    if moving < 4: return
    ease = lambda u: smooth(u) * .35 + u * .65
    def root_at(u): return start + delta * ease(u)
    # root keys: smooth travel with per-step bob
    N = n * 4
    for i in range(N + 1):
        u = i / N; f = t0 + int(u * moving); xy = root_at(u); bob = (0.07 if run else 0.04) * abs(math.sin(math.pi * u * n))
        ctl.set("loc", "root", f, (xy.x / leg, xy.y / leg, bob))
        sway = math.sin(math.pi * u * n)
        ctl.rot("pelvis", f, (0, 3.5 * sway, -4 * sway)); ctl.rot("spine", f, (6 if run else 1.5, -2 * sway, 4 * sway)); ctl.rot("head", f, (-(6 if run else 1.5), 0, 0))
        sw = (60 if run else 24) * sway
        ctl.rot("upper_arm.L", f, (-sw, 4, 0)); ctl.rot("upper_arm.R", f, (sw, 4, 0))
        ctl.rot("forearm.*", f, (-(60 if run else 8) - abs(sw) * .3, 0, 0))
        for i2, tn in enumerate(_tail_names(ctl)): ctl.rot(tn, f, (0, 0, (14 + i2 * 3) * math.sin(math.pi * u * n - i2 * .6 + 1)))
    ctl.heading = heading
    # foot plants
    land_off = fwd * (step_len * .5)
    for sd, s in (("L", 1), ("R", -1)):
        rest = Vector((lat * s, 0.0)); cur = ctl.pos.copy() + side * 0  # current foot plant = root + lateral at start
        cur = start + rest.copy() if heading == 0 else start + side * (lat * s)
        ctl.loc(f"ik_foot.{sd}", f0, (0, 0, 0)) if False else None
        pose0 = ctl.get("loc", f"ik_foot.{sd}", f0, (0, 0, 0))
        base = Vector((pose0[0] * leg, pose0[1] * leg)) + Vector((0, 0))          # keep existing offset as the start position
        # key start plant at its present offset
        ctl.loc(f"ik_foot.{sd}", t0, pose0)
        order = 0 if sd == "L" else 1; last = pose0
        steps = [k for k in range(n) if k % 2 == order]
        for k in steps:
            u_land = (k + 1) / n; u_lift = max(0.0, (k - 1) / n)
            tl, tf = t0 + int(u_land * moving), t0 + int(u_lift * moving)
            last_step = k >= n - 2
            planted = root_at(u_land) + side * (lat * s) + (Vector((0, 0)) if last_step else land_off)
            if last_step: planted = end + side * (lat * s)
            ctl.loc(f"ik_foot.{sd}", tf, last)
            mid = ((tl + tf) // 2); mv = (Vector((last[0], last[1])) * leg + planted) * .5 if False else None
            lastxy = Vector((last[0] * leg, last[1] * leg))
            ctl.loc(f"ik_foot.{sd}", mid, (((lastxy.x + planted.x) / 2) / leg, ((lastxy.y + planted.y) / 2) / leg, (0.34 if run else 0.22)))
            last = (planted.x / leg, planted.y / leg, 0.0); ctl.loc(f"ik_foot.{sd}", tl, last)
        ctl.loc(f"ik_foot.{sd}", t1 + 1, last)
        # knee pole follows root loosely
        for u in (0.0, 1.0):
            xy = root_at(u); ctl.loc(f"ik_knee.{sd}", t0 + int(u * moving), ((xy.x + lat * s * 1.6 * side.x * 0) / leg, (xy.y) / leg, 0))
    ctl.pos = Vector(end)
    # settle arms/spine
    for b in ("pelvis", "spine", "head", "upper_arm.L", "upper_arm.R", "forearm.L", "forearm.R"): ctl.rot(b, t1 + 8, (0, 0, 0))
    ctl.loc("root", t1 + 1, (end.x / leg, end.y / leg, 0))

def run_(ctl, f0, dur, p, world): walk(ctl, f0, dur, p, world, run=True)

# ---------------------------------------------------------------- camera-dependent / gaze
_look_n = [0]
def _gaze(ctl, f0, dur, p, world, kind):
    if world is None: return
    tgt = p.get("target") or p.get("to") or (None if kind != "camera" else "camera")
    ob, bone = world.gaze_target(tgt, kind)
    if ob is None: return
    pb = ctl.rig.pose.bones["eye_target"]; _look_n[0] += 1; cn = f"Look{_look_n[0]}"
    c = pb.constraints.new("COPY_LOCATION"); c.name = cn; c.target = ob
    if bone: c.subtarget = bone
    ramp = min(8, max(2, dur // 4)); key = ("con", ("eye_target", cn))
    ctl.set(*key[:1], key[1], f0 - 1, 0.0) if False else ctl.chan.setdefault(key, {}).update({max(0, f0 - 1): 0.0, f0 + ramp: 1.0, f0 + dur - ramp: 1.0, f0 + dur: 0.0})
    hk = ("con", ("head", "HeadTrack")); d = ctl.chan.setdefault(hk, {})
    d.update({max(0, f0 - 1): d.get(max(0, f0 - 1), 0.0), f0 + ramp + 4: .55, f0 + dur - ramp: .55, f0 + dur + 4: 0.0})

def look_at_camera(ctl, f0, dur, p, world): _gaze(ctl, f0, dur, p, world, "camera")
def look_at_character(ctl, f0, dur, p, world): _gaze(ctl, f0, dur, p, world, "character")
def look_at_object(ctl, f0, dur, p, world): _gaze(ctl, f0, dur, p, world, "object")
def follow_target(ctl, f0, dur, p, world): _gaze(ctl, f0, dur, p, world, "character")

def react_to_sound(ctl, f0, dur, p, world):
    side = float(p.get("side", 1.0)); T = lambda t: f0 + int(t * dur)
    for sd, s in (("L", 1), ("R", -1)):
        ctl.rot(f"ear.{sd}", f0, ctl.get("rot", f"ear.{sd}", f0, (0, 0, 0))); ctl.rot(f"ear.{sd}", T(.25), (-14, s * -10, 20 * side * (1 if sd == "L" else -1))); ctl.rot(f"ear.{sd}", T(.85), (-14, s * -10, 20 * side * (1 if sd == "L" else -1))); ctl.rot(f"ear.{sd}", f0 + dur + 10, (0, 0, 0))
    ctl.rot("head", f0, ctl.get("rot", "head", f0, (0, 0, 0))); ctl.rot("head", T(.3), (-4, 0, 26 * side)); ctl.rot("head", T(.9), (-4, 0, 26 * side)); ctl.rot("head", f0 + dur + 10, (0, 0, 0))
    ctl.rot("spine", T(.25), (-3, 0, 0)); ctl.rot("spine", f0 + dur + 10, (0, 0, 0))
    X.set_expression(ctl.ch.uid, "surprised", .55, f0, 4, ctl=ctl); X.set_expression(ctl.ch.uid, "confused", .6, T(.6), 8, ctl=ctl)

PROC = {"walk": walk, "run": run_, "shiver": shiver, "laugh": laugh, "cry": cry, "smile": smile, "droop_ears": droop_ears, "raise_ears": raise_ears,
        "wag_tail": wag_tail, "turn": turn, "jump": jump, "look_at_camera": look_at_camera, "look_at_character": look_at_character,
        "look_at_object": look_at_object, "follow_target": follow_target, "react_to_sound": react_to_sound}

ALL_ACTIONS = sorted(set(TABLE) | set(PROC))

# actions that should first turn the character to face `to` / `target`
FACE_FIRST = {"give", "receive", "hug", "point", "look_at_character", "wave", "wrap_scarf", "serve_food"}

def run(ctl, name: str, f0: int, dur: int, params: dict | None = None, world=None):
    params = params or {}
    if name in FACE_FIRST and world is not None and (params.get("to") or params.get("target")) and name != "look_at_character":
        tgt = params.get("to") or params.get("target")
        if isinstance(tgt, list): tgt = tgt[0]
        yaw = world.yaw_to(ctl, tgt, f0)
        if yaw is not None and abs(yaw - (ctl.heading + ctl.place_yaw)) > 6:
            turn(ctl, f0, min(10, max(4, dur // 3)), {"yaw": yaw - (ctl.heading + ctl.place_yaw)}, world)
    if name in PROC: return PROC[name](ctl, f0, dur, params, world)
    if name == "droop_ears": return droop_ears(ctl, f0, dur, params, world)
    spec = TABLE[name]; _apply_table(ctl, name, f0, dur, spec, params)
    if name == "open_door" and world is not None: world.door_open(f0, dur)
