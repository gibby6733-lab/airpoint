"""Scene timing from measured narration; event times -> frames. Deterministic."""
from __future__ import annotations
from .models import Episode

LEAD = 0.35   # seconds of picture before a scene's first spoken word
TAIL = 1.4    # hold after the final line (visual loop / breathing room)

def build_timeline(ep: Episode, narr_tl: dict) -> dict:
    fps = ep.output.fps
    by_scene: dict[str, list[dict]] = {}
    for l in narr_tl["lines"]: by_scene.setdefault(l["scene"], []).append(l)
    # scene anchor spans
    spans = []
    for sc in ep.scenes:
        ls = by_scene.get(sc.id)
        spans.append((ls[0]["start"], ls[-1]["end"]) if ls else None)
    starts, t = [], 0.0
    for i, sc in enumerate(ep.scenes):
        if i == 0: starts.append(0.0); continue
        prev_end = spans[i - 1][1] if spans[i - 1] else None
        cur_start = spans[i][0] if spans[i] else None
        if prev_end is not None and cur_start is not None:
            b = min(cur_start - LEAD * 0.3, prev_end + (cur_start - prev_end) * 0.5)   # cut inside the pause
            starts.append(max(b, starts[-1] + 1.0))
        else:
            starts.append(starts[-1] + sc.duration_hint)
    last_end = spans[-1][1] if spans[-1] else starts[-1] + ep.scenes[-1].duration_hint
    total = last_end + TAIL
    total_frames = int(round(total * fps))
    scenes = []
    for i, sc in enumerate(ep.scenes):
        s = starts[i]; e = starts[i + 1] if i + 1 < len(starts) else total
        f0 = int(round(s * fps)); f1 = int(round(e * fps)) if i + 1 < len(starts) else total_frames
        scenes.append({"id": sc.id, "start": round(s, 3), "end": round(e, 3), "duration": round(e - s, 3),
                       "frame_start": f0, "frame_end": f1, "frames": f1 - f0})
    lo, hi = ep.output.min_seconds, ep.output.max_seconds
    warn = []
    if total < lo: warn.append(f"total {total:.1f}s is under the {lo}s target; extend narration/holds")
    if total > hi: warn.append(f"total {total:.1f}s is over the {hi}s target; raise voice speed (<=1.1) or trim lines")
    return {"fps": fps, "total_seconds": round(total, 3), "total_frames": total_frames, "scenes": scenes,
            "narration_scratch": narr_tl.get("scratch", False), "warnings": warn}

def event_time(tl_scene: dict, narr_tl: dict, at: float, sync: dict | None) -> float:
    """Absolute seconds for an event given a scene-relative fraction or a narration sync."""
    if sync:
        ln = next((l for l in narr_tl["lines"] if l["id"] == sync.get("line")), None)
        if ln:
            if "word" in sync and ln["words"]:
                w = ln["words"][min(int(sync["word"]), len(ln["words"]) - 1)]
                return w["start"] + float(sync.get("offset", 0))
            return (ln["end"] if sync.get("edge") == "end" else ln["start"]) + float(sync.get("offset", 0))
    return tl_scene["start"] + at * tl_scene["duration"]
