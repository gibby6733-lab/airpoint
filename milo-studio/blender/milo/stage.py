"""Lighting presets, weather/FX (deterministic, random-access friendly) and the cinematic camera engine."""
from __future__ import annotations
import math, random
import bpy, bmesh
from mathutils import Vector, Matrix
from . import materials as M
from .util import new_mesh_obj, link, collection, hex_rgba, fcurves, ellipsoid, tube

# ====================================================================== LIGHTING
def _world(scene, color, strength, fog=0.0, name="World"):
    w = bpy.data.worlds.new(name); w.use_nodes = True; nt = w.node_tree; bg = nt.nodes["Background"]
    bg.inputs["Color"].default_value = (*color, 1); bg.inputs["Strength"].default_value = strength
    if fog > 0:
        vs = nt.nodes.new("ShaderNodeVolumeScatter"); vs.inputs["Density"].default_value = fog; vs.inputs["Anisotropy"].default_value = .35; vs.inputs["Color"].default_value = (.7, .78, 1, 1)
        nt.links.new(vs.outputs[0], nt.nodes["World Output"].inputs["Volume"])
    scene.world = w; return w

def _L(name, kind, loc, energy, color, size, group, target=None, rot=None, spot=None):
    l = bpy.data.lights.new(name, kind); l.color = color; l.energy = energy
    if kind == "AREA": l.size = size
    elif kind == "SUN": l.angle = math.radians(size)
    elif kind in ("POINT", "SPOT"): l.shadow_soft_size = size
    if kind == "SPOT": l.spot_size = math.radians(spot or 60); l.spot_blend = .7
    ob = bpy.data.objects.new(name, l); ob.location = loc; link(ob, collection("LIGHTS"))
    if target is not None: ob.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    if rot: ob.rotation_euler = [math.radians(r) for r in rot]
    ob["lgroup"] = group; ob["base_energy"] = energy; return ob

def preset_cold_rainy_night(ctx):
    morning = ctx["params"].get("time") == "morning"; f = ctx["focus"]
    col = (.07, .1, .2) if not morning else (.35, .42, .55); st = .9 if not morning else 1.4
    L = [_L("moon", "SUN", (0, -5, 8), 1.1 if not morning else 2.2, (.55, .62, 1.0) if not morning else (.8, .85, 1.0), 6, "cold_rainy_night", f + Vector((0, 0, 0))),
         _L("rim_purple", "AREA", f + Vector((-1.6, 2.2, 1.4)), 140, (.6, .4, 1.0), 2.0, "cold_rainy_night", f),
         _L("sky_fill", "AREA", f + Vector((0, -1.5, 3.5)), 60 if not morning else 160, (.5, .6, 1.0), 6, "cold_rainy_night", f)]
    return dict(world=(col, st, ctx["weather"]["mist"] * .02), lights=L, practical=1.0)

def preset_emotional_close_up(ctx):
    f, c = ctx["focus"], ctx["cam"]; d = (c - f).normalized(); side = d.cross(Vector((0, 0, 1))).normalized()
    L = [_L("key_soft", "AREA", f + d * 1.0 + side * .8 + Vector((0, 0, .7)), 85, (1, .86, .68), .9, "emotional_close_up", f),
         _L("fill_cool", "AREA", f + d * 1.0 - side * 1.0 + Vector((0, 0, .2)), 22, (.65, .75, 1), 1.2, "emotional_close_up", f),
         _L("rim_gentle", "AREA", f - d * .9 + side * .4 + Vector((0, 0, .8)), 60, (1, .8, .6), .6, "emotional_close_up", f)]
    return dict(world=None, lights=L, practical=0.8)

