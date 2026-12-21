"""Episode manager: list / create / load / save / validate, continuity and anchor resolution."""
from __future__ import annotations
import json, re, copy
from pathlib import Path
from jsonschema import Draft202012Validator
from . import config
from .models import Episode, NarrationScript

ISSUE_ERR, ISSUE_WARN = "error", "warning"

def episode_schema() -> dict:
    return Episode.model_json_schema(by_alias=True)

def write_schemas():
    (config.ROOT / "schema").mkdir(exist_ok=True)
    (config.ROOT / "schema" / "episode.schema.json").write_text(json.dumps(episode_schema(), indent=1))
    (config.ROOT / "schema" / "narration.schema.json").write_text(json.dumps(NarrationScript.model_json_schema(), indent=1))

def list_episodes() -> list[dict]:
    out = []
    for p in sorted(config.EPISODES.glob("episode-*.json")):
        if p.name.endswith(".narration.json"):
            continue
        try:
            d = config.load_json(p)
            out.append({"id": d["id"], "title": d.get("title"), "series": d.get("series"), "scenes": len(d.get("scenes", []))})
        except Exception as e:  # pragma: no cover
            out.append({"id": p.stem, "error": str(e)})
    return out

def _paths(eid: str):
    return config.EPISODES / f"{eid}.json", config.EPISODES / f"{eid}.narration.json"

def load(eid: str) -> tuple[Episode, NarrationScript]:
    ep_p, _ = _paths(eid)
    raw = config.load_json(ep_p)
    errs = sorted(Draft202012Validator(episode_schema()).iter_errors(raw), key=lambda e: list(e.path))
    if errs:
        raise ValueError("Schema errors: " + "; ".join(f"{'/'.join(map(str, e.path))}: {e.message}" for e in errs[:8]))
    ep = Episode.model_validate(raw)
    narr = NarrationScript.model_validate(config.load_json(config.EPISODES / ep.narration_file))
    return ep, narr

def save(ep_dict: dict, narr_dict: dict | None = None):
    ep = Episode.model_validate(ep_dict)
    ep_p, _ = _paths(ep.id)
    ep_p.write_text(json.dumps(json.loads(ep.model_dump_json(by_alias=True)), indent=1), encoding="utf-8")
    if narr_dict is not None:
        n = NarrationScript.model_validate(narr_dict)
        (config.EPISODES / ep.narration_file).write_text(json.dumps(json.loads(n.model_dump_json()), indent=1), encoding="utf-8")
    return ep

def slug_next_id() -> str:
    nums = [int(m.group(1)) for p in config.EPISODES.glob("episode-*.json") if (m := re.match(r"episode-(\d+)\.json$", p.name))]
    return f"episode-{(max(nums) + 1 if nums else 1):03d}"

