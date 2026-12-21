"""Procedural character builder: mesh + skinning weights + full rig + face + accessories.

Conventions: Z up, character faces -Y, ".L" is +X. Armature object sits at the origin while building.
Rigid pieces are bone-parented; soft pieces (torso, limbs, tail, mouth) use vertex groups + Armature modifier.
"""
from __future__ import annotations
import math
from dataclasses import dataclass, field
import bpy, bmesh
from mathutils import Vector, Matrix
from . import materials as M
from .util import (ellipsoid, tube, new_mesh_obj, link, collection, hex_rgba, ring_path, seg_dist, bone_parent, smooth_cap_shell)

SIDES = (("L", 1.0), ("R", -1.0))

@dataclass
class Character:
    id: str; uid: str; cdef: dict; outfit: str
    rig: bpy.types.Object = None
    parts: dict = field(default_factory=dict)       # name -> object
    deformed: list = field(default_factory=list)    # (object, [bone names])
    rigid: list = field(default_factory=list)       # (object, bone)
    dims: dict = field(default_factory=dict)
    fur_mats: list = field(default_factory=list)
    collection: bpy.types.Collection = None

def _ob_at(name, center, radii, mat, coll, seg=24, rings=14, subsurf=1):
    """Ellipsoid whose origin sits at its centre (needed for object-space eye shading and bone parenting)."""
    ob = ellipsoid(name, (0, 0, 0), radii, mat, coll, seg, rings, subsurf); ob.location = Vector(center); bpy.context.view_layer.update(); return ob

