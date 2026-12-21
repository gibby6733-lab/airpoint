"""SRT + ASS (libass) captions with word-by-word highlight, plus on-screen overlay cards.
Safe zones (1080x1920): top 180px, bottom 360px, right 170px are kept clear of critical text."""
from __future__ import annotations
import re
from . import config
from .models import Episode

def _ts_srt(t: float) -> str:
    ms = int(round(t * 1000)); h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); s, ms = divmod(ms, 1000)
    return f"{h:02}:{m:02}:{s:02},{ms:03}"

def _ts_ass(t: float) -> str:
    cs = int(round(t * 100)); h, cs = divmod(cs, 360000); m, cs = divmod(cs, 6000); s, cs = divmod(cs, 100)
    return f"{h}:{m:02}:{s:02}.{cs:02}"

def chunk_words(words: list[dict], max_words=5, max_chars=26) -> list[list[dict]]:
    out, cur = [], []
    for w in words:
        cur.append(w)
        text = " ".join(x["w"] for x in cur)
        if re.search(r"[.!?…]$", w["w"]) or len(cur) >= max_words or len(text) >= max_chars:
            out.append(cur); cur = []
    if cur: out.append(cur)
    return out

def timed_chunks(narr_tl: dict, pad: float = 0.1) -> list[tuple[float, float, list[dict]]]:
    """Flat list of (start, end, words) with end padded but clamped so chunks never overlap."""
    flat = [ch for ln in narr_tl["lines"] for ch in chunk_words(ln["words"])]
    out = []
    for i, ch in enumerate(flat):
        end = ch[-1]["end"] + pad
        if i + 1 < len(flat): end = min(end, flat[i + 1][0]["start"] - 0.01)
        out.append((ch[0]["start"], max(end, ch[0]["start"] + 0.2), ch))
    return out

def make_srt(narr_tl: dict) -> str:
    parts = [f"{n}\n{_ts_srt(s)} --> {_ts_srt(e)}\n{' '.join(w['w'] for w in ch)}\n" for n, (s, e, ch) in enumerate(timed_chunks(narr_tl), 1)]
    return "\n".join(parts)

def make_ass(ep: Episode, narr_tl: dict, tl: dict, font: str | None = None) -> str:
    font = font or config.env("FONT", "DejaVu Sans"); W, H = ep.output.width, ep.output.height
    hdr = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {W}
PlayResY: {H}
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Caption,{font},74,&H0000E6FF,&H00FFFFFF,&H00201010,&H80000000,-1,0,0,0,100,100,0,0,1,7,3,2,70,210,470,1
Style: Hook,{font},96,&H00FFFFFF,&H00FFFFFF,&H00301810,&H80000000,-1,0,0,0,100,100,2,0,1,9,4,8,70,210,300,1
Style: Card,{font},110,&H00F0F0FF,&H00FFFFFF,&H00402010,&H80000000,-1,0,0,0,100,100,6,0,1,9,4,5,70,210,0,1
Style: Closing,{font},84,&H00C8F0FF,&H00FFFFFF,&H00203060,&H80000000,-1,0,0,0,100,100,2,0,1,9,4,8,70,210,300,1
Style: Title,{font},84,&H00FFFFFF,&H00FFFFFF,&H00301810,&H80000000,-1,0,0,0,100,100,2,0,1,9,4,8,70,210,300,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    ev = []
    for s, e, ch in timed_chunks(narr_tl):
        if True:
            txt = "".join("{\\kf%d}%s " % (max(1, int(round((w["end"] - w["start"]) * 100))), w["w"].replace("{", "(").replace("}", ")")) for w in ch).rstrip()
            ev.append(f"Dialogue: 0,{_ts_ass(s)},{_ts_ass(e)},Caption,,0,0,0,,{{\\fad(60,60)}}{txt}")
    sc_tl = {s["id"]: s for s in tl["scenes"]}
    for sc in ep.scenes:
        st = sc_tl[sc.id]
        for o in sc.overlays:
            s = st["start"] + o.at * st["duration"]; e = min(s + o.dur * st["duration"], st["end"] + 0.0)
            style = {"hook": "Hook", "title": "Title", "card": "Card", "closing": "Closing"}[o.style]
            ev.append(f"Dialogue: 1,{_ts_ass(s)},{_ts_ass(e)},{style},,0,0,0,,{{\\fad(250,250)}}{o.text}")
    return hdr + "\n".join(ev) + "\n"