def create_episode(title: str, idea: str = "", narration_text: str = "", characters: list[str] | None = None,
                   environment: str = "rainy_street", template: str = "episode-001") -> str:
    """Create a new episode skeleton. Narration (if given) is split into lines and spread over generated scenes."""
    eid = slug_next_id()
    base, bnarr = load(template)
    chars = characters or ["milo"]
    sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", narration_text.strip()) if s.strip()] if narration_text else []
    n_scenes = max(1, min(10, (len(sentences) + 1) // 2)) if sentences else 1
    scenes, lines = [], []
    for i in range(n_scenes):
        sid = f"s{i+1:02d}"
        chunk = sentences[i * 2:(i + 1) * 2] if i < n_scenes - 1 else sentences[i * 2:]
        for j, t in enumerate(chunk):
            lines.append({"id": f"n{len(lines)+1:02d}", "scene": sid, "text": t, "pause_after": 0.4})
        scenes.append({"id": sid, "title": f"Scene {i+1}", "environment": environment,
                       "lighting": ["cold_rainy_night"] if environment != "sunny_bakery_street" else ["hopeful_morning"],
                       "duration_hint": 7, "continuity": "reset" if i == 0 else "continue",
                       "cast": [{"character": c, "outfit": config.character_defs()[c]["default_outfit"], "anchor": "center"} for c in chars],
                       "camera": [{"shot": "medium", "at": 0, "target": f"{chars[0]}.head", "move": "dolly_in"}],
                       "actions": [{"character": chars[0], "action": "idle", "at": 0, "dur": 1.0}]})
    ep = {"id": eid, "series": base.series, "title": title, "logline": idea, "themes": base.themes,
          "output": json.loads(base.output.model_dump_json()), "narration_file": f"{eid}.narration.json", "scenes": scenes}
    narr = {"version": 1, "episode": eid, "voice": json.loads(bnarr.voice.model_dump_json()), "lines": lines}
    save(ep, narr)
    return eid

# ---------------------------------------------------------------- anchors / continuity
def resolve_anchor(env: str, anchor: str | None, offset) -> list[float]:
    envs = config.environments()
    a = envs.get(env, {}).get("anchors", {}).get(anchor or "center", [0, 0, 0])
    o = offset or [0, 0, 0]
    return [round(a[i] + o[i], 4) for i in range(3)]

def split_owner(o: str) -> tuple[str, str]:
    kind, _, ref = o.partition(":")
    return kind, ref

def continuity(ep: Episode) -> tuple[dict[str, dict], list[dict]]:
    """Walk scenes in order; return {scene_id: {"initial":{obj:owner}, "final":{...}}} and issues."""
    issues, state, res = [], {}, {}
    types: dict[str, str] = {}
    for sc in ep.scenes:
        if sc.continuity == "reset":
            state = {}
        for p in sc.props:
            types[p.id] = p.type
            if p.id in state and state[p.id] != p.owner and sc.continuity == "continue":
                issues.append({"level": ISSUE_ERR, "scene": sc.id, "msg": f"prop '{p.id}' declared owner {p.owner} but continuity says {state[p.id]}"})
            state.setdefault(p.id, p.owner)
        initial = dict(state)
        evs = sorted(sc.state_changes, key=lambda s: s.at)
        for ch in evs:
            if ch.type == "consume":
                state.pop(ch.object, None); continue
            cur = state.get(ch.object)
            if cur is None:
                issues.append({"level": ISSUE_ERR, "scene": sc.id, "msg": f"transfer of unknown/consumed object '{ch.object}'"})
            elif cur != ch.from_:
                issues.append({"level": ISSUE_ERR, "scene": sc.id, "msg": f"'{ch.object}' is at {cur} but transfer says from {ch.from_}"})
            state[ch.object] = ch.to
        res[sc.id] = {"initial": initial, "final": dict(state), "types": {k: types.get(k, "bread") for k in initial}}
    return res, issues

def validate(ep: Episode, narr: NarrationScript) -> list[dict]:
    cat, envs, chars = config.catalog(), config.environments(), config.character_defs()
    anims = {a for g in cat["animations"].values() for a in g}
    issues = []
    def err(sc, msg, lvl=ISSUE_ERR): issues.append({"level": lvl, "scene": sc, "msg": msg})
    ids = [s.id for s in ep.scenes]
    if len(set(ids)) != len(ids): err("-", "duplicate scene ids")
    line_ids = {l.id for l in narr.lines}
    if len(line_ids) != len(narr.lines): err("-", "duplicate narration line ids")
    for l in narr.lines:
        if l.scene not in ids: err(l.scene, f"narration line {l.id} references unknown scene")
    for sc in ep.scenes:
        if sc.environment not in envs: err(sc.id, f"unknown environment {sc.environment}")
        anchors = envs.get(sc.environment, {}).get("anchors", {})
        for l in sc.lighting:
            if l not in cat["lighting"]: err(sc.id, f"unknown lighting preset {l}")
        if sc.music not in cat["music_moods"]: err(sc.id, f"unknown music mood {sc.music}")
        present = {c.character for c in sc.cast}
        for c in sc.cast:
            if c.character not in chars: err(sc.id, f"unknown character {c.character}")
            else:
                if c.outfit not in chars[c.character]["outfits"]: err(sc.id, f"{c.character}: unknown outfit {c.outfit}")
            if c.anchor and c.anchor not in anchors: err(sc.id, f"anchor '{c.anchor}' not in environment {sc.environment}")
        for a in sc.actions:
            if a.action not in anims: err(sc.id, f"unknown action {a.action}")
            if a.character not in present: err(sc.id, f"action {a.action}: character {a.character} not in cast")
            to = a.params.get("to")
            if isinstance(to, str) and a.action == "walk" and to not in anchors: err(sc.id, f"walk target anchor '{to}' unknown")
        for e in sc.expressions:
            if e.expression not in cat["expressions"]: err(sc.id, f"unknown expression {e.expression}")
            if e.character not in present: err(sc.id, f"expression: {e.character} not in cast")
        for c in sc.camera:
            if c.shot not in cat["camera_shots"]: err(sc.id, f"unknown shot {c.shot}")
            if c.move not in cat["camera_moves"]: err(sc.id, f"unknown camera move {c.move}")
        for s in sc.sfx:
            if s.name not in cat["sfx"]: err(sc.id, f"unknown sfx {s.name}")
        for o in sc.overlays:
            if o.style not in cat["overlay_styles"]: err(sc.id, f"unknown overlay style {o.style}")
        for p in sc.props:
            if p.type not in cat["props"] and p.type not in ("crate",): err(sc.id, f"unknown prop type {p.type}", ISSUE_WARN)
        if not any(l.scene == sc.id for l in narr.lines): err(sc.id, "no narration lines (duration from duration_hint)", ISSUE_WARN)
    _, cissues = continuity(ep)
    issues += cissues
    return issues
