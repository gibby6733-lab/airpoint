#!/usr/bin/env python3
"""Full-bleed 9:16 Shorts, re-rendered from the film engine (not cropped from the finished video).
usage: shorts916.py film_dir outdir [count=3] [min_start=12] [exclude=a-b,c-d]
 - windows start/end in the silence between words (no clipped words), 22-40 s, scored by hook cues
 - film re-rendered with ?short=1 (text shrinks/clamps into the centre 9:16 window), centre-cropped to 1080x1920
 - captions drawn natively for the vertical frame (3-word groups, active word gold)"""
import json, re, subprocess, sys, os
d, out = sys.argv[1:3]; count = int(sys.argv[3]) if len(sys.argv) > 3 else 3
min_start = float(sys.argv[4]) if len(sys.argv) > 4 else 12
excl = [tuple(map(float, x.split('-'))) for x in sys.argv[5].split(',')] if len(sys.argv) > 5 and sys.argv[5] else []
W = json.loads(re.sub(r'^window\.WORDS\s*=\s*', '', open(f"{d}/words.js").read().strip().rstrip(';')))
starts = [float(l.split()[0]) for l in open(f"{d}/scenes.txt") if l.strip()]
KEY = re.compile(r"\b(million|billion|thousand|dead|killed|kill|phone|call|shot|escape|prison|never|secret|trapped|cornered|betray|hundred|choose|choice|last|only|police|arrest|reward|years)\b", re.I)
def widx_start(a): return next(i for i, w in enumerate(W) if w["s"] >= a - 0.05)
def sentence_ends(): return [i for i, w in enumerate(W) if re.search(r'[.?!]["”]?$', w["w"])]
def score(i, j):
    txt = " ".join(w["w"] for w in W[i:j + 1])
    s = len(KEY.findall(txt)) * 2 + txt.count("?") * 3 + len(re.findall(r"\d", txt)) * 0.15
    return s + (3 if re.match(r"(You|Your|Now|But|Then)\b|.*\?", W[i]["w"]) else 0), txt
cands = []
for a in starts:
    if a < min_start: continue
    try: i = widx_start(a)
    except StopIteration: continue
    for j in sentence_ends():
        if j <= i: continue
        t0 = W[i]["s"]; t1 = W[j]["e"]
        if 22 <= t1 - t0 <= 40 and not any(t0 < b and t1 > c_ for c_, b in [(x[0], x[1]) for x in excl]):
            cands.append((score(i, j)[0] - abs((t1 - t0) - 30) * 0.1, i, j))
if os.environ.get('FORCE'):
    f0, f1 = map(float, os.environ['FORCE'].split('-'))
    i = widx_start(f0); j = max(k for k, w in enumerate(W) if w['e'] <= f1 + 0.05)
    cands = [(9, i, j)]
cands.sort(reverse=True); picked = []
for sc, i, j in cands:
    if all(W[j]["e"] <= W[p[1]]["s"] or W[i]["s"] >= W[p[2]]["e"] for p in picked): picked.append((sc, i, j))
    if len(picked) == count: break
os.makedirs(out, exist_ok=True)
def ts(t): t = max(0, t); return f"{int(t//3600)}:{int(t//60)%60:02d}:{t%60:05.2f}"
for n, (sc, i, j) in enumerate(sorted(picked, key=lambda p: p[1]), 1):
    # snap into silence: start halfway into the gap before word i (max 0.25 s before), end max 0.4 s after word j
    prev_e = W[i-1]["e"] if i else 0; t0 = max(prev_e + (W[i]["s"] - prev_e) / 2, W[i]["s"] - 0.25)
    next_s = W[j+1]["s"] if j + 1 < len(W) else W[j]["e"] + 1; t1 = min(W[j]["e"] + 0.4, W[j]["e"] + (next_s - W[j]["e"]) / 2)
    raw = f"{out}/raw{n}"; os.makedirs(raw, exist_ok=True)
    env = dict(os.environ, QS="&short=1", OUT=raw)
    subprocess.run(["node", "render.cjs", "--from", f"{t0:.3f}", "--to", f"{t1:.3f}"], cwd=d, env=env, check=True, stdout=subprocess.DEVNULL)
    # captions
    ws = W[i:j + 1]; groups = []; cur = []
    for w in ws:
        cur.append(w)
        if len(cur) >= 3 or sum(len(x['w']) for x in cur) >= 14 or re.search(r'[.,?!;:]$', w["w"]): groups.append(cur); cur = []
    if cur: groups.append(cur)
    ev = []
    for g in groups:
        for k, w in enumerate(g):
            a = w["s"] - t0; b = (g[k + 1]["s"] if k + 1 < len(g) else w["e"] + 0.12) - t0
            txt = " ".join((r"{\c&H57C8FF&}" + x["w"].strip(",.;:").upper() + r"{\c&HFFFFFF&}") if m == k else x["w"].strip(",.;:").upper() for m, x in enumerate(g))
            ev.append(f"Dialogue: 0,{ts(a)},{ts(b)},C,,0,0,0,,{txt}")
    ass = ("[Script Info]\nScriptType: v4.00+\nPlayResX: 1080\nPlayResY: 1920\n\n[V4+ Styles]\n"
           "Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding\n"
           "Style: C,Inter Black,80,&HFFFFFF&,&HFFFFFF&,&H000000&,&H80000000&,0,0,0,0,100,100,0,0,1,7,2,2,40,40,300,1\n\n[Events]\n"
           "Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text\n" + "\n".join(ev) + "\n")
    open(f"{out}/c{n}.ass", "w").write(ass)
    head = os.path.abspath(f"{out}/head.txt"); open(head, "w").write(os.environ.get("HEAD", "WORLD'S MOST WANTED"))
    flt = (f"[0:v]crop=608:1080:656:0,scale=1080:1920:flags=lanczos,"
           f"drawbox=x=0:y=150:w=1080:h=110:color=black@0.55:t=fill,drawtext=textfile={head}:fontfile=/usr/share/fonts/opentype/inter/Inter-Black.otf:fontsize=50:fontcolor=#ffc857:x=(w-text_w)/2:y=185,"
           f"ass={out}/c{n}.ass:fontsdir=/usr/share/fonts/opentype/inter[v]")
    dur = t1 - t0
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", f"{raw}/part.mp4", "-filter_complex", flt, "-map", "[v]", "-map", "0:a", "-af", f"afade=in:d=0.08,afade=out:st={dur-0.3:.2f}:d=0.3",
                    "-c:v", "libx264", "-crf", "19", "-preset", "medium", "-pix_fmt", "yuv420p", "-c:a", "aac", f"{out}/short-{n}.mp4"], check=True)
    txt = " ".join(w["w"] for w in ws); open(f"{out}/short-{n}.txt", "w").write(f"film {t0:.1f}-{t1:.1f}s\n\n{txt}\n")
    print(f"short-{n}.mp4 {t0:.1f}-{t1:.1f}s: {txt[:100]}", flush=True)