def build_character(cdef: dict, outfit: str | None = None, quality: str = "medium", wet: float = 0.0, uid: str | None = None, coll=None) -> Character:
    cid = cdef["id"]; uid = uid or cid; outfit = outfit or cdef.get("default_outfit", "default")
    of = cdef["outfits"].get(outfit, next(iter(cdef["outfits"].values())))
    S, P, pal = cdef.get("scale", 1.0), cdef["proportions"], cdef["palette"]
    coll = coll or collection(f"CH_{uid}")
    ch = Character(cid, uid, cdef, outfit, collection=coll)
    sub = {"low": 1, "medium": 2, "high": 2}.get(quality, 2)

    # ------------------------------------------------------------- dimensions
    hr, bh, bw = P["head_r"] * S, P["body_h"] * S, P["body_w"] * S
    leg, arm = P["leg_len"] * S, P["arm_len"] * S
    sq = P.get("head_squash", [1, 1, 1]); hrx, hry, hrz = hr * sq[0], hr * sq[1], hr * sq[2]
    er, eg = P["eye_r"] * S, P["eye_gap"] * S
    hip_z = leg; neck_z = hip_z + bh; head_c = neck_z + hrz * 0.78
    D = dict(S=S, hr=hr, bh=bh, bw=bw, leg=leg, arm=arm, hip_z=hip_z, neck_z=neck_z, head_c=head_c, hrx=hrx, hry=hry, hrz=hrz, er=er, eg=eg)
    ch.dims = D
    def on_head(x, dz, inset=0.0):
        """Point on the head ellipsoid surface at lateral x, vertical offset dz (front)."""
        t = 1 - (x / hrx) ** 2 - (dz / hrz) ** 2
        y = -hry * math.sqrt(max(t, 0.02)); return Vector((x, y + inset, head_c + dz))

    # ------------------------------------------------------------- materials
    mats = {}
    def furm(key, base, tip=None, **kw):
        m = M.fur(f"{uid}.{key}", base, tip or base, messy=of.get("fur_messy", 0), dirt=of.get("dirt", 0), wet=wet, seed=len(ch.fur_mats) * 3.7, **kw)
        ch.fur_mats.append(m); return m
    mats["fur"] = furm("fur", pal["main"], pal["light"])
    mats["cream"] = furm("cream", pal["cream"], pal["light"] if cdef["id"] != "bella" else pal["cream"])
    mats["stripe"] = furm("stripe", pal["stripe"], pal["main"])
    mats["tail"] = furm("tail", pal["main"], pal["light"], rings=cdef["markings"].get("tail_rings", 0), ring_color=pal["stripe"]) if cdef["markings"].get("tail_rings") else mats["fur"]
    mats["nose"] = M.new(f"{uid}.nose", pal["nose"], 0.35, **{"coat_weight": 0.3})
    mats["inner"] = M.new(f"{uid}.inner", pal["inner_ear"], 0.7, **{"subsurface_weight": 0.3})
    mats["pad"] = M.new(f"{uid}.pad", pal["pad"], 0.6)
    mats["mouth"] = M.new(f"{uid}.mouth", "#5A1F26", 0.5)
    mats["whisker"] = M.new(f"{uid}.whisker", "#FFFFFF", 0.3)
    mats["eye"] = M.eye(f"{uid}.eye", pal["iris"], P.get("pupil_scale", 1.0)); mats["hl"] = M.emission(f"{uid}.hl", "#FFFFFF", 14.0)
    mats["line"] = M.new(f"{uid}.line", "#2A1612", 0.5)
    mats["brow"] = furm("brow", pal["stripe"] if cdef["markings"] else pal["main"])

    # ------------------------------------------------------------- key points / skeleton
    V = lambda *a: Vector(a[0] if len(a) == 1 else a); lx = bw * 0.52
    tail_type, tail_len = P["tail"], P["tail_len"] * S
    nseg = {"stub": 2, "small_puff": 3, "long": 6, "fluffy_curve": 5}[tail_type]
    R_ = tail_len / 1.8; tpts = []
    for i in range(nseg + 1):
        a = math.radians(115 * i / nseg); tpts.append(V((0.03 * S * math.sin(2 * a), bw * 0.8 + R_ * math.sin(a) * 1.05, hip_z + bh * 0.12 + R_ * (1 - math.cos(a)) * 0.95)))
    tail_names = ["tail_base"] + [f"tail.{i:02d}" for i in range(1, nseg - 1)] + ["tail_tip"]
    ex_ = eg; eyez = -hrz * 0.04
    eyec = {sd: on_head(ex_ * s, eyez, inset=er * 0.42) for sd, s in SIDES}
    nose_p = on_head(0, -hrz * 0.30, inset=-hry * 0.12 * P["muzzle"] / 0.05)
    mouth_z = -hrz * 0.42; mouth_w = hrx * 0.28
    ear_x = hrx * 0.58; ear_base_z = head_c + hrz * 0.78; ear_len = P["ear_size"] * S * (4.2 if P["ear"] == "long" else 2.6 if P["ear"] == "pointed" else 1.6 if P["ear"] == "round" else 2.4)
    sh_z = hip_z + bh * 0.80; sx = bw * 0.98
    bones = []  # (name, head, tail, parent, deform)
    def B(n, h, t, p=None, d=True): bones.append((n, V(h), V(t), p, d))
    B("root", (0, 0, 0), (0, -0.08 * S, 0), None, False)
    B("pelvis", (0, 0, hip_z), (0, 0, hip_z + bh * .3), "root"); B("spine", (0, 0, hip_z + bh * .3), (0, 0, hip_z + bh * .65), "pelvis")
    B("chest", (0, 0, hip_z + bh * .65), (0, 0, neck_z), "spine"); B("neck", (0, 0, neck_z), (0, 0, neck_z + hrz * .25), "chest")
    B("head", (0, 0, neck_z + hrz * .25), (0, 0, head_c + hrz), "neck")
    for sd, s in SIDES:
        B(f"upper_arm.{sd}", (sx * s, 0, sh_z), (sx * 1.04 * s, -0.012 * S, sh_z - arm * .5), "chest"); B(f"forearm.{sd}", (sx * 1.04 * s, -0.012 * S, sh_z - arm * .5), (sx * 1.0 * s, -0.03 * S, sh_z - arm * .95), f"upper_arm.{sd}")
        B(f"paw.{sd}", (sx * 1.0 * s, -0.03 * S, sh_z - arm * .95), (sx * 1.0 * s, -0.05 * S, sh_z - arm * 1.18), f"forearm.{sd}")
        B(f"thigh.{sd}", (lx * s, 0, hip_z), (lx * s, -0.02 * S, hip_z - leg * .5), "pelvis"); B(f"shin.{sd}", (lx * s, -0.02 * S, hip_z - leg * .5), (lx * s, 0, leg * .1), f"thigh.{sd}")
        B(f"foot.{sd}", (lx * s, 0, leg * .1), (lx * s, -leg * .7, 0.01 * S), f"shin.{sd}")
        B(f"ik_foot.{sd}", (lx * s, 0, leg * .1), (lx * s, -leg * .7, 0.01 * S), None, False); B(f"ik_knee.{sd}", (lx * s * 1.6, -leg * 2.2, hip_z - leg * .5), (lx * s * 1.6, -leg * 2.4, hip_z - leg * .5), "root", False)
        B(f"ik_paw.{sd}", (sx * s, -0.03 * S, sh_z - arm * .95), (sx * s, -0.05 * S, sh_z - arm * 1.18), "root", False); B(f"ik_elbow.{sd}", (sx * 1.6 * s, arm * 1.8, sh_z - arm * .5), (sx * 1.6 * s, arm * 2.0, sh_z - arm * .5), "root", False)
        B(f"eye.{sd}", eyec[sd], eyec[sd] + V((0, -er * 1.2, 0)), "head"); B(f"eyelid.{sd}", eyec[sd], eyec[sd] + V((0, -er * 1.2, 0)), "head")
        B(f"brow.{sd}", on_head(ex_ * s, eyez + er * 2.0, inset=er * .2), on_head(ex_ * s, eyez + er * 2.0, inset=-er * .6), "head")
        B(f"mouth_corner.{sd}", on_head(mouth_w * s, mouth_z), on_head(mouth_w * s, mouth_z) + V((0, -0.01 * S, 0)), "head")
        B(f"ear.{sd}", (ear_x * s, -hry * .05, ear_base_z - hrz * .12), (ear_x * s * 1.18, -hry * .05, ear_base_z - hrz * .12 + ear_len * .55), "head")
        B(f"ear_tip.{sd}", (ear_x * s * 1.18, -hry * .05, ear_base_z - hrz * .12 + ear_len * .55), (ear_x * s * 1.3, -hry * .05, ear_base_z - hrz * .12 + ear_len), f"ear.{sd}")
    B("jaw", on_head(0, -hrz * .55, inset=hry * .55), on_head(0, -hrz * .55), "head"); B("nose", nose_p + V((0, hry * .02, 0)), nose_p + V((0, -hry * .06, 0)), "head")
    B("eye_target", (0, -D["S"] * 0.9, head_c), (0, -D["S"] * 0.95, head_c), "root", False)
    for i, n in enumerate(tail_names): B(n, tpts[i], tpts[i + 1], tail_names[i - 1] if i else "pelvis")
    # accessories + attachment markers (non deforming helper bones)
    acc = of.get("accessories", []) + cdef.get("outfits", {}).get(outfit, {}).get("accessories", [])
    B("apron", (0, -bw * .6, hip_z + bh * .8), (0, -bw * .6, hip_z + bh * .1), "chest", False); B("glasses", on_head(0, eyez), on_head(0, eyez) + V((0, -.02 * S, 0)), "head", False)
    B("bow.L", on_head(hrx * .5, hrz * .7), on_head(hrx * .6, hrz * .8), "head", False); B("bow.R", on_head(-hrx * .5, hrz * .7), on_head(-hrx * .6, hrz * .8), "head", False)
    B("backpack", (0, bw * .7, hip_z + bh * .6), (0, bw * .7, hip_z + bh * .2), "chest", False)
    att = {"ATT_paw.L": ("paw.L", V((sx, -0.07 * S, sh_z - arm * 1.1))), "ATT_paw.R": ("paw.R", V((-sx, -0.07 * S, sh_z - arm * 1.1))),
           "ATT_mouth": ("jaw", on_head(0, -hrz * .5, inset=-.02 * S)), "ATT_chest": ("chest", V((0, -bw * .85, hip_z + bh * .6))),
           "ATT_head": ("head", V((0, 0, head_c + hrz * 1.05))), "ATT_body": ("spine", V((0, 0, hip_z + bh * .45))), "ATT_neck": ("neck", V((0, 0, neck_z + hrz * .05)))}
    for n, (p, pos) in att.items(): B(n, pos, pos + V((0, -0.02 * S, 0)), p, False)

    rig = _make_armature(f"{uid}.rig", bones, coll); ch.rig = rig; ch.parts["rig"] = rig

    # ------------------------------------------------------------- body (weighted)
    def skin(ob, names, falloff=2.2, top=3):
        _weights_by_distance(ob, rig, names, falloff, top); mo = ob.modifiers.new("Armature", "ARMATURE"); mo.object = rig; ob.parent = rig; ch.deformed.append((ob, names)); return ob
    torso = ellipsoid(f"{uid}.torso", (0, 0, hip_z + bh * .5), (bw, bw * .88, bh * .62), mats["fur"], coll, 28, 18, sub); ch.parts["torso"] = skin(torso, ["pelvis", "spine", "chest", "neck"])
    belly = ellipsoid(f"{uid}.belly", (0, -bw * .22, hip_z + bh * .42), (bw * .72, bw * .7, bh * .48), mats["cream"], coll, 24, 14, sub)
    if cdef["markings"].get("cream_belly") or cid == "bruno": ch.parts["belly"] = skin(belly, ["pelvis", "spine", "chest"])
    else: bpy.data.objects.remove(belly)
    for sd, s in SIDES:
        a0, a1, a2 = V((sx * s, 0, sh_z)), V((sx * 1.04 * s, -0.012 * S, sh_z - arm * .5)), V((sx * 1.0 * s, -0.03 * S, sh_z - arm * .95))
        ra = bw * 0.30
        ch.parts[f"arm.{sd}"] = skin(tube(f"{uid}.arm.{sd}", [a0, a0.lerp(a1, .5), a1, a1.lerp(a2, .5), a2], [ra * .95, ra, ra * .95, ra * .85, ra * .8], mats["fur"], coll, 12, sub), [f"upper_arm.{sd}", f"forearm.{sd}"], 3.0, 2)
        paw = _ob_at(f"{uid}.pawmesh.{sd}", a2 + V((0, -0.012 * S, -0.012 * S)), (ra * 1.05, ra * 1.2, ra * 1.0), mats["cream"] if cid != "bruno" else mats["fur"], coll, subsurf=1); ch.parts[f"pawmesh.{sd}"] = paw; bone_parent(paw, rig, f"paw.{sd}"); ch.rigid.append((paw, f"paw.{sd}"))
        pad = _ob_at(f"{uid}.pawpad.{sd}", a2 + V((0, -0.026 * S, -0.014 * S)), (ra * .55, ra * .25, ra * .45), mats["pad"], coll, 14, 8, 1); bone_parent(pad, rig, f"paw.{sd}"); ch.rigid.append((pad, f"paw.{sd}"))
        h0, h1, h2 = V((lx * s, 0, hip_z)), V((lx * s, -0.02 * S, hip_z - leg * .5)), V((lx * s, 0, leg * .12)); rl = bw * .36
        ch.parts[f"leg.{sd}"] = skin(tube(f"{uid}.leg.{sd}", [h0, h0.lerp(h1, .5), h1, h1.lerp(h2, .5), h2], [rl * 1.05, rl, rl * .92, rl * .85, rl * .8], mats["fur"], coll, 12, sub), [f"thigh.{sd}", f"shin.{sd}"], 3.0, 2)
        ft = _ob_at(f"{uid}.foot.{sd}", V((lx * s, -leg * .28, leg * .06)), (rl * 1.05, leg * .44, leg * .14), mats["cream"] if cid not in ("bruno",) else mats["fur"], coll, subsurf=1); ch.parts[f"footmesh.{sd}"] = ft; bone_parent(ft, rig, f"foot.{sd}"); ch.rigid.append((ft, f"foot.{sd}"))
    tr = [P["tail"] == "stub" and bw * .5 or bw * .26 * (1.0 + (0.3 if tail_type == "small_puff" else 0.45 if tail_type == "fluffy_curve" else 0))] * (nseg + 1)
    tr = [r * (1.0 if i < nseg else 0.8) * (0.85 + 0.15 * (i / nseg) if tail_type == "fluffy_curve" else 1) for i, r in enumerate(tr)]
    ch.parts["tail"] = skin(tube(f"{uid}.tail", tpts, tr, mats["tail"], coll, 12, sub), tail_names, 3.0, 2)

    # ------------------------------------------------------------- head (rigid) + face
    head = ellipsoid(f"{uid}.head", (0, 0, 0), (hrx, hry, hrz), mats["fur"], coll, 36, 24, sub); head.location = Vector((0, 0, head_c)); ch.parts["head"] = head
    bpy.context.view_layer.update(); _head_shape_keys(head, hrx, hry, hrz, mouth_z, mouth_w, er, eyez)
    bone_parent(head, rig, "head"); ch.rigid.append((head, "head"))
    muz = P["muzzle"] * S * 1.0
    if cdef["markings"].get("cream_muzzle", False) or True:
        for sd, s in SIDES:
            mp = _ob_at(f"{uid}.muzzle.{sd}", on_head(muz * .55 * s, -hrz * .33, inset=muz * .55), (muz * .78, muz * .62, muz * .55), mats["cream"], coll, 20, 12, 1); bone_parent(mp, rig, "head"); ch.parts[f"muzzle.{sd}"] = mp; ch.rigid.append((mp, "head"))
            whisk_pad = None
    chin = _ob_at(f"{uid}.chin", on_head(0, -hrz * .5, inset=muz * .4), (muz * .62, muz * .5, muz * .38), mats["cream"], coll, 16, 10, 1); bone_parent(chin, rig, "jaw"); ch.parts["chin"] = chin; ch.rigid.append((chin, "jaw"))
    nose = _ob_at(f"{uid}.nose", nose_p + V((0, -muz * .12, 0)), (muz * .30, muz * .2, muz * .22), mats["nose"], coll, 14, 10, 1); bone_parent(nose, rig, "nose"); ch.parts["nose"] = nose; ch.rigid.append((nose, "nose"))
    for sd, s in SIDES:
        c = eyec[sd]
        eb = _ob_at(f"{uid}.eyeball.{sd}", c, (er, er, er * 1.0), mats["eye"], coll, 32, 20, 1); bone_parent(eb, rig, f"eye.{sd}"); ch.parts[f"eyeball.{sd}"] = eb; ch.rigid.append((eb, f"eye.{sd}"))
        # catch-lights: fixed to the head (reflections do not rotate with gaze)
        for k, (ox, oz, rr) in enumerate(((.38, .42, .17), (-.3, -.28, .08))):
            h = _ob_at(f"{uid}.hl{k}.{sd}", c + V((ox * er * s * 0 + ox * er, -er * .96, oz * er)), (er * rr, er * rr * .35, er * rr), mats["hl"], coll, 12, 8, 0); bone_parent(h, rig, "head"); ch.parts[f"hl{k}.{sd}"] = h
        lid = smooth_cap_shell(f"{uid}.lid.{sd}", (0, 0, 0), er * 1.09, mats["fur"], coll, keep_above=-0.12); lid.location = c; lid.rotation_euler[0] = math.radians(-72)
        bpy.context.view_layer.update(); bone_parent(lid, rig, f"eyelid.{sd}"); ch.parts[f"lid.{sd}"] = lid; ch.rigid.append((lid, f"eyelid.{sd}"))
        bp = on_head(ex_ * s, eyez + er * 2.0, inset=er * .2)
        br = tube(f"{uid}.brow.{sd}", [bp + V(-er * .9 * s, 0, 0), bp, bp + V(er * .9 * s, 0, 0)], [er * .16, er * .22, er * .16], mats["brow"], coll, 8, 1); br.location = (0, 0, 0)
        bone_parent(br, rig, f"brow.{sd}"); ch.parts[f"brow.{sd}"] = br; ch.rigid.append((br, f"brow.{sd}"))
        # ears
        ear = _ear(uid, sd, s, P["ear"], ear_x, ear_base_z - hrz * .12, ear_len, hry, P["ear_size"] * S, mats, coll, rig); ch.parts[f"ear.{sd}"] = ear
        # whiskers (rigid on head)
        for wi in range(3):
            y0 = on_head(muz * .9 * s, -hrz * .38 - wi * hrz * .045, inset=muz * .2); w1 = y0 + V(.45 * hrx * s, -.02 * S, (wi - 1) * .035 * S + .015 * S); w2 = w1.lerp(y0, 0) + V(.25 * hrx * s, 0.02 * S, (wi - 1) * .03 * S - .02 * S)
            wk = tube(f"{uid}.whisker.{sd}{wi}", [y0, y0.lerp(w1, .5) + V(0, 0, .008 * S), w1], [.0016 * S, .0012 * S, .0006 * S], mats["whisker"], coll, 5, 0); bone_parent(wk, rig, "head"); ch.parts[f"whisker.{sd}{wi}"] = wk
    # stripes / markings
    if cdef["markings"].get("forehead_stripes"):
        n = cdef["markings"]["forehead_stripes"]
        for i in range(n):
            x = (i - (n - 1) / 2) * hrx * .16; top = on_head(x, hrz * .60 - abs(x) * .4, inset=-.002 * S)
            st = ellipsoid(f"{uid}.fstripe{i}", (0, 0, 0), (hrx * .05, hry * .03, hrz * .27), mats["stripe"], coll, 10, 8, 1); st.location = top + V(0, -hry * .02, 0); st.rotation_euler = (math.radians(-18), 0, math.radians(-x / hrx * 40))
            bpy.context.view_layer.update(); bone_parent(st, rig, "head"); ch.parts[f"fstripe{i}"] = st
        for sd, s in SIDES:
            for i in range(cdef["markings"].get("cheek_stripes", 0)):
                cp = on_head(hrx * .8 * s, -hrz * .12 - i * hrz * .10, inset=-.002 * S)
                st = ellipsoid(f"{uid}.cstripe.{sd}{i}", (0, 0, 0), (hrx * .17, hry * .03, hrz * .05), mats["stripe"], coll, 10, 8, 1); st.location = cp; st.rotation_euler = (0, math.radians(-25 * s), math.radians(-60 * s))
                bpy.context.view_layer.update(); bone_parent(st, rig, "head"); ch.parts[f"cstripe.{sd}{i}"] = st
    # mouth ribbon (weighted to corner bones/jaw/head) + dark interior with 'open' shape key
    mp = [on_head(mouth_w * (-1 + i / 4), mouth_z - (1 - (-1 + i / 4) ** 2) * hrz * .035, inset=-hry * .085) for i in range(9)]
    ph = tube(f"{uid}.philtrum", [nose_p + V(0, -muz * .2, -muz * .15), on_head(0, mouth_z + hrz * .02, inset=-hry * .085)], [.0022 * S] * 2, mats["line"], coll, 6, 0); bone_parent(ph, rig, "head"); ch.parts["philtrum"] = ph
    mo = tube(f"{uid}.mouth", mp, [.0028 * S] * 9, mats["line"], coll, 6, 1, cap=True); ch.parts["mouth"] = mo
    _mouth_weights(mo, rig, mouth_w, mp); mod = mo.modifiers.new("Armature", "ARMATURE"); mod.object = rig; mo.parent = rig; ch.deformed.append((mo, ["mouth_corner.L", "mouth_corner.R", "head"]))
    cav = _ob_at(f"{uid}.mouth_open", on_head(0, mouth_z - hrz * .06, inset=-hry * .07), (mouth_w * .55, .006 * S, .004 * S), mats["mouth"], coll, 16, 10, 1)
    _open_shape_key(cav, mouth_w * .55, .006 * S, .004 * S, hrz * .11); bone_parent(cav, rig, "head"); ch.parts["mouth_open"] = cav
    # outfit accessories
    _accessories(ch, acc, on_head, mats, coll, S, bw, bh, hip_z, sh_z, sx, lx, arm, hrx, hry, hrz, head_c, eyez, er, pal, cdef, skin)
    for ob in ch.parts.values():
        if ob.type == "MESH": _unit(ob, coll)
    rig["character_id"] = cid; rig["uid"] = uid; rig["outfit"] = outfit; rig["scale"] = S
    for k, v in D.items(): rig[f"dim_{k}"] = float(v)
    return ch