def preset_warm_bakery(ctx):
    f = ctx["focus"]; door = ctx["anchors"].get("door", [0, 1.8, 0])
    L = [_L("golden_fill", "AREA", f + Vector((0, -1.6, 1.6)), 45, (1, .72, .42), 2.5, "warm_bakery", f),
         _L("amber_kick", "AREA", f + Vector((1.6, -.6, .9)), 25, (1, .6, .3), 1.2, "warm_bakery", f)]
    if ctx["env_name"] in ("bakery_exterior", "rainy_street"):
        L.append(_L("door_spill", "SPOT", Vector(door) + Vector((0, 0.3, 1.4)), 140, (1, .66, .35), .35, "warm_bakery", Vector(door) + Vector((0, -1.4, 0)), spot=100))
    return dict(world=((.05, .035, .03), .8, 0.0) if ctx["env_name"].startswith("bakery_int") else None, lights=L, practical=1.7)

def preset_hopeful_morning(ctx):
    f = ctx["focus"]
    L = [_L("sunlight", "SUN", (3, -6, 6), 4.2, (1, .86, .62), 3, "hopeful_morning", f),
         _L("sky_soft", "AREA", f + Vector((0, -2, 3)), 140, (.8, .88, 1), 6, "hopeful_morning", f)]
    return dict(world=((.55, .72, 1.0), 1.1, 0.0), lights=L, practical=.45)

PRESETS = {"cold_rainy_night": preset_cold_rainy_night, "emotional_close_up": preset_emotional_close_up, "warm_bakery": preset_warm_bakery, "hopeful_morning": preset_hopeful_morning}

def setup_lighting(scene, names, ctx, blend=None, fps=30, f_end=100, fog=True):
    """Build all preset lights; optionally cross-fade two presets (blend={'from','to','at','dur'} in frames)."""
    all_names = list(names) + ([blend["from"]] if blend and blend["from"] not in names else [])
    world_set, practical = None, 1.0; results = {}
    for n in all_names:
        r = PRESETS[n](ctx); results[n] = r
    base = None
    for n in all_names:                        # first preset with a world defines the sky
        if results[n]["world"]: base = results[n]["world"]; break
    if base is None: base = ((.06, .08, .16), .8, 0.0)
    if blend and blend["from"] in results and results[blend["from"]]["world"]: base = results[blend["from"]]["world"]
    col, st, fogd = base; w = _world(scene, col, st, fogd if fog else 0.0)
    if blend:
        a, b = results[blend["from"]], results[blend["to"]]; f0, f1 = int(blend["at"]), int(blend["at"] + blend["dur"])
        for ob in a["lights"]:
            for fr, v in ((f0, 1.0), (f1, 0.0)): ob.data.energy = ob["base_energy"] * v; ob.data.keyframe_insert("energy", frame=fr)
        for ob in b["lights"]:
            for fr, v in ((f0, 0.0), (f1, 1.0)): ob.data.energy = ob["base_energy"] * v; ob.data.keyframe_insert("energy", frame=fr)
        if b["world"]:
            bg = w.node_tree.nodes["Background"]; c0, s0 = col, st; c1, s1 = b["world"][0], b["world"][1]
            for fr, (c, s) in ((f0, (c0, s0)), (f1, (c1, s1))):
                bg.inputs["Color"].default_value = (*c, 1); bg.inputs["Strength"].default_value = s
                bg.inputs["Color"].keyframe_insert("default_value", frame=fr); bg.inputs["Strength"].keyframe_insert("default_value", frame=fr)
        pm0, pm1 = a["practical"], b["practical"]; _practical_keys(pm0, pm1, f0, f1)
        practical = pm1
    else:
        practical = max(r["practical"] for r in results.values()) if len(results) > 1 and "emotional_close_up" not in results else results[names[0]]["practical"]
        if "warm_bakery" in results: practical = results["warm_bakery"]["practical"]
        _practical_keys(practical, practical, 0, 1)
    return practical

def _practical_keys(m0, m1, f0, f1):
    for ob in bpy.data.objects:
        if ob.type == "LIGHT" and ob.get("practical"):
            for fr, m in ((f0, m0), (f1, m1)): ob.data.energy = ob["base_energy"] * m; ob.data.keyframe_insert("energy", frame=fr)

