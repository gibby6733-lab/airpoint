"""python -m studio.cli diagnostics | validate EP | produce EP [--mode draft|preview|final] [--approve-paid] | list | serve | schema"""
from __future__ import annotations
import argparse, json, sys
from . import config, episodes

def main(argv=None):
    ap = argparse.ArgumentParser(prog="milo"); sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("diagnostics"); sub.add_parser("list"); sub.add_parser("schema")
    v = sub.add_parser("validate"); v.add_argument("episode")
    p = sub.add_parser("produce"); p.add_argument("episode"); p.add_argument("--mode", default="draft", choices=["draft", "preview", "final"])
    p.add_argument("--approve-paid", action="store_true", help="allow paid ElevenLabs calls (also needs ELEVENLABS_API_KEY + voice id)")
    p.add_argument("--scenes", default=""); p.add_argument("--scale", type=float); p.add_argument("--step", type=int); p.add_argument("--samples", type=int)
    p.add_argument("--thumb-scene", default="s04"); p.add_argument("--thumb-at", type=float, default=0.9)
    s = sub.add_parser("serve"); s.add_argument("--port", type=int, default=8000)
    a = ap.parse_args(argv)
    if a.cmd == "diagnostics":
        from . import diagnostics; print(json.dumps(diagnostics.run(), indent=2))
    elif a.cmd == "list": print(json.dumps(episodes.list_episodes(), indent=2))
    elif a.cmd == "schema": episodes.write_schemas(); print("schemas written")
    elif a.cmd == "validate":
        ep, nr = episodes.load(a.episode); iss = episodes.validate(ep, nr); print(json.dumps(iss, indent=2)); return 1 if any(i["level"] == "error" for i in iss) else 0
    elif a.cmd == "produce":
        from . import pipeline
        rep = pipeline.produce(a.episode, a.mode, a.approve_paid, [x for x in a.scenes.split(",") if x] or None, {"scale": a.scale, "step": a.step, "samples": a.samples}, thumb=(a.thumb_scene, a.thumb_at))
        print(json.dumps({"stages": {k: v["ok"] for k, v in rep["stages"].items()}, "warnings": rep["warnings"][:10]}, indent=2))
    elif a.cmd == "serve":
        import uvicorn; uvicorn.run("studio.api:app", host="127.0.0.1", port=a.port)
    return 0

if __name__ == "__main__": sys.exit(main())
