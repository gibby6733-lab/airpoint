"""Small ffmpeg/ffprobe helpers."""
from __future__ import annotations
import json, shutil, subprocess
from pathlib import Path

def ffmpeg_bin() -> str:
    p = shutil.which("ffmpeg")
    if not p: raise RuntimeError("ffmpeg not found. Install: Windows `winget install Gyan.FFmpeg`, macOS `brew install ffmpeg`, Linux `apt install ffmpeg`.")
    return p

def run(cmd: list[str], log=None) -> str:
    r = subprocess.run(cmd, capture_output=True, text=True)
    if log: log(f"$ {' '.join(map(str, cmd))[:200]}")
    if r.returncode != 0:
        raise RuntimeError(f"command failed ({r.returncode}): {' '.join(map(str, cmd))[:300]}\n{r.stderr[-1500:]}")
    return r.stdout

def duration(path: Path) -> float:
    out = run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "json", str(path)])
    return float(json.loads(out)["format"]["duration"])

def probe(path: Path) -> dict:
    return json.loads(run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", str(path)]))
