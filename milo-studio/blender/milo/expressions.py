"""Facial expression system: expression table, blending API, blinking, pupils, crying/tears.

    set_expression(character="milo", expression="sad", intensity=0.85, start_frame=120, duration_frames=18)

Expressions are blended from the *current* face state (so overlapping calls cross-fade), then applied to
eyelids, brows, ears, mouth corners, jaw, nose, pupil shader and face shape keys.
"""
from __future__ import annotations
import math
import bpy
from mathutils import Vector
from . import materials as M

REGISTRY: dict[str, "object"] = {}
def register(ctl): REGISTRY[ctl.ch.uid] = ctl; REGISTRY.setdefault(ctl.ch.id, ctl)

KEYS = ["lid", "lid_l", "lid_r", "brow_y", "brow_y_l", "brow_y_r", "brow_tilt", "ear", "smile", "open", "cheek_smile", "cheek_sad", "squint", "puff", "pupil", "nose"]
NEUTRAL = {k: 0.0 for k in KEYS}; NEUTRAL["pupil"] = 1.0

def _e(**kw): d = dict(NEUTRAL); d.update(kw); return d
EXPRESSIONS = {
    "neutral": _e(),
    "happy": _e(lid=.12, brow_y=.1, smile=.8, cheek_smile=1, ear=-.2, pupil=1.05),
    "excited": _e(lid=-.2, brow_y=.5, smile=1, open=.5, cheek_smile=1, ear=-.6, pupil=1.25),
    "sad": _e(lid=.3, brow_y=-.1, brow_tilt=1, smile=-.6, cheek_sad=.8, ear=.8, pupil=1.2),
    "crying": _e(lid=.45, brow_y=-.05, brow_tilt=1, smile=-.85, open=.15, cheek_sad=1, ear=.9, pupil=1.25),
    "frightened": _e(lid=-.35, brow_y=.7, brow_tilt=.6, smile=-.3, open=.25, ear=.5, pupil=1.3),
    "surprised": _e(lid=-.45, brow_y=1, open=.6, ear=-1, pupil=.85),
    "confused": _e(lid=.1, brow_y_l=.6, brow_y_r=-.2, smile=-.15, ear=.15, pupil=1.0, nose=.3),
    "hungry": _e(lid=.25, brow_tilt=.6, smile=-.3, cheek_sad=.4, ear=.4, open=.1, pupil=1.15),
    "sleepy": _e(lid=.75, brow_y=-.2, smile=.1, ear=.5),
    "hopeful": _e(lid=-.1, brow_y=.5, brow_tilt=.5, smile=.3, ear=-.3, pupil=1.25),
    "disappointed": _e(lid=.25, brow_tilt=.5, smile=-.5, cheek_sad=.6, ear=.6),
    "embarrassed": _e(lid=.2, brow_tilt=.3, smile=.3, ear=.3, squint=.4),
    "relieved": _e(lid=.35, brow_y=.1, smile=.5, cheek_smile=.5, ear=.1),
    "determined": _e(lid=.2, brow_y=-.4, brow_tilt=-.5, smile=.1, ear=-.1, pupil=.95),
    "grateful": _e(lid=.15, brow_tilt=.4, smile=.7, cheek_smile=.8, ear=-.1, pupil=1.2),
    "loving": _e(lid=.35, brow_y=.15, smile=.65, cheek_smile=1, ear=-.05, pupil=1.3),
}

def blend(a: dict, b: dict, t: float) -> dict: return {k: a[k] + (b[k] - a[k]) * t for k in KEYS}

def apply_face(ctl, f: int, v: dict):
    D = ctl.D; S, er = D["S"], D["er"]; leg = D["leg"]
    for sd in ("L", "R"):
        c = v["lid"] + v["lid_l" if sd == "L" else "lid_r"]
        ctl.rot(f"eyelid.{sd}", f, (72 * max(-.6, min(1.0, c)), 0, 0))
        by = v["brow_y"] + v["brow_y_l" if sd == "L" else "brow_y_r"]; s = 1 if sd == "L" else -1
        ctl.set("loc", f"brow.{sd}", f, (0, 0, by * er * .8 / leg)); ctl.set("rot", f"brow.{sd}", f, (0, s * v["brow_tilt"] * 24, 0))
        ctl.set("rot", f"ear.{sd}", f, (-v["ear"] * 8 if v["ear"] < 0 else v["ear"] * 12, s * v["ear"] * 32, 0)); ctl.set("rot", f"ear_tip.{sd}", f, (0, s * v["ear"] * 22, 0))
        ctl.set("loc", f"mouth_corner.{sd}", f, (s * v["smile"] * .006 * S / leg, 0, v["smile"] * D["hrz"] * .13 / leg))
    ctl.set("rot", "jaw", f, (v["open"] * 16, 0, 0)); ctl.set("loc", "nose", f, (0, 0, v["nose"] * .004 * S / leg))
    ctl.prop("sk", (f"{ctl.ch.uid}.mouth_open", "open"), f, min(1.0, v["open"] * 1.3))
    h = f"{ctl.ch.uid}.head"
    for k, n in (("cheek_smile", "smile_cheeks"), ("cheek_sad", "sad_cheeks"), ("puff", "cheek_puff"), ("squint", "squint")): ctl.prop("sk", (h, n), f, v[k])
    ctl.prop("mat", (f"{ctl.ch.uid}.eye", "Pupil"), f, v["pupil"])

