"""Locate Blender and run scripts inside Blender's own Python.

Preference: a real Blender executable (BLENDER_PATH, PATH, common install dirs). Fallback: the `bpy` module installed in this
project's venv (run as `python script.py -- args`). Nothing is ever claimed that was not detected."""
from __future__ import annotations
import glob, os, shutil, subprocess, sys
from pathlib import Path
from . import config

def _candidates() -> list[str]:
    out = []
    if config.env("BLENDER_PATH"): out.append(config.env("BLENDER_PATH"))
    if shutil.which("blender"): out.append(shutil.which("blender"))
    for pat in ("/Applications/Blender.app/Contents/MacOS/Blender", "/usr/bin/blender", "/snap/bin/blender", "/opt/blender*/blender",
                "C:/Program Files/Blender Foundation/Blender */blender.exe"):
        out += glob.glob(pat)
    return [c for c in out if c and Path(c).exists()]

def _bpy_python() -> str | None:
    for py in (sys.executable, str(config.ROOT / ".venv/bin/python"), str(config.ROOT / ".venv/Scripts/python.exe")):
        if py and Path(py).exists():
            r = subprocess.run([py, "-c", "import bpy;print(bpy.app.version_string)"], capture_output=True, text=True)
            if r.returncode == 0: return py
    return None

def detect() -> dict:
    exe = _candidates()
    if exe:
        try:
            v = subprocess.run([exe[0], "--version"], capture_output=True, text=True, timeout=60).stdout.splitlines()[0]
        except Exception as e: v = f"unknown ({e})"
        return {"mode": "executable", "path": exe[0], "version": v}
    py = _bpy_python()
    if py:
        v = subprocess.run([py, "-c", "import bpy;print(bpy.app.version_string)"], capture_output=True, text=True).stdout.strip()
        return {"mode": "bpy-module", "path": py, "version": v}
    return {"mode": "none", "path": None, "version": None,
            "install": "Install Blender 4.5+ from https://www.blender.org/download/ and set BLENDER_PATH in .env, or `pip install bpy` inside the project venv."}

def command(script: str, args: list[str]) -> list[str]:
    d = detect()
    if d["mode"] == "none": raise RuntimeError(d["install"])
    if d["mode"] == "executable": return [d["path"], "-b", "--factory-startup", "-noaudio", "--python", script, "--", *args]
    return [d["path"], script, "--", *args]

def run(script_name: str, args: list[str], log=print, tail=True) -> str:
    cmd = command(str(config.BLENDER_DIR / script_name), [str(a) for a in args])
    p = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, cwd=str(config.ROOT)); lines = []
    for ln in p.stdout:
        lines.append(ln)
        if ln.startswith(("BUILD_OK", "RENDER_OK", " warn", "ASSET_OK", "PROBE_OK")) or "Error" in ln or "Traceback" in ln: log(ln.rstrip()[:300])
    if p.wait() != 0: raise RuntimeError(f"{script_name} failed ({p.returncode}):\n" + "".join(lines[-25:]))
    return "".join(lines)