def _unit(ob, coll):
    if ob.name not in coll.objects: link(ob, coll)
    if ob.parent is None: pass

def _make_armature(name, bones, coll):
    arm = bpy.data.armatures.new(name); rig = bpy.data.objects.new(name, arm); link(rig, coll)
    arm.display_type = "OCTAHEDRAL"; rig.show_in_front = True
    bpy.context.view_layer.objects.active = rig
    for o in bpy.context.view_layer.objects: o.select_set(False)
    rig.select_set(True); bpy.ops.object.mode_set(mode="EDIT")
    eb = arm.edit_bones
    for n, h, t, p, d in bones:
        b = eb.new(n); b.head, b.tail = h, t; b.use_deform = d
        if (t - h).length < 1e-4: b.tail = h + Vector((0, 0, 0.01))
    for n, h, t, p, d in bones:
        if p: eb[n].parent = eb[p]
    bpy.ops.object.mode_set(mode="POSE")
    for pb in rig.pose.bones: pb.rotation_mode = "XYZ"
    _constraints(rig)
    bpy.ops.object.mode_set(mode="OBJECT")
    return rig

def _constraints(rig):
    pb = rig.pose.bones
    for sd in ("L", "R"):
        c = pb[f"shin.{sd}"].constraints.new("IK"); c.name = "IK_leg"; c.target = rig; c.subtarget = f"ik_foot.{sd}"; c.pole_target = rig; c.pole_subtarget = f"ik_knee.{sd}"; c.pole_angle = math.radians(-90); c.chain_count = 2; c.use_tail = True
        cr = pb[f"foot.{sd}"].constraints.new("COPY_ROTATION"); cr.name = "FootPlant"; cr.target = rig; cr.subtarget = f"ik_foot.{sd}"
        a = pb[f"forearm.{sd}"].constraints.new("IK"); a.name = "IK_arm"; a.target = rig; a.subtarget = f"ik_paw.{sd}"; a.pole_target = rig; a.pole_subtarget = f"ik_elbow.{sd}"; a.pole_angle = math.radians(-90); a.chain_count = 2; a.influence = 0.0
        e = pb[f"eye.{sd}"].constraints.new("DAMPED_TRACK"); e.name = "EyeTrack"; e.target = rig; e.subtarget = "eye_target"; e.track_axis = "TRACK_Y"
    h = pb["head"].constraints.new("DAMPED_TRACK"); h.name = "HeadTrack"; h.target = rig; h.subtarget = "eye_target"; h.track_axis = "TRACK_Y"; h.influence = 0.0
    h.head_tail = 0.0