# ====================================================================== WEATHER / FX
def _cycle(ob, path, index, f0, f1, v0, v1, linear=True):
    ob.animation_data_create() if not ob.animation_data else None
    setattr_idx(ob, path, index, v0); ob.keyframe_insert(path, index=index, frame=f0)
    setattr_idx(ob, path, index, v1); ob.keyframe_insert(path, index=index, frame=f1)
    for fc in fcurves(ob):
        if fc.data_path == path and fc.array_index == index:
            for kp in fc.keyframe_points: kp.interpolation = "LINEAR" if linear else "BEZIER"
            if not any(m.type == "CYCLES" for m in fc.modifiers): fc.modifiers.new("CYCLES")
def setattr_idx(ob, path, i, v):
    a = getattr(ob, path)
    try: a[i] = v
    except TypeError: setattr(ob, path, v)

def _alpha_mat(name, color, strength, alpha_from_objcolor=False, alpha=.5):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N, L_ = nt.nodes, nt.links
    for n in list(N): N.remove(n)
    e = N.new("ShaderNodeEmission"); e.inputs["Color"].default_value = hex_rgba(color); e.inputs["Strength"].default_value = strength
    t = N.new("ShaderNodeBsdfTransparent"); mx = N.new("ShaderNodeMixShader"); o = N.new("ShaderNodeOutputMaterial")
    if alpha_from_objcolor:
        oi = N.new("ShaderNodeObjectInfo"); sp = N.new("ShaderNodeSeparateColor"); L_.new(oi.outputs["Color"], sp.inputs[0])
        # object color alpha cannot be split from RGB; use red channel as the fade value (we key ob.color[0])
        L_.new(sp.outputs["Red"], mx.inputs[0])
    else: mx.inputs[0].default_value = alpha
    L_.new(t.outputs[0], mx.inputs[1]); L_.new(e.outputs[0], mx.inputs[2]); L_.new(mx.outputs[0], o.inputs[0])
    try: m.surface_render_method = "BLENDED"
    except Exception: pass
    return m

def rain(coll, intensity: float, wind: float, fps: int, center=(0, 1, 0), span=(11, 7), top=5.0, seed=11):
    if intensity <= 0.01: return []
    out = []; wdir = Vector((1, 0, 0)) * wind * .6
    for li, (n, speed, w, ln, st) in enumerate(((520, 10.0, .0035, .55, 2.4), (360, 7.5, .005, .45, 2.0), (170, 5.5, .007, .35, 1.6))):
        rng = random.Random(seed + li); bm = bmesh.new(); cnt = int(n * intensity)
        for copy in (0, 1):
            for _ in range(cnt):
                x, y = center[0] + rng.uniform(-span[0] / 2, span[0] / 2), center[1] + rng.uniform(-span[1] / 2 - 2, span[1] / 2); z = rng.uniform(0, top) - copy * top
                sh = Vector(wdir) * ln
                v = [bm.verts.new((x - w, y, z)), bm.verts.new((x + w, y, z)), bm.verts.new((x + w + sh.x, y, z + ln)), bm.verts.new((x - w + sh.x, y, z + ln))]; bm.faces.new(v)
        m = _alpha_mat(f"rain.mat{li}", "#CFE4FF", st, alpha=.35 + .2 * intensity)
        ob = new_mesh_obj(f"rain.layer{li}", bm, m, coll, smooth=False); ob.visible_shadow = False
        T = int(top / speed * fps); _cycle(ob, "location", 2, 0, T, 0.0, -top); out.append(ob)
    return out

