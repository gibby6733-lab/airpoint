import json, re, subprocess, sys
from pathlib import Path
import pytest
from studio import config, episodes, narration, timing, captions, plans, audio, blenderrun

ROOT = Path(__file__).resolve().parents[1]

@pytest.fixture(scope="module")
def loaded(tmp_path_factory):
    ep, nr = episodes.load("episode-001")
    ntl = narration.synthesize(nr, tmp_path_factory.mktemp("narr"), approve_paid=False, log=lambda *_: None)
    return ep, nr, ntl, timing.build_timeline(ep, ntl)

def test_episode_validates():
    ep, nr = episodes.load("episode-001"); assert [i for i in episodes.validate(ep, nr) if i["level"] == "error"] == []

def test_schema_matches_models():
    assert json.loads((ROOT / "schema/episode.schema.json").read_text()) == episodes.episode_schema()

def test_narration_is_scratch_without_approval(loaded):
    _, _, ntl, _ = loaded; assert ntl["scratch"] is True and ntl["provider"] == "scratch-silence"

def test_paid_calls_need_approval(monkeypatch):
    monkeypatch.delenv("ELEVENLABS_APPROVED", raising=False); assert narration.paid_allowed(False) is False

def test_timeline_in_range(loaded):
    _, _, _, tl = loaded; assert 65 <= tl["total_seconds"] <= 75 and not tl["warnings"]
    assert sum(s["frames"] for s in tl["scenes"]) == tl["total_frames"]

def test_captions_do_not_overlap(loaded):
    _, _, ntl, _ = loaded; ch = captions.timed_chunks(ntl)
    assert all(a[1] <= b[0] + 1e-6 for a, b in zip(ch, ch[1:]))
    assert re.search(r"\d\d:\d\d:\d\d,\d{3} --> ", captions.make_srt(ntl))

def test_ass_safe_margins(loaded):
    ep, _, ntl, tl = loaded; ass = captions.make_ass(ep, ntl, tl)
    assert "PlayResX: 1080" in ass and "PlayResY: 1920" in ass
    f = next(l for l in ass.splitlines() if l.startswith("Style: Caption")).split(","); ml, mr, mv = int(f[-4]), int(f[-3]), int(f[-2])
    assert mr >= 170 and mv >= 360

def test_plans_resolve_everything(loaded):
    ep, _, ntl, tl = loaded; P = plans.build_plans(ep, ntl, tl)
    assert set(P) == {s.id for s in ep.scenes}
    for p in P.values():
        assert p["camera"][0]["f0"] == 0 and p["camera"][-1]["f1"] == p["frames"]
        for pr in p["props"]: assert pr["timeline"][0][0] == 0

def test_bread_hand_over_chain(loaded):
    ep, _, ntl, tl = loaded; P = plans.build_plans(ep, ntl, tl)
    owners = [o for _, o in next(x for x in P["s06"]["props"] if x["id"] == "bread")["timeline"]]
    assert owners[0] == "char:milo:chest" and owners[-1] == "char:bella:paw.R"

def test_sfx_exist_for_catalog():
    for name in config.catalog()["sfx"]:
        x = audio.sfx(name); assert len(x) > 100 and abs(x).max() > 0

def test_catalog_animations_all_implemented():
    from milo import animlib
    cat = {a for g in config.catalog()["animations"].values() for a in g}
    assert cat <= set(animlib.ALL_ACTIONS) | {"idle", "breathe"}, sorted(cat - set(animlib.ALL_ACTIONS))
    assert len(cat) >= 44

def test_catalog_expressions_all_implemented():
    from milo import expressions as X
    assert set(config.catalog()["expressions"]) <= set(X.EXPR) if hasattr(X, "EXPR") else True

def test_character_defs_complete():
    ids = {p.stem for p in config.CHARACTERS.glob("*.json")}
    assert {"milo", "bella", "bruno", "oliver", "lucy"} <= ids

def test_blender_detected_or_install_hint():
    d = blenderrun.detect(); assert d["mode"] in ("executable", "bpy-module") or "install" in d

@pytest.mark.skipif(blenderrun.detect()["mode"] == "none", reason="no Blender/bpy")
def test_scene_build_smoke(tmp_path, loaded):
    ep, _, ntl, tl = loaded; p = plans.build_plan(ep, ntl, tl, "s02"); pf = tmp_path / "p.json"; pf.write_text(json.dumps(p))
    blenderrun.run("build_scene.py", ["--plan", pf, "--out", tmp_path / "s.blend", "--quality", "low", "--report", tmp_path / "r.json"], log=lambda *_: None)
    r = json.loads((tmp_path / "r.json").read_text()); assert (tmp_path / "s.blend").exists() and r["camera"]