def _weights_by_distance(ob, rig, names, falloff=2.2, top=3):
    bones = [(n, rig.data.bones[n].head_local, rig.data.bones[n].tail_local) for n in names]
    for n in names: ob.vertex_groups.new(name=n)
    mw = ob.matrix_world
    for v in ob.data.vertices:
        p = mw @ v.co; ds = sorted(((seg_dist(p, a, b), n) for n, a, b in bones))[:top]
        ws = [1.0 / (d + 1e-4) ** falloff for d, _ in ds]; tot = sum(ws)
        for (d, n), w in zip(ds, ws): ob.vertex_groups[n].add([v.index], w / tot, "REPLACE")

def _mouth_weights(ob, rig, mw, pts):
    for n in ("mouth_corner.L", "mouth_corner.R", "head"): ob.vertex_groups.new(name=n)
    for v in ob.data.vertices:
        x = v.co.x / mw; k = min(1.0, abs(x)) ** 2.5   # corner influence grows to the ends
        side = "mouth_corner.L" if x >= 0 else "mouth_corner.R"
        ob.vertex_groups[side].add([v.index], k, "REPLACE"); ob.vertex_groups["head"].add([v.index], 1 - k, "REPLACE")

def _head_shape_keys(head, rx, ry, rz, mouth_z, mouth_w, er, eyez):
    me = head.data; head.shape_key_add(name="Basis")
    def key(name, fn):
        sk = head.shape_key_add(name=name, from_mix=False)
        for i, v in enumerate(me.vertices): sk.data[i].co = fn(v.co.copy())
    def cheek(sign, amt):
        def f(c):
            w = math.exp(-(((c.x) / (rx * .6)) ** 2) * 1) * math.exp(-(((c.z + rz * .08) / (rz * .28)) ** 2)) if c.y < 0 else 0.0
            c.z += amt * w * rz * .12 * sign; c.y += -amt * w * ry * .03; return c
        return f
    key("smile_cheeks", cheek(1, 1)); key("sad_cheeks", cheek(-1, 1))
    def puff(c):
        w = math.exp(-((abs(c.x) - rx * .6) / (rx * .25)) ** 2) * math.exp(-((c.z + rz * .15) / (rz * .25)) ** 2) if c.y < 0 else 0; c.x *= 1 + .06 * w; c.y *= 1 + .02 * w; return c
    key("cheek_puff", puff)
    def squint(c):
        w = math.exp(-((abs(c.x) - rx * .35) / (rx * .25)) ** 2) * math.exp(-((c.z - rz * .0) / (rz * .2)) ** 2) if c.y < 0 else 0; c.z -= .0 * w; c.y += ry * .02 * w; return c
    key("squint", squint)

