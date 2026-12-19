#!/usr/bin/env python3
"""Chapter timestamps from real scene starts, validated against the finished file.
usage: chapters.py chapters.json scenes.txt [final.mp4]
chapters.json: {"lead": seconds before film starts (thumbnail+bumper), "chapters": [[title, film_seconds], ...]}
Each time snaps to the nearest scene start. First chapter is forced to 0:00 (YouTube rule)."""
import json, subprocess, sys
cfg = json.load(open(sys.argv[1]))
starts = [float(l.split()[0]) for l in open(sys.argv[2]) if l.strip()]
lead = cfg.get("lead", 0)
def fmt(t):
    t = int(round(t)); h, m, s = t // 3600, t // 60 % 60, t % 60
    return f"{h}:{m:02d}:{s:02d}" if h else f"{m}:{s:02d}"
out, prev = [], None
for i, (title, t) in enumerate(cfg["chapters"]):
    snap = min(starts, key=lambda s: abs(s - t))
    final = 0 if i == 0 else snap + lead
    out.append((final, title, snap - t))
dur = None
if len(sys.argv) > 3:
    dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", sys.argv[3]]))
errs = []
if len(out) < 3: errs.append("need at least 3 chapters")
for a, b in zip(out, out[1:]):
    if b[0] - a[0] < 10: errs.append(f"chapter too short: {a[1]} ({b[0]-a[0]:.0f}s)")
if dur and out[-1][0] > dur - 10: errs.append("last chapter starts too close to the end")
for t, title, d in out:
    print(f"{fmt(t)} {title}" + (f"   [snapped {d:+.1f}s]" if abs(d) > 0.01 and t else ""))
if dur: print(f"# video length {fmt(dur)} ({dur:.1f}s)", file=sys.stderr)
print("# CHECK:", "OK" if not errs else "; ".join(errs), file=sys.stderr)
sys.exit(1 if errs else 0)
