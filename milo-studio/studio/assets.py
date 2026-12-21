"""Character asset library helpers: build .blend + reference renders, contact sheets, asset-upgrade checks."""
from __future__ import annotations
import json
from pathlib import Path
from PIL import Image, ImageDraw
from . import config, blenderrun, deliver

SHOTS = ["front", "back", "side", "three_quarter", "happy", "sad", "crying", "surprised"]

def build(char: str = "all", scale: float = 0.5, samples: int = 24, render: bool = True, log=print):
    args = ["--char", char, "--scale", scale, "--samples", samples] + ([] if render else ["--no-render"])
    blenderrun.run("build_assets.py", args, log)
    ids = [p.stem for p in config.CHARACTERS.glob("*.json")] if char == "all" else char.split(",")
    return [contact_sheet(i) for i in ids if (config.ASSETS / "references" / i).exists()]

def contact_sheet(cid: str) -> str:
    d = config.ASSETS / "references" / cid; ims = [(s, Image.open(d / f"{s}.png").convert("RGB")) for s in SHOTS if (d / f"{s}.png").exists()]
    if not ims: return ""
    w, h = ims[0][1].size; w, h = w // 2, h // 2; cols = 4; rows = (len(ims) + cols - 1) // cols
    sh = Image.new("RGB", (cols * w, rows * (h + 28)), (30, 28, 36)); dr = ImageDraw.Draw(sh)
    for i, (n, im) in enumerate(ims):
        r, c = divmod(i, cols); sh.paste(im.resize((w, h)), (c * w, r * (h + 28))); dr.text((c * w + 8, r * (h + 28) + h + 6), f"{cid} · {n}", font=deliver._font(16), fill=(255, 225, 160))
    p = d / "contact_sheet.png"; sh.save(p); return str(p)

def upgrade_report() -> list[dict]:
    """Which characters currently use a supplied asset vs the procedural fallback."""
    out = []
    for p in sorted(config.CHARACTERS.glob("*.json")):
        c = json.loads(p.read_text()); a = c.get("asset"); ok = bool(a and Path(config.ROOT / a["path"]).exists())
        out.append({"id": c["id"], "source": "supplied asset" if ok else "procedural", "asset": a})
    return out
