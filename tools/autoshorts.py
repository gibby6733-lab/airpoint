#!/usr/bin/env python3
"""Auto-cut Shorts from a finished film.
usage: autoshorts.py film_dir video.mp4 outdir [count=3] [lead=0] [title="HEADLINE"]
Picks 22-40 s windows that start on a scene start and end on a sentence end, scored by hook cues.
Exports 1080x1920 (blurred fill, sharp video centred) with a headline bar. Captions are already burned into the film."""
import json, re, subprocess, sys, os
d, vid, out = sys.argv[1:4]; count = int(sys.argv[4]) if len(sys.argv) > 4 else 3
lead = float(sys.argv[5]) if len(sys.argv) > 5 else 0; head = sys.argv[6] if len(sys.argv) > 6 else "WORLD'S MOST WANTED"
W = json.loads(re.sub(r'^window\.WORDS\s*=\s*', '', open(f"{d}/words.js").read().strip().rstrip(';')))
starts = [float(l.split()[0]) for l in open(f"{d}/scenes.txt") if l.strip()]
ends = [w["e"] for w in W if re.search(r'[.?!]["”]?$', w["w"])]
KEY = re.compile(r"\b(million|billion|thousand|dead|killed|kill|phone|call|shot|escape|prison|never|secret|trapped|cornered|betray|hundred|choose|choice|last|only)\b", re.I)
def score(a, b):
    ws = [w for w in W if a <= w["s"] < b]; txt = " ".join(w["w"] for w in ws)
    s = len(KEY.findall(txt)) * 2 + txt.count("?") * 3 + len(re.findall(r"\d", txt)) * 0.15
    s += 3 if ws and re.search(r"[?]|^(You|Your|Now|But|Then)\b", ws[0]["w"]) else 0
    return s, txt
cands = []
for a in starts:
    if a < float(os.environ.get('MIN_START', 12)): continue
    for e in ends:
        if 22 <= e - a <= 40: cands.append((score(a, e)[0] - abs((e - a) - 30) * 0.1, a, e))
cands.sort(reverse=True); picked = []
for sc, a, e in cands:
    if all(e <= p[1] or a >= p[2] for p in picked): picked.append((sc, a, e))
    if len(picked) == count: break
os.makedirs(out, exist_ok=True); open(f"{out}/head.txt","w").write(head)
for i, (sc, a, e) in enumerate(sorted(picked, key=lambda p: p[1])):
    n = f"{out}/short-{i+1}.mp4"; txt = score(a, e)[1]
    ss, dur = a + lead, e - a + 0.4
    flt = (f"[0:v]split[a][b];[a]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=30:5,eq=brightness=-0.15[bg];"
           f"[b]scale=1080:-2[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2[v];"
           f"[v]drawbox=x=0:y=150:w=1080:h=120:color=black@0.6:t=fill,drawtext=textfile={out}/head.txt:fontfile=/usr/share/fonts/opentype/inter/Inter-Black.otf:fontsize=52:fontcolor=#ffc857:x=(w-text_w)/2:y=185[v2]")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", str(ss), "-t", str(dur), "-i", vid, "-filter_complex", flt, "-map", "[v2]", "-map", "0:a",
                    "-af", "afade=in:d=0.15,afade=out:st=%.2f:d=0.4" % (dur - 0.4), "-c:v", "libx264", "-crf", "20", "-preset", "medium", "-c:a", "aac", n], check=True)
    open(f"{out}/short-{i+1}.txt", "w").write(f"film {a:.1f}-{e:.1f}s, score {sc:.1f}\n\n{txt}\n")
    print(n, f"{a:.1f}-{e:.1f}s", txt[:90])