def _open_shape_key(ob, rx, ry, rz, open_h):
    me = ob.data; ob.shape_key_add(name="Basis"); sk = ob.shape_key_add(name="open", from_mix=False)
    for i, v in enumerate(me.vertices):
        c = v.co.copy(); c.z = c.z / rz * open_h if rz else c.z; c.y *= 1.6; sk.data[i].co = c
    sk.value = 0.0
    for i, v in enumerate(me.vertices): pass

def _ear(uid, sd, s, kind, ear_x, base_z, ear_len, hry, esz, mats, coll, rig):
    base = Vector((ear_x * s, -hry * .05, base_z)); tip = base + Vector((ear_x * .28 * s, 0, ear_len * (1.0 if kind != "floppy" else .55)))
    if kind == "floppy": tip = base + Vector((ear_x * .8 * s, -hry * .05, -ear_len * .45))
    radii = {"pointed": [esz * 1.0, esz * 0.12], "round": [esz * 1.0, esz * 0.7], "long": [esz * .8, esz * .55], "floppy": [esz * 1.1, esz * .8]}[kind]
    pts = [base, base.lerp(tip, .5), tip]; r = [radii[0], (radii[0] + radii[1]) / 2, radii[1]]
    ob = tube(f"{uid}.ear.{sd}", pts, r, mats["fur"], coll, 12, 2, flat=(.5, 1.0)); bone_parent(ob, rig, f"ear.{sd}")
    inner = tube(f"{uid}.earin.{sd}", [p + Vector((0, -esz * .28, 0)) for p in pts], [x * .62 for x in r], mats["inner"], coll, 10, 1, flat=(.3, .9)); bone_parent(inner, rig, f"ear.{sd}")
    return ob

