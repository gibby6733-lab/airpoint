"""Scene assembler: plan JSON (produced by studio.plans) -> a fully animated .blend (one scene of an episode)."""
from __future__ import annotations
import json, math
import bpy
from mathutils import Vector
from . import util, env as ENV, props as P, expressions as X, animlib, stage
from .characters import build_character
from .rigctl import Ctl
from .util import collection, fcurves


class World:
    """Query/hook object handed to animlib and prop code."""
    def __init__(self, plan, env_built):
        self.plan, self.anchors = plan, {k: Vector(v) for k, v in plan["anchors"].items()}
        self.ctls: dict[str, Ctl] = {}; self.by_id: dict[str, str] = {}; self.props: dict[str, bpy.types.Object] = {}
        self.env_built = env_built; self.cam = None; self._empties = {}; self.door = None
        for ob in bpy.data.objects:
            if ob.get("hinge"): self.door = ob

    # ---- registry
    def add_char(self, ctl, cid):
        self.ctls[ctl.ch.uid] = ctl; self.by_id.setdefault(cid, ctl.ch.uid)

    def uid(self, name): return name if name in self.ctls else self.by_id.get(name)
    def rig_of(self, cid): return self.ctls[self.uid(cid)].rig
    def ctl_of(self, cid): return self.ctls[self.uid(cid)]

    # ---- positions
    def resolve(self, ref) -> Vector:
        if isinstance(ref, (list, tuple, Vector)): v = list(ref) + [0] * (3 - len(ref)); return Vector(v[:3])
        if ref in self.anchors: return self.anchors[ref].copy()
        u = self.uid(ref)
        if u: return self.ctls[u].place_pos.copy()
        if ref in self.props: return self.props[ref].matrix_world.translation.copy()
        raise KeyError(f"cannot resolve '{ref}'")

    def _depsgraph(self): return bpy.context.evaluated_depsgraph_get()

    def bone_world(self, cid, bone) -> Vector:
        rig = self.rig_of(cid).evaluated_get(self._depsgraph()); pb = rig.pose.bones.get(bone)
        if pb is None: raise KeyError(f"{cid} has no bone {bone}")
        return rig.matrix_world @ pb.head

    def _target_point(self, tok: str, frame):
        scene = bpy.context.scene
        if scene.frame_current != int(frame): scene.frame_set(int(frame))
        if "." in tok and self.uid(tok.split(".")[0]):
            cid, part = tok.split(".", 1)
            if part in ("head", "face"):
                return (self.bone_world(cid, "eye.L") + self.bone_world(cid, "eye.R")) / 2
            if part == "body":
                return (self.bone_world(cid, "chest") + self.bone_world(cid, "pelvis")) / 2
            return self.bone_world(cid, part)
        if self.uid(tok):
            return (self.bone_world(tok, "chest") + self.bone_world(tok, "pelvis")) / 2
        v = self.resolve(tok); return v + Vector((0, 0, .25 if tok in self.anchors else 0))

    def target_pos(self, target, frame) -> Vector:
        pts = [self._target_point(t.strip(), frame) for t in target.split("+")]
        return sum(pts, Vector()) / len(pts)

    def chars_for_target(self, target):
        return [self.uid(t.split(".")[0]) for t in target.split("+") if self.uid(t.split(".")[0])]

    def facing(self, target, frame) -> float:
        us = self.chars_for_target(target)
        return self.ctls[us[0]].facing_yaw_world(frame) if us else 0.0

    def target_height(self, target):
        hs = []
        for t in target.split("+"):
            u = self.uid(t.split(".")[0])
            if u:
                bones = self.ctls[u].rig.data.bones; hs.append(max(bones[n].tail_local.z for n in ("head", "ear.L") if n in bones.keys()) * 1.1)
            else: hs.append(.6)
        return max(hs)

    # ---- hooks used by animlib / props
    def yaw_to(self, ctl, target, frame):
        t = self.resolve(target) if not isinstance(target, str) or target in self.anchors or not self.uid(target) else self.ctls[self.uid(target)].root_world(frame)
        p = ctl.root_world(frame); d = t - p
        if d.length < 1e-3: return None
        return math.degrees(math.atan2(d.x, -d.y))

    def gaze_target(self, name, kind):
        if kind == "camera" or name == "camera": return (self.cam, None)
        if name is None: return (None, None)
        if kind == "character" and self.uid(name): return (self.rig_of(name), "head")
        if name in self.props: return (self.props[name], None)
        if self.uid(name): return (self.rig_of(name), "head")
        if name in self.anchors:
            e = self._empties.get(name)
            if e is None:
                e = bpy.data.objects.new(f"look.{name}", None); e.location = self.anchors[name] + Vector((0, 0, .2)); util.link(e, collection("LOOK")); self._empties[name] = e
            return (e, None)
        return (None, None)

    def door_open(self, f0, dur):
        d = self.door
        if d is None: return
        d.rotation_euler = (0, 0, 0); d.keyframe_insert("rotation_euler", frame=max(0, f0 - 1))
        d.rotation_euler = (0, 0, math.radians(-105)); d.keyframe_insert("rotation_euler", frame=f0 + dur)

    def grip_offset(self, ob): return Vector(ob.get("grip_offset", (0, 0, 0)))
    def grip_rot(self, ob, marker): return tuple(ob.get("grip_rot", (0, 0, 0)))


