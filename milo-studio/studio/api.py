"""FastAPI backend for the local production dashboard."""
from __future__ import annotations
import json, threading, time, traceback, uuid
from pathlib import Path
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from . import config, episodes, narration, timing, plans

app = FastAPI(title="Milo Animation Studio")
JOBS: dict[str, dict] = {}; _lock = threading.Lock()

class CreateEpisode(BaseModel):
    title: str; idea: str = ""; narration: str = ""; characters: list[str] = ["milo"]; environment: str = "rainy_street"

class ProduceReq(BaseModel):
    mode: str = "draft"; approve_paid: bool = False; scenes: list[str] | None = None
    scale: float | None = None; step: int | None = None; samples: int | None = None

def _ep(eid):
    try: return episodes.load(eid)
    except FileNotFoundError: raise HTTPException(404, f"episode {eid} not found")
    except ValueError as e: raise HTTPException(422, str(e))

@app.get("/api/diagnostics")
def diagnostics():
    from . import diagnostics as d; return d.run()

@app.get("/api/catalog")
def catalog(): return {**config.catalog(), "environments_detail": config.environments(), "character_defs": {k: {"id": v["id"], "name": v.get("name", k), "outfits": list(v["outfits"])} for k, v in config.character_defs().items()}}

@app.get("/api/episodes")
def list_eps(): return episodes.list_episodes()

@app.post("/api/episodes")
def create(r: CreateEpisode): return {"id": episodes.create_episode(r.title, r.idea, r.narration, r.characters, r.environment)}

@app.get("/api/episodes/{eid}")
def get_ep(eid: str):
    ep, nr = _ep(eid); return {"episode": json.loads(ep.model_dump_json(by_alias=True)), "narration": json.loads(nr.model_dump_json())}

@app.put("/api/episodes/{eid}")
def put_ep(eid: str, body: dict):
    try: episodes.save(body["episode"], body.get("narration"))
    except Exception as e: raise HTTPException(422, str(e)[:1500])
    return {"ok": True}

@app.post("/api/episodes/{eid}/validate")
def validate(eid: str):
    ep, nr = _ep(eid); return episodes.validate(ep, nr)

@app.get("/api/episodes/{eid}/timeline")
def timeline(eid: str):
    ep, nr = _ep(eid); out = config.WORK / eid / "audio" / "narration.timeline.json"
    if not out.exists():
        ntl = narration.synthesize(nr, config.WORK / eid / "audio", approve_paid=False, log=lambda *_: None)
    else: ntl = json.loads(out.read_text())
    tl = timing.build_timeline(ep, ntl); return {"timeline": tl, "narration": ntl}

@app.get("/api/episodes/{eid}/outputs")
def outputs(eid: str):
    d = config.OUTPUT / eid
    files = [{"name": p.name, "bytes": p.stat().st_size, "url": f"/output/{eid}/{p.name}"} for p in sorted(d.glob("*")) if p.is_file()] if d.exists() else []
    rr = d / "render-report.json"; return {"files": files, "report": json.loads(rr.read_text()) if rr.exists() else None}

def _run_job(jid: str, eid: str, req: ProduceReq):
    from . import pipeline
    J = JOBS[jid]; J["status"] = "running"
    def log(m): J["log"].append(f"[{time.strftime('%H:%M:%S')}] {m}"); J["log"] = J["log"][-400:]
    try:
        J["result"] = {"stages": {k: v["ok"] for k, v in pipeline.produce(eid, req.mode, req.approve_paid, req.scenes, req.model_dump(include={"scale", "step", "samples"}), log)["stages"].items()}}
        J["status"] = "done"
    except Exception as e:
        J["status"] = "failed"; J["error"] = str(e)[:2000]; J["log"].append(traceback.format_exc()[-1500:])

@app.post("/api/episodes/{eid}/produce")
def produce(eid: str, req: ProduceReq):
    _ep(eid)
    with _lock:
        if any(j["status"] == "running" for j in JOBS.values()): raise HTTPException(409, "a production job is already running")
        jid = uuid.uuid4().hex[:8]; JOBS[jid] = {"id": jid, "episode": eid, "status": "queued", "log": [], "request": req.model_dump(), "started": time.time()}
        threading.Thread(target=_run_job, args=(jid, eid, req), daemon=True).start()
    return {"job": jid}

@app.get("/api/jobs")
def jobs(): return list(JOBS.values())[-20:]

@app.get("/api/jobs/{jid}")
def job(jid: str):
    if jid not in JOBS: raise HTTPException(404, "no such job")
    return JOBS[jid]

config.OUTPUT.mkdir(exist_ok=True); app.mount("/output", StaticFiles(directory=str(config.OUTPUT)), name="output")
_dist = config.ROOT / "frontend" / "dist"
if _dist.exists():
    app.mount("/assets", StaticFiles(directory=str(_dist / "assets")), name="assets")
    @app.get("/{path:path}")
    def spa(path: str): return FileResponse(_dist / "index.html")