def ripples(coll, puddles, fps: int, intensity: float):
    out = []
    for pi, p in enumerate(puddles):
        for k in range(2):
            rng = random.Random(pi * 7 + k); x = p.location.x + rng.uniform(-.2, .2); y = p.location.y + rng.uniform(-.1, .1)
            pts = [Vector((math.cos(2 * math.pi * i / 20), math.sin(2 * math.pi * i / 20), 0)) for i in range(20)]
            r = tube(f"ripple{pi}_{k}", pts, [.012] * 20, _alpha_mat(f"ripple{pi}{k}", "#DDEBFF", 2.0, True), coll, 4, 0, closed=True, cap=False, flat=(1, .3)); r.location = (x, y, .007)
            T = int((26 + 5 * k) * (1.3 - .5 * intensity)); off = int(rng.uniform(0, T))
            _cycle(r, "scale", 0, -off, T - off, .05, 1.3); _cycle(r, "scale", 1, -off, T - off, .05, 1.3); _cycle(r, "scale", 2, -off, T - off, 1, 1)
            r.color = (.9, .9, .9, 1); r.animation_data_create()
            r.color[0] = .9; r.keyframe_insert("color", index=0, frame=-off); r.color[0] = 0.0; r.keyframe_insert("color", index=0, frame=T - off)
            for fc in fcurves(r):
                if fc.data_path == "color":
                    for kp in fc.keyframe_points: kp.interpolation = "LINEAR"
                    fc.modifiers.new("CYCLES")
            out.append(r)
    return out

def drips(coll, points, fps, intensity=1.0, seed=5):
    out = []; m = M.water_drop("drip.mat")
    for i, (x, y, z) in enumerate(points):
        rng = random.Random(seed + i); T = int(fps * rng.uniform(.9, 1.5)); off = int(rng.uniform(0, T))
        d = ellipsoid(f"drip{i}", (0, 0, 0), (.007, .007, .012), m, coll, 8, 6, 0); d.location = (x, y, z)
        _cycle(d, "location", 2, -off, T - off, z, .02)
        s = ellipsoid(f"drip_splash{i}", (x, y, .01), (.03, .03, .003), m, coll, 8, 6, 0)
        _cycle(s, "scale", 0, -off + T - 4, -off + T + 6, 0.01, 1.0); _cycle(s, "scale", 1, -off + T - 4, -off + T + 6, .01, 1.0); out += [d, s]
    return out