def set_expression(character, expression: str, intensity: float, start_frame: int, duration_frames: int, ctl=None):
    ctl = ctl or REGISTRY[character]
    tgt = blend(NEUTRAL, EXPRESSIONS[expression], max(0.0, min(1.0, intensity)))
    f0, f1 = int(start_frame), int(start_frame + max(1, duration_frames))
    if not ctl.chan.get(("rot", "eyelid.L")): apply_face(ctl, max(0, f0 - 1), ctl.face)   # establish baseline
    cur = ctl.face
    apply_face(ctl, f0, cur); apply_face(ctl, f1, tgt)
    ctl.face = tgt; ctl.face_t = f1
    ctl.expr_log = getattr(ctl, "expr_log", []) + [(f0, f1, expression, intensity)]
    return tgt

# ------------------------------------------------------------------ blinking (deterministic)
def schedule_blinks(ctl, f0: int, f1: int, seed: int = 0):
    import random
    rng = random.Random(f"{ctl.ch.uid}:{seed}:{f0}")
    t = f0 + rng.randint(20, 60)
    slow_at = {f for (a, b, name, i) in getattr(ctl, "expr_log", []) if name in ("grateful", "loving", "relieved", "happy") for f in (b + 6,)}
    while t < f1 - 12:
        slow = any(abs(t - s) < 4 for s in slow_at)
        n = 14 if slow else 5
        for sd in ("L", "R"):
            base0 = ctl.get("rot", f"eyelid.{sd}", t - 1, (0, 0, 0)); base1 = ctl.get("rot", f"eyelid.{sd}", t + n, (0, 0, 0))
            ctl.set("rot", f"eyelid.{sd}", t - 1, base0)
            ctl.clear_range("rot", f"eyelid.{sd}", t - 1, t + n)
            ctl.set("rot", f"eyelid.{sd}", t + n // 2, (72, 0, 0)); ctl.set("rot", f"eyelid.{sd}", t + n, base1)
        t += rng.randint(75, 150) if not slow else 200
    # slow emotional blinks exactly at those moments
    for s in sorted(slow_at):
        if f0 < s < f1 - 16:
            for sd in ("L", "R"):
                b = ctl.get("rot", f"eyelid.{sd}", s + 16, (0, 0, 0)); a = ctl.get("rot", f"eyelid.{sd}", s - 1, (0, 0, 0))
                ctl.set("rot", f"eyelid.{sd}", s - 1, a); ctl.clear_range("rot", f"eyelid.{sd}", s - 1, s + 16)
                ctl.set("rot", f"eyelid.{sd}", s + 7, (72, 0, 0)); ctl.set("rot", f"eyelid.{sd}", s + 16, b)

def eye_move(ctl, f: int, dx=0.0, dz=0.0):
    """Pupil/eye focus offset (meters, in front of face) applied to the eye target."""
    S = ctl.D["S"]; ctl.set("loc", "eye_target", f, (dx * S / ctl.leg, 0, dz * S / ctl.leg))

# ------------------------------------------------------------------ breathing + ears/tail drift (idle layer)
def idle_layer(ctl, f0: int, f1: int, seed: int = 0, breath_amp=1.0):
    import random
    rng = random.Random(f"{ctl.ch.uid}:idle:{seed}")
    step = 8; ph = rng.uniform(0, 6.28); phe = rng.uniform(0, 6.28)
    for f in range(f0, f1 + step, step):
        t = f / ctl.fps
        b = math.sin(t * 2 * math.pi * 0.28 + ph)
        ctl.scl("chest", f, (1 + .012 * breath_amp * b, 1 + .01 * breath_amp * b, 1 + .022 * breath_amp * b))
        ctl.set("rot", "spine", f, (1.2 * breath_amp * b * -1, 0, 0)) if (("rot", "spine") not in ctl.chan or True) else None
        for i, tn in enumerate([n for n in ctl.rig.data.bones.keys() if n.startswith("tail")]):
            ctl.set("rot", tn, f, (0, 0, (7 + i * 2) * math.sin(t * 1.6 - i * .7 + phe)))
        for sd, s in (("L", 1), ("R", -1)):
            tw = max(0.0, math.sin(t * 0.9 + phe * (1 if sd == "L" else 2))) ** 18
            ctl.set("rot", f"ear.{sd}", f, (-6 * tw, s * 10 * tw, 0))
    return True

# ------------------------------------------------------------------ crying / tears
def ensure_tears(ctl):
    if getattr(ctl, "tears", None): return ctl.tears
    ch, D = ctl.ch, ctl.D; er = D["er"]; tm = M.water_drop(f"{ch.uid}.tear"); ctl.tears = {}
    from .util import ellipsoid, bone_parent
    for sd, s in (("L", 1), ("R", -1)):
        eyec = ch.rig.data.bones[f"eye.{sd}"].head_local
        for i in range(3):
            ob = ellipsoid(f"{ch.uid}.tear.{sd}{i}", (0, 0, 0), (er * .09, er * .09, er * .13), tm, ch.collection, 10, 8, 0)
            ob.location = Vector(eyec) + Vector((s * er * .45, -er * 1.0, -er * .85)); ob.scale = (0, 0, 0); bpy.context.view_layer.update()
            bone_parent(ob, ch.rig, "head"); ctl.tears[(sd, i)] = ob
    return ctl.tears

def crying_fx(ctl, f0: int, f1: int, level: float = 1.0):
    """Moist eyes (bigger catch-lights), slow tear droplets running down the cheeks, subtle trembling."""
    tears = ensure_tears(ctl); D = ctl.D; er, hrz = D["er"], D["hrz"]; period = 44
    for (sd, i), ob in tears.items():
        s = 1 if sd == "L" else -1; base = Vector(ctl.ch.rig.data.bones[f"eye.{sd}"].head_local) + Vector((s * er * .45, -er * 1.0, -er * .85))
        t = f0 + i * period // 3 + (6 if sd == "R" else 0)
        ctl.set("obj_scale", ob.name, f0 - 1, (0, 0, 0))
        while t < f1 - 4:
            ctl.set("obj_scale", ob.name, t, (0, 0, 0)); ctl.set("obj_loc", ob.name, t, tuple(base))
            ctl.set("obj_scale", ob.name, t + 6, (level, level, level))
            mid = base + Vector((s * er * .08, 0.002, -hrz * .22)); end = base + Vector((s * er * .05, 0.004, -hrz * .5))
            ctl.set("obj_loc", ob.name, t + 6, tuple(base + Vector((0, 0, -er * .05)))); ctl.set("obj_loc", ob.name, t + 24, tuple(mid)); ctl.set("obj_loc", ob.name, t + period - 4, tuple(end))
            ctl.set("obj_scale", ob.name, t + period - 6, (level * .8, level * .8, level * 1.1)); ctl.set("obj_scale", ob.name, t + period - 2, (0, 0, 0))
            t += period
    for sd in ("L", "R"):
        for k in range(2):
            ob = ctl.ch.parts.get(f"hl{k}.{sd}")
            if ob:
                ctl.set("obj_scale", ob.name, f0, tuple(ob.scale)); ctl.set("obj_scale", ob.name, f0 + 10, tuple(x * (1 + .35 * level) for x in ob.scale)); ctl.set("obj_scale", ob.name, f1, tuple(x * (1 + .35 * level) for x in ob.scale))
                ctl.set("obj_scale", ob.name, f1 + 14, tuple(ob.scale))
    for f in range(f0, f1, 3):   # tremble (additive on whatever is keyed)
        a = .7 * level * math.sin(f * 2.1)
        h = ctl.get("rot", "head", f, (0, 0, 0)); ctl.set("rot", "head", f, (h[0] + a, h[1], h[2]))
        for sd in ("L", "R"):
            m = ctl.get("loc", f"mouth_corner.{sd}", f, (0, 0, 0)); ctl.set("loc", f"mouth_corner.{sd}", f, (m[0], m[1], m[2] + .004 * level * math.sin(f * 2.6 + (1 if sd == "L" else 0))))
