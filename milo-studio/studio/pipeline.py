"""End-to-end episode production. Every stage records what really happened in render-report.json."""
from __future__ import annotations
import json, shutil, time, traceback
from pathlib import Path
from . import config, episodes, narration, timing, plans, captions, audio, media, blenderrun, deliver

RENDER = {   # mode -> blender render args; `step` = render every Nth frame (draft only)
    "draft": {"scale": 0.25, "samples": 6, "step": 3},
    "preview": {"scale": 0.35, "samples": 12, "step": 2},
    "final": {"scale": 1.0, "samples": 96, "step": 1},
}

def _stage(rep, name, fn, log):
    t = time.time(); log(f"== {name}")
    try:
        r = fn(); rep["stages"][name] = {"ok": True, "seconds": round(time.time() - t, 1)}; return r
    except Exception as e:
        rep["stages"][name] = {"ok": False, "error": str(e)[:1500], "trace": traceback.format_exc()[-1500:]}; raise

def produce(episode_id: str, mode: str = "draft", approve_paid: bool = False, scenes: list[str] | None = None,
            overrides: dict | None = None, log=print, thumb=("s04", 0.9)) -> dict:
    config.ensure_dirs(); ep, narr = episodes.load(episode_id)
    out = config.OUTPUT / episode_id; work = config.WORK / episode_id
    for d in (out, work / "blend", work / "frames", work / "plans", work / "audio"): d.mkdir(parents=True, exist_ok=True)
    rp = dict(RENDER[mode]); rp.update({k: v for k, v in (overrides or {}).items() if v is not None})
    rep = {"episode": episode_id, "mode": mode, "started": time.strftime("%Y-%m-%dT%H:%M:%S"), "stages": {}, "render_params": rp, "warnings": []}
    issues = episodes.validate(ep, narr); errs = [i for i in issues if i["level"] == "error"]
    rep["validation"] = issues
    if errs: rep["stages"]["validate"] = {"ok": False, "error": f"{len(errs)} validation errors"}; _save(out, rep); raise RuntimeError(f"episode invalid: {errs[:3]}")
    cfg_scenes = [s.id for s in ep.scenes if not scenes or s.id in scenes]

    ntl = _stage(rep, "narration", lambda: narration.synthesize(narr, work / "audio", approve_paid, log), log)
    rep["narration"] = {"provider": ntl["provider"], "scratch": ntl["scratch"], "seconds": ntl["total"], "draft_completion_lines": narr.draft_completion}
    if ntl["scratch"]: rep["warnings"].append("Narration is SCRATCH (silent, timed from text). No ElevenLabs call was made. The video is not a finished episode until real voice-over is generated.")
    tl = timing.build_timeline(ep, ntl); rep["timeline"] = {k: tl[k] for k in ("total_seconds", "total_frames", "warnings")}; rep["warnings"] += tl["warnings"]
    plan_all = plans.build_plans(ep, ntl, tl)
    for k, p in plan_all.items(): (work / "plans" / f"{k}.json").write_text(json.dumps(p))
    (out / "timeline.json").write_text(json.dumps({"episode": episode_id, "timeline": tl, "narration": ntl, "plans": {k: {"frames": p["frames"], "camera": p["camera"], "actions": len(p["actions"])} for k, p in plan_all.items()}}, indent=1))
    shutil.copy(work / "audio" / "narration.wav", out / "narration.wav"); shutil.copy(work / "audio" / "narration.mp3", out / "narration.mp3")
    srt, ass = captions.make_srt(ntl), captions.make_ass(ep, ntl, tl)
    (out / "subtitles.srt").write_text(srt, encoding="utf-8"); (out / "subtitles.ass").write_text(ass, encoding="utf-8")
    mixinfo = _stage(rep, "audio_mix", lambda: audio.mix(ep, tl, work / "audio" / "narration.wav", work / "audio"), log)
    rep["audio"] = {"music": "procedural (generated in-house, no third-party music)", "peak": mixinfo["peak"]}

    # ------------------------------------------------------------------ 3D
    srep = {}
    for sid in cfg_scenes:
        blend = work / "blend" / f"{sid}.blend"; frames = work / "frames" / sid
        def build():
            blenderrun.run("build_scene.py", ["--plan", work / "plans" / f"{sid}.json", "--out", blend, "--quality", "low" if mode == "draft" else "high", "--report", work / "blend" / f"{sid}.report.json"], log)
        _stage(rep, f"build_{sid}", build, log)
        br = json.loads((work / "blend" / f"{sid}.report.json").read_text()); srep[sid] = {"build_warnings": br["warnings"], "camera": br["camera"]}
        rep["warnings"] += [f"{sid}: {w}" for w in br["warnings"]]
        n = plan_all[sid]["frames"]; step = int(rp["step"]); fl = list(range(0, n, step))
        if fl[-1] != n - 1: fl.append(n - 1)
        def render():
            blenderrun.run("render_scene.py", ["--blend", blend, "--out", frames, "--mode", "final" if mode == "final" else "draft", "--scale", rp["scale"], "--samples", rp["samples"],
                                               "--frames", ",".join(map(str, fl)), "--skip-existing", "--report", work / "blend" / f"{sid}.render.json"], log)
        _stage(rep, f"render_{sid}", render, log)
        rr = json.loads((work / "blend" / f"{sid}.render.json").read_text()); srep[sid]["render"] = rr; srep[sid]["frames_listed"] = fl
    rep["scenes"] = srep
    rep["render_engine"] = next((s["render"]["engine"] for s in srep.values()), None)
    rep["render_device"] = next((s["render"]["device"] for s in srep.values()), None)

    # ------------------------------------------------------------------ video
    full = set(cfg_scenes) == {s.id for s in ep.scenes}
    if full:
        v = _stage(rep, "video", lambda: deliver.assemble(ep, tl, work, out, mixinfo["mix"], ass, mode, rp, srep, log), log); rep["video"] = v
        _stage(rep, "stills", lambda: deliver.stills(ep, ntl, tl, work, out, srep, thumb, mode, log), log)
    else: rep["warnings"].append("Partial scene render requested: final video assembly skipped.")
    deliver.metadata_and_report(ep, narr, tl, ntl, out, rep)
    rep["finished"] = time.strftime("%Y-%m-%dT%H:%M:%S"); _save(out, rep); return rep

def _save(out: Path, rep: dict): (out / "render-report.json").write_text(json.dumps(rep, indent=1, default=str))