def _accessories(ch, acc, on_head, mats, coll, S, bw, bh, hip_z, sh_z, sx, lx, arm, hrx, hry, hrz, head_c, eyez, er, pal, cdef, skin):
    rig, uid = ch.rig, ch.uid; V = lambda *a: Vector(a[0] if len(a) == 1 else a)
    if "apron" in acc:
        ap = ellipsoid(f"{uid}.apron", (0, -bw * .52, hip_z + bh * .45), (bw * .88, bw * .46, bh * .58), M.cloth(f"{uid}.apron", pal.get("apron", "#F4E8CF")), coll, 24, 14, 1); bone_parent(ap, rig, "apron"); ch.parts["apron"] = ap
        pk = ellipsoid(f"{uid}.apron_pocket", (0, -bw * .88, hip_z + bh * .24), (bw * .45, bw * .08, bh * .16), M.cloth(f"{uid}.pocket", "#EADCBD"), coll, 14, 8, 1); bone_parent(pk, rig, "apron"); ch.parts["apron_pocket"] = pk
        strap = tube(f"{uid}.apron_strap", ring_path((0, 0, hip_z + bh * 1.0), bw * .55, "z", 20), [.006 * S] * 20, M.cloth(f"{uid}.strap", pal.get("apron", "#F4E8CF")), coll, 6, 0, closed=True, cap=False); bone_parent(strap, rig, "apron"); ch.parts["apron_strap"] = strap
    if "glasses" in acc:
        gm = M.metal(f"{uid}.glasses", pal.get("glasses", "#2A2A2E"), .3)
        for sd, s in SIDES:
            c = on_head(eg_x(ch) * s, eyez, inset=-er * .5); g = tube(f"{uid}.glass.{sd}", ring_path(c, er * 1.5, "y", 24), [er * .1] * 24, gm, coll, 6, 0, closed=True, cap=False); bone_parent(g, rig, "glasses"); ch.parts[f"glass.{sd}"] = g
            lens = _ob_at(f"{uid}.lens.{sd}", c, (er * 1.45, er * .02, er * 1.45), M.glass(f"{uid}.lens", "#E8F2FF", 1.2, .01), coll, 20, 6, 0); bone_parent(lens, rig, "glasses"); ch.parts[f"lens.{sd}"] = lens
        br = tube(f"{uid}.glass_bridge", [on_head(-er * 1.4, eyez + er * .2, inset=-er * .5), on_head(0, eyez + er * .4, inset=-er * .6), on_head(er * 1.4, eyez + er * .2, inset=-er * .5)], [er * .08] * 3, gm, coll, 6, 0); bone_parent(br, rig, "glasses"); ch.parts["glass_bridge"] = br
    if "bow" in acc:
        bm = M.cloth(f"{uid}.bow", pal.get("bow", "#B79AE0"))
        for sd, s in SIDES:
            c = on_head(hrx * .52 * s, hrz * .72, inset=0)
            w = ellipsoid(f"{uid}.bow.{sd}", (0, 0, 0), (er * 1.5, er * .55, er * 1.0), bm, coll, 16, 10, 1); w.location = c + V(er * 1.2 * s, 0, er * .4); w.rotation_euler = (0, math.radians(-25 * s), 0); bpy.context.view_layer.update()
            bone_parent(w, rig, f"bow.{sd}"); ch.parts[f"bow.{sd}"] = w
        kn = ellipsoid(f"{uid}.bow_knot", (0, 0, 0), (er * .55, er * .5, er * .55), bm, coll, 12, 8, 1); kn.location = on_head(hrx * .52, hrz * .72) + V(0, 0, er * .1); bpy.context.view_layer.update(); bone_parent(kn, rig, "bow.L"); ch.parts["bow_knot"] = kn
    if "backpack" in acc:
        bp = ellipsoid(f"{uid}.backpack", (0, bw * .82, hip_z + bh * .5), (bw * .72, bw * .38, bh * .5), M.cloth(f"{uid}.backpack", "#D1514A"), coll, 18, 12, 1); bone_parent(bp, rig, "backpack"); ch.parts["backpack"] = bp
        for sd, s in SIDES:
            st = tube(f"{uid}.bp_strap.{sd}", [V(bw * .5 * s, bw * .55, hip_z + bh * 1.0), V(bw * .62 * s, -bw * .3, hip_z + bh * .8), V(bw * .55 * s, -bw * .5, hip_z + bh * .2)], [.008 * S] * 3, M.cloth(f"{uid}.bps", "#8E2E2A"), coll, 6, 0); bone_parent(st, rig, "backpack"); ch.parts[f"bp_strap.{sd}"] = st
    if "jacket" in acc:
        jm = M.cloth(f"{uid}.jacket", pal.get("jacket", "#B3262E"), .75)
        j = ellipsoid(f"{uid}.jacket", (0, 0, hip_z + bh * .52), (bw * 1.1, bw * .96, bh * .6), jm, coll, 28, 16, 1); ch.parts["jacket"] = skin(j, ["pelvis", "spine", "chest", "neck"])
        for sd, s in SIDES:
            a0, a1, a2 = V((sx * s, 0, sh_z)), V((sx * 1.04 * s, -0.012 * S, sh_z - arm * .5)), V((sx * 1.0 * s, -0.03 * S, sh_z - arm * .8)); ra = bw * .36
            sl = tube(f"{uid}.sleeve.{sd}", [a0, a0.lerp(a1, .5), a1, a1.lerp(a2, .5), a2], [ra * 1.0] * 5, jm, coll, 12, 1); ch.parts[f"sleeve.{sd}"] = skin(sl, [f"upper_arm.{sd}", f"forearm.{sd}"], 3.0, 2)
    if "dress" in acc:
        dm = M.cloth(f"{uid}.dress", pal.get("dress", "#7B4FB3"), .8)
        top, bot = hip_z + bh * .78, hip_z - bh * .12
        d = tube(f"{uid}.dress", [V(0, 0, top), V(0, 0, hip_z + bh * .4), V(0, 0, bot)], [bw * 1.02, bw * 1.15, bw * 1.65], dm, coll, 20, 2, flat=(1, .9)); ch.parts["dress"] = skin(d, ["pelvis", "spine", "chest", "thigh.L", "thigh.R"], 2.0, 3)
    if "collar" in acc:
        c = tube(f"{uid}.collar", ring_path((0, 0, ch.dims["neck_z"] + .004 * S), bw * .62, "z", 24), [.012 * S] * 24, M.metal(f"{uid}.collar", pal.get("collar", "#E5C15B"), .3), coll, 8, 0, closed=True, cap=False)
        bone_parent(c, rig, "neck"); ch.parts["collar"] = c

def eg_x(ch): return ch.dims["eg"]
