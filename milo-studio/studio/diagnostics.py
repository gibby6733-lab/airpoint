"""Hardware/software diagnostics. Everything reported is measured on this machine; unknown stays 'unknown'."""
from __future__ import annotations
import json, os, platform, shutil, subprocess, sys
from pathlib import Path
from . import config, blenderrun

def _cmd(c: list[str], t=20) -> str | None:
    try:
        r = subprocess.run(c, capture_output=True, text=True, timeout=t); return (r.stdout or r.stderr).strip()
    except Exception: return None

def _mem_gb() -> float | None:
    try:
        for ln in open("/proc/meminfo"):
            if ln.startswith("MemTotal"): return round(int(ln.split()[1]) / 1024 / 1024, 1)
    except Exception: pass
    try:
        import psutil; return round(psutil.virtual_memory().total / 2**30, 1)
    except Exception: return None

def _gpus() -> list[str]:
    out = _cmd(["nvidia-smi", "--query-gpu=name,memory.total,driver_version", "--format=csv,noheader"])
    if out and "not found" not in out.lower() and "failed" not in out.lower(): return out.splitlines()
    out = _cmd(["lspci"]) or ""
    return [l for l in out.splitlines() if any(k in l for k in ("VGA", "3D controller")) ]

def run() -> dict:
    d = {"os": platform.platform(), "python": sys.version.split()[0], "cpu_count": os.cpu_count(), "cpu": platform.processor() or None, "ram_gb": _mem_gb()}
    try: d["cpu_model"] = next((l.split(":", 1)[1].strip() for l in open("/proc/cpuinfo") if l.startswith("model name")), None)
    except Exception: d["cpu_model"] = None
    du = shutil.disk_usage(config.ROOT); d["disk_free_gb"] = round(du.free / 2**30, 1)
    d["gpus"] = _gpus(); d["gpu_detected"] = bool(d["gpus"])
    d["node"] = _cmd(["node", "--version"]); d["npm"] = _cmd(["npm", "--version"])
    ff = shutil.which("ffmpeg"); d["ffmpeg"] = None
    if ff:
        v = (_cmd([ff, "-version"]) or "").splitlines()[0]; filt = _cmd([ff, "-hide_banner", "-filters"]) or ""
        d["ffmpeg"] = {"path": ff, "version": v, "libass": " ass " in filt or " subtitles " in filt, "loudnorm": "loudnorm" in filt}
    d["blender"] = blenderrun.detect()
    d["blender_render_devices"] = None
    if d["blender"]["mode"] != "none":
        try:
            out = blenderrun.run("probe_devices.py", [], log=lambda *_: None)
            for ln in out.splitlines():
                if ln.startswith("PROBE_OK"): d["blender_render_devices"] = json.loads(ln[len("PROBE_OK"):])
        except Exception as e: d["blender_render_devices"] = {"error": str(e)[:300]}
    d["elevenlabs"] = {"key_present": bool(config.env("ELEVENLABS_API_KEY")), "voice_id_present": bool(config.env("ELEVENLABS_VOICE_ID")), "paid_calls_approved": config.env("ELEVENLABS_APPROVED") == "1"}
    d["fonts"] = {"configured": config.env("FONT", "DejaVu Sans"), "fc_match": _cmd(["fc-match", config.env("FONT", "DejaVu Sans")])}
    adv = []
    if d["blender"]["mode"] == "none": adv.append(d["blender"]["install"])
    if not d["gpu_detected"]: adv.append("No GPU detected: renders use Cycles on CPU (much slower; use draft mode here, render final on a GPU machine).")
    if not d["ffmpeg"]: adv.append("Install FFmpeg (macOS `brew install ffmpeg`, Windows `winget install Gyan.FFmpeg`, Linux `apt install ffmpeg`).")
    elif not d["ffmpeg"]["libass"]: adv.append("FFmpeg lacks libass: burned-in captions unavailable; use an FFmpeg build with libass.")
    if not d["elevenlabs"]["key_present"]: adv.append("ELEVENLABS_API_KEY not set: narration will be silent scratch audio (timed from text).")
    if d["blender"]["mode"] == "bpy-module": adv.append("Only the bpy Python module was found (no Blender app). Cycles CPU works; Eevee needs a display/GPU context and is untested here.")
    d["advice"] = adv
    return d
