from __future__ import annotations
import os, json
from pathlib import Path
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[1]
load_dotenv(ROOT / ".env")

DATA = ROOT / "data"
EPISODES = DATA / "episodes"
CHARACTERS = DATA / "characters"
ASSETS = ROOT / "assets"
OUTPUT = ROOT / "output"
CACHE = ROOT / "cache"
BLENDER_DIR = ROOT / "blender"
WORK = ROOT / "work"           # per-episode blend files / frames (not shipped)

def env(name: str, default: str = "") -> str:
    return os.environ.get(name, default)

def load_json(p: Path):
    return json.loads(Path(p).read_text(encoding="utf-8"))

def catalog() -> dict:
    return load_json(DATA / "catalog.json")

def environments() -> dict:
    return load_json(DATA / "environments.json")

def character_defs() -> dict:
    return {p.stem: load_json(p) for p in sorted(CHARACTERS.glob("*.json"))}

def ensure_dirs():
    for d in (EPISODES, CHARACTERS, ASSETS / "characters", ASSETS / "references", OUTPUT, CACHE, WORK):
        d.mkdir(parents=True, exist_ok=True)