def steam(coll, pos, fps, count=5, seed=2, color="#FFFFFF"):
    out = []
    for i in range(count):
        rng = random.Random(seed + i); T = int(fps * 1.8); off = int(i * T / count)
        b = ellipsoid(f"steam{seed}_{i}", (0, 0, 0), (.025, .025, .04), _alpha_mat(f"steam{seed}{i}", color, .6, True), coll, 8, 6, 0)
        b.location = (pos[0] + rng.uniform(-.015, .015), pos[1] + rng.uniform(-.015, .015), pos[2]); b.color = (.5, .5, .5, 1); b.animation_data_create()
        _cycle(b, "location", 2, -off, T - off, pos[2], pos[2] + .22)
        for ax in (0, 1): _cycle(b, "scale", ax, -off, T - off, .5, 1.8)
        b.color[0] = 0.0; b.keyframe_insert("color", index=0, frame=-off); b.color[0] = .5; b.keyframe_insert("color", index=0, frame=T // 3 - off); b.color[0] = 0.0; b.keyframe_insert("color", index=0, frame=T - off)
        for fc in fcurves(b):
            if fc.data_path == "color": fc.modifiers.new("CYCLES")
        out.append(b)
    return out

def flour(coll, center, fps, count=40, seed=9, span=(3, 2, 1.6)):
    rng = random.Random(seed); m = _alpha_mat("flour.mat", "#FFF6E0", 2.0, alpha=.55); out = []
    for i in range(count):
        p = ellipsoid(f"flour{i}", (0, 0, 0), (.004,) * 3, m, coll, 6, 4, 0); p.location = (center[0] + rng.uniform(-span[0], span[0]) / 2, center[1] + rng.uniform(-span[1], span[1]) / 2, center[2] + rng.uniform(0, span[2]))
        T = int(fps * rng.uniform(8, 14)); z0 = p.location.z; _cycle(p, "location", 2, 0, T, z0, z0 - .6); _cycle(p, "location", 0, 0, T, p.location.x, p.location.x + rng.uniform(-.3, .3)); out.append(p)
    return out

def flicker(light, f0, f1, seed=3, depth=.12):
    rng = random.Random(seed); base = light.data.energy
    for f in range(f0, f1 + 4, 4): light.data.energy = base * (1 - depth * rng.random()); light.data.keyframe_insert("energy", frame=f)

# ====================================================================== CAMERA
SHOTS = {  # visible frame height as multiples of the target character's height, default focal mm (9:16 portrait: head+shoulders close-up ~ 2x height)
    "extreme_close_up": (1.25, 85), "close_up": (2.3, 75), "medium": (3.2, 50), "full_body": (3.6, 40), "wide": (7.0, 28),
    "over_the_shoulder": (2.2, 55), "low_angle": (3.0, 35), "high_angle": (3.2, 40), "tracking": (3.0, 45), "reveal": (3.0, 40), "reaction": (1.7, 80)}
FSTOP = {"extreme_close_up": 2.0, "close_up": 2.8, "reaction": 2.4, "medium": 4.0, "over_the_shoulder": 3.2, "tracking": 4.0, "reveal": 4.0, "full_body": 5.6, "low_angle": 5.0, "high_angle": 5.0, "wide": 8.0}

def make_camera(scene, width, height):
    cd = bpy.data.cameras.new("MiloCam"); cd.sensor_fit = "VERTICAL"; cd.sensor_height = 36.0; cd.clip_start = .02; cd.clip_end = 200
    cam = bpy.data.objects.new("MiloCam", cd); link(cam, collection("CAMERA")); scene.camera = cam
    tgt = bpy.data.objects.new("CamTarget", None); tgt.empty_display_type = "SPHERE"; tgt.empty_display_size = .05; link(tgt, collection("CAMERA"))
    c = cam.constraints.new("TRACK_TO"); c.target = tgt; c.track_axis = "TRACK_NEGATIVE_Z"; c.up_axis = "UP_Y"
    cd.dof.use_dof = True; cd.dof.focus_object = tgt
    return cam, tgt

def build_camera(scene, world, keys: list[dict], f_end: int, shift_y=-0.075):
    """keys: [{'f0','f1','shot','target','move','azimuth','elevation','focal','amount'}], frames are scene-local."""
    cam, tgt = make_camera(scene, scene.render.resolution_x, scene.render.resolution_y); cd = cam.data; cd.shift_y = shift_y
    report = []
    for i, k in enumerate(keys):
        f0, f1 = k["f0"], k["f1"]; shot = k["shot"]; hk, focal0 = SHOTS[shot]; focal = k.get("focal") or focal0
        a, b = world.target_pos(k["target"], f0 + 1), world.target_pos(k["target"], f1 - 1); ch = world.target_height(k["target"])
        hfr = hk * ch if shot != "wide" else max(hk * ch, 3.4)
        az, el, amt, move = k.get("azimuth", 20.0), k.get("elevation", 4.0), k.get("amount", 1.0), k.get("move", "static")
        az += world.facing(k["target"], f0 + 4)      # azimuth is relative to where the subject faces (0 = camera in front of them)
        if shot == "low_angle": el = -9
        if shot == "high_angle": el = 28
        mid = (a + b) / 2; disp = (b - a).length
        if move not in ("track", "pan", "reveal_pan") and disp < .25: a = b = mid
        h0 = h1 = hfr; az0 = az1 = az; el0 = el1 = el; lat = Vector(0, 0, 0) if False else Vector((0, 0, 0))
        if move == "dolly_in": h1 = hfr * (1 - .3 * amt)
        elif move == "dolly_out": h1 = hfr * (1 + .35 * amt)
        elif move == "push_to_face": h0, h1 = hfr * 1.0, hfr * .6
        elif move == "pull_back": h1 = hfr * (1 + .7 * amt); el1 = el + 6
        elif move == "orbit": az1 = az + 42 * amt
        elif move == "tilt": el1 = el + 14 * amt
        elif move == "pan": az0, az1 = az - 10 * amt, az + 10 * amt
        side = Vector((math.cos(math.radians(az)), math.sin(math.radians(az)), 0))
        a_s, b_s = Vector(a), Vector(b)
        if move == "reveal_pan": a_s = a - side * hfr * .55
        def cam_pos(t, h, az_, el_):
            d = h * focal / 36.0; d_xy = d * math.cos(math.radians(el_)); r = math.radians(az_)
            return t + Vector((math.sin(r) * d_xy, -math.cos(r) * d_xy, d * math.sin(math.radians(el_))))
        # occlusion avoidance: raise / swing the camera until the line of sight to the subject is clear
        dg = bpy.context.evaluated_depsgraph_get()
        def clear(p, t, fr):
            scene.frame_set(int(fr)); dg = bpy.context.evaluated_depsgraph_get(); d = t - p; dist = d.length
            for off in (Vector((0, 0, 0)), Vector((0, 0, .05))):          # two rays so a thin limb does not count as a block
                hit, *_ = scene.ray_cast(dg, p, (t + off - p).normalized(), distance=dist * .8)
                if hit: return False
            return True
        for dz, daz in ((0, 0), (8, 0), (0, 35), (0, -35), (0, 70), (0, -70), (16, 35), (16, -35), (28, 0), (28, 50), (28, -50)):
            q0 = cam_pos(a_s, h0, az0 + daz, el0 + dz); q1 = cam_pos(b_s, h1, az1 + daz, el1 + dz)
            if clear(q0, a_s, f0 + 4) and clear(q1, b_s, max(f0 + 4, f1 - 4)): break
        else: dz, daz = 0, 0; q0, q1 = cam_pos(a_s, h0, az0, el0), cam_pos(b_s, h1, az1, el1)
        p0, p1 = q0, q1
        for fr, p, t, kind in ((f0, p0, a_s, "BEZIER"), (f1 - 1, p1, b_s, "CONSTANT")):
            cam.location = p; tgt.location = t; cd.lens = focal; cd.dof.aperture_fstop = FSTOP.get(shot, 4.0)
            for dp, obj in (("location", cam), ("location", tgt)): obj.keyframe_insert(dp, frame=fr)
            cd.keyframe_insert("lens", frame=fr); cd.dof.keyframe_insert("aperture_fstop", frame=fr)
        report.append(dict(f0=f0, f1=f1, shot=shot, focal=focal, move=move, frame_h=round(hfr, 3), start=list(map(lambda v: round(v, 3), p0)), end=list(map(lambda v: round(v, 3), p1))))
    for ob in (cam, tgt):
        for fc in fcurves(ob):
            for kp in fc.keyframe_points:
                kp.interpolation = "BEZIER" if kp.co.x in [k["f0"] for k in keys] else "CONSTANT"
                if kp.interpolation == "BEZIER": kp.handle_left_type = kp.handle_right_type = "AUTO_CLAMPED"
    for fc in fcurves(cd):
        for kp in fc.keyframe_points: kp.interpolation = "CONSTANT"
    return cam, tgt, report

def validate_framing(scene, cam, world, keys, W=1080, H=1920):
    """Project key face points into the frame; verify they sit inside the platform-safe region."""
    from bpy_extras.object_utils import world_to_camera_view
    top, bottom, right = 180 / H, 1 - 360 / H, 1 - 170 / W; issues = []; samples = []
    for k in keys:
        chars = world.chars_for_target(k["target"])
        for f in (k["f0"] + 2, (k["f0"] + k["f1"]) // 2, k["f1"] - 3):
            scene.frame_set(f)
            for cid in chars:
                for bone in ("eye.L", "eye.R"):
                    p = world.bone_world(cid, bone); v = world_to_camera_view(scene, cam, p)
                    inside_frame = 0 < v.x < 1 and 0 < v.y < 1 and v.z > 0
                    y_top = 1 - v.y
                    ok = inside_frame and 0.02 < v.x < right and top < y_top < bottom
                    samples.append(dict(frame=f, char=cid, bone=bone, x=round(v.x, 3), y_from_top=round(y_top, 3), ok=ok, in_frame=inside_frame))
                    if not ok and inside_frame is False and k["shot"] in ("reveal", "wide") and k["move"] in ("reveal_pan", "pan"): continue
                    if not ok: issues.append(f"frame {f} {cid}.{bone} at x={v.x:.2f}, y={y_top:.2f} outside safe zone (shot {k['shot']})")
    return dict(issues=sorted(set(issues))[:40], samples=samples[:60])
