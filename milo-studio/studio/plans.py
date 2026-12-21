"""Episode + measured timeline -> per-scene build plans (absolute frames, resolved anchors, continuity state).

A plan is a self-contained JSON document consumed inside Blender's own Python (blender/milo/scenebuild.py).
"""
from __future__ import annotations
from . import config, episodes, timing
from .models import Episode

def _owner(o: str) -> str:
    kind, _, ref = o.partition(":")
    return o if kind == "world" else f"char:{o}"

def build_plan(ep: Episode, narr_tl: dict, tl: dict, scene_id: str, res: tuple[int, int] | None = None, fps: int | None = None) -> dict:
    envs, cdefs = config.environments(), config.character_defs()
    sc = next(s for s in ep.scenes if s.id == scene_id); ts = next(s for s in tl["scenes"] if s["id"] == scene_id)
    cont, _ = episodes.continuity(ep); state = cont[scene_id]
    F = fps or ep.output.fps; N = max(8, int(round(ts["duration"] * F)))
    W, H = res or (ep.output.width, ep.output.height)
    env = envs[sc.environment]; warnings = []

    def fr(at, sync=None):
        t = timing.event_time(ts, narr_tl, at, sync)
        return max(0, min(N - 1, int(round((t - ts["start"]) * F))))
    def dfr(d): return max(2, int(round(d * ts["duration"] * F)))

    cast, present = [], set()
    for c in sc.cast:
        pos = episodes.resolve_anchor(sc.environment, c.anchor, c.offset)
        cast.append({"character": c.character, "uid": c.character, "outfit": c.outfit, "wet": c.wet, "pos": pos, "yaw": c.yaw, "cdef": cdefs[c.character]})
        present.add(c.character)

    props, types = [], state["types"]
    declared = {p.id for p in sc.props} | {ch.object for ch in sc.state_changes}
    for pid, owner in state["initial"].items():
        o = _owner(owner)
        if pid not in declared and (not o.startswith("char:") or o.split(":")[1] not in present):
            continue                       # carried-over object that is not part of this scene
        if o.startswith("char:") and o.split(":")[1] not in present:
            warnings.append(f"prop {pid}: owner {owner} not in cast; placed at center"); o = "world:center"
        tline = [[0, o]]
        for ch in sorted(sc.state_changes, key=lambda s: s.at):
            if ch.object == pid and ch.type == "transfer":
                to = _owner(ch.to)
                if to.startswith("char:") and to.split(":")[1] not in present: warnings.append(f"transfer of {pid} to absent {ch.to}"); continue
                tline.append([max(1, fr(ch.at, ch.sync)), to])
        props.append({"id": pid, "type": types.get(pid, "bread"), "timeline": tline})
    consume = [{"object": ch.object, "frame": fr(ch.at, ch.sync)} for ch in sc.state_changes if ch.type == "consume"]

    cams = sorted(sc.camera, key=lambda c: c.at); keys = []
    for i, c in enumerate(cams):
        f0 = 0 if i == 0 else fr(c.at)
        f1 = N if i + 1 == len(cams) else fr(cams[i + 1].at)
        if f1 - f0 < 6: f1 = min(N, f0 + 6)
        keys.append({"f0": f0, "f1": f1, "shot": c.shot, "target": c.target, "move": c.move, "azimuth": c.azimuth, "elevation": c.elevation, "focal": c.focal, "amount": c.amount})

    lb = None
    if sc.lighting_blend:
        b = sc.lighting_blend; lb = {"from": b["from"], "to": b["to"], "at": int(round(b.get("at", 0) * N)), "dur": max(4, int(round(b.get("dur", .3) * N)))}
    return {
        "scene_id": scene_id, "episode": ep.id, "fps": F, "frames": N, "width": W, "height": H, "env": sc.environment,
        "env_def": env, "anchors": env["anchors"], "cast": cast, "props": props, "consume": consume,
        "expressions": [{"character": e.character, "expression": e.expression, "intensity": e.intensity, "f0": fr(e.at, e.sync), "df": dfr(e.dur)} for e in sc.expressions],
        "actions": [{"character": a.character, "action": a.action, "f0": fr(a.at, a.sync), "df": dfr(a.dur), "params": a.params} for a in sc.actions],
        "camera": keys, "lighting": sc.lighting, "lighting_params": sc.lighting_params, "lighting_blend": lb,
        "weather": sc.weather.model_dump(), "warnings": warnings,
    }

def build_plans(ep: Episode, narr_tl: dict, tl: dict, **kw) -> dict[str, dict]:
    return {s.id: build_plan(ep, narr_tl, tl, s.id, **kw) for s in ep.scenes}