def _owner_at(timeline, frame):
    cur = None
    for f, o in sorted(timeline):
        if f <= frame: cur = o
    return cur


def build_scene(plan: dict, out_blend: str, quality: str = "medium", log=print) -> dict:
    sc = util.reset_scene(); fps = plan["fps"]; N = plan["frames"]
    sc.render.fps = fps; sc.frame_start = 0; sc.frame_end = N - 1
    sc.render.resolution_x, sc.render.resolution_y = plan["width"], plan["height"]; sc.render.resolution_percentage = 100
    try: sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"
    except Exception: pass
    report = {"scene": plan["scene_id"], "warnings": []}

    # 1. environment ------------------------------------------------------------------------------------
    root = collection("ENVIRONMENT"); built = ENV.build_modules(plan["env_def"], root)
    if plan["env"] == "sunny_bakery_street":
        ENV.sunny_street_ground(bpy.data.collections["ENV_street_base"]) if "ENV_street_base" in bpy.data.collections else None
    world = World(plan, built)

    # 2. characters + controllers --------------------------------------------------------------------
    chars_coll = collection("CHARACTERS")
    for c in plan["cast"]:
        coll = collection(f"CH_{c['uid']}", chars_coll)
        ch = build_character(c["cdef"], c["outfit"], quality, c.get("wet", 0.0), c["uid"], coll)
        ctl = Ctl(ch, fps, seed=sum(map(ord, c["uid"]))); ctl.place(c["pos"], c["yaw"]); X.register(ctl)
        X.apply_face(ctl, 0, ctl.face); world.add_char(ctl, c["character"])

    # 3. props ------------------------------------------------------------------------------------------
    pcoll = collection("PROPS")
    for p in plan["props"]:
        if p["type"] == "door" and world.door is not None: world.props[p["id"]] = world.door; continue
        ob = P.make_prop(p["type"], p["id"], pcoll, p.get("scale", 1.0)); world.props[p["id"]] = ob
    sc.frame_set(0)

    # 4. performance: expressions + actions interleaved in time order ----------------------------------------
    evs = [(e["f0"], 0, "expr", e) for e in plan["expressions"]] + [(a["f0"], 1, "act", a) for a in plan["actions"]]
    evs.sort(key=lambda t: (t[0], t[1]))
    for f0, _, kind, e in evs:
        u = world.uid(e["character"])
        if not u: report["warnings"].append(f"unknown character {e['character']}"); continue
        ctl = world.ctls[u]
        try:
            if kind == "expr": X.set_expression(ctl.ch.uid, e["expression"], e["intensity"], e["f0"], max(2, e["df"]), ctl=ctl)
            else: animlib.run(ctl, e["action"], e["f0"], max(2, e["df"]), e.get("params") or {}, world)
        except Exception as ex:            # one broken action must never kill a whole episode build
            report["warnings"].append(f"{kind} {e.get('action') or e.get('expression')} on {e['character']} @ {f0}: {type(ex).__name__}: {ex}")
    for ctl in world.ctls.values():
        X.schedule_blinks(ctl, 0, N); X.idle_layer(ctl, 0, N, seed=1)
        if getattr(ctl, "crying", None) is not None and ctl.crying: pass
    for ctl in world.ctls.values(): ctl.flush()
    sc.frame_set(0)

    # 5. ownership (hand-overs) + eating ------------------------------------------------------------------
    for p in plan["props"]:
        ob = world.props[p["id"]]
        if p["type"] == "door" and ob is world.door: continue
        tl = [(int(f), o) for f, o in p["timeline"]]
        P.build_ownership(ob, world, tl, 0, N)
        if p["type"] == "scarf": P.scarf_wind(ob, 0, N, plan["weather"]["wind"], seed=3)
    for a in plan["actions"]:
        if a["action"] != "eat": continue
        for p in plan["props"]:
            own = _owner_at(p["timeline"], a["f0"] + 1)
            if own and own.startswith(f"char:{a['character']}:") and p["type"] in ("bread", "bread_loaf"):
                ob = world.props[p["id"]]; end = a["f0"] + a["df"]
                for fr, s in ((a["f0"], 1.0), (end, .3)): ob.scale = (s, s, s); ob.keyframe_insert("scale", frame=fr)
    for cs in plan.get("consume", []):
        ob = world.props.get(cs["object"])
        if ob:
            ob.scale = (1, 1, 1); ob.keyframe_insert("scale", frame=max(0, cs["frame"] - 1)); ob.scale = (.001,) * 3; ob.keyframe_insert("scale", frame=cs["frame"] + 6)
            ob.hide_render = True; ob.keyframe_insert("hide_render", frame=cs["frame"] + 7); ob.hide_render = False; ob.keyframe_insert("hide_render", frame=0)

    # 6. camera ------------------------------------------------------------------------------------------------
    cam, tgt, crep = stage.build_camera(sc, world, plan["camera"], N)
    world.cam = cam; report["camera"] = crep
    fr = stage.validate_framing(sc, cam, world, plan["camera"], plan["width"], plan["height"])
    report["framing"] = fr; sc.frame_set(0)
    for i in fr["issues"]: report["warnings"].append("framing: " + i)

    # 7. lighting + weather -------------------------------------------------------------------------------------
    pts = [c.root_world(0) for c in world.ctls.values()]; focus = sum(pts, Vector()) / max(1, len(pts)) + Vector((0, 0, .25))
    cam0 = Vector(crep[0]["start"]) if crep else focus + Vector((0, -2, 1))
    ctx = dict(params=plan["lighting_params"], focus=focus, cam=cam0, weather=plan["weather"], anchors={k: list(v) for k, v in world.anchors.items()}, env_name=plan["env"])
    blend = plan.get("lighting_blend")
    stage.setup_lighting(sc, plan["lighting"], ctx, blend, fps, N, fog=quality != "draft")
    sc.view_settings.exposure = {"bakery_interior": -1.3, "sunny_bakery_street": -.3}.get(plan["env"], -.8)
    wcoll = collection("WEATHER"); w = plan["weather"]
    if w["rain"] > 0.01 and plan["env"] != "bakery_interior" and plan["env"] != "sunny_bakery_street":
        stage.rain(wcoll, w["rain"], w["wind"], fps, center=(focus.x, focus.y + 1, 0))
        puddles = [o for o in bpy.data.objects if "puddle" in o.name][:5]; stage.ripples(wcoll, puddles, fps, w["rain"])
        if plan["env"] in ("cardboard_shelter", "crate_alley", "bakery_exterior"):
            stage.drips(wcoll, [(focus.x + dx, focus.y + .3, 1.9) for dx in (-.6, .1, .8)], fps, w["rain"])
    if plan["env"] == "bakery_interior":
        stage.steam(wcoll, (3.0, 2.7, 1.45), fps, 5, seed=2); stage.flour(wcoll, (0, 2.0, 0.6), fps, 30)
        ol = bpy.data.objects.get("int.ovenlight")
        if ol: stage.flicker(ol, 0, N)
    if plan["env"] == "sunny_bakery_street": stage.flour(wcoll, (0, 1.8, 1.2), fps, 18, seed=4, span=(2, 1, .8))
    for o in bpy.data.objects:
        if o.name.startswith("milk") and o.type == "MESH" and plan["env"] == "bakery_interior":
            stage.steam(wcoll, (o.matrix_world.translation.x, o.matrix_world.translation.y, o.matrix_world.translation.z + .12), fps, 2, seed=7, color="#F5F5F5")
    report["props"] = {k: v.name for k, v in world.props.items()}
    sc.frame_set(0); bpy.ops.wm.save_as_mainfile(filepath=out_blend)
    log(f"saved {out_blend}: {len(bpy.data.objects)} objects, {len(report['warnings'])} warnings")
    return report
