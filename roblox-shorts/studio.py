#!/usr/bin/env python3
"""Roblox Shorts studio CLI (stdlib only).

  ideas | add | new | status | qc | report | dashboard
Run `python3 studio.py <cmd> -h` for options.
"""
import argparse, csv, html, json, re, statistics, subprocess, sys
from collections import defaultdict
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent
CATEGORIES = {"school": "Roblox School Stories", "richpoor": "Rich vs. Poor Roblox Stories",
              "funny": "Funny Roblox Animations"}
STATUSES = ["idea", "scripted", "animating", "rendering", "qc", "approved", "published"]
WEIGHTS = {"hook_strength": .25, "viral": .20, "entertainment": .20, "retention": .25, "ease": .10}
FORMATS = {"short": (20, 60), "story": (60, 180)}  # seconds; "story" = narrated multi-minute Short (YouTube allows up to 3 min)
GREENLIGHT = 80
MIN_VIDEOS_TO_JUDGE = 3
CATEGORY_FLOOR = 0.20
MANUAL_QC = ["scenes_complete", "characters_consistent", "no_body_defects", "expressions_ok", "lipsync_ok",
             "camera_framing_ok", "lighting_ok", "background_ok", "audio_levels_ok", "captions_ok",
             "hook_ok", "payoff_ok", "pacing_ok", "no_render_artifacts"]
STOP = set("a an the and or of to in on at is are was it his her their he she they with for from this that who what i you".split())


def read_csv(path):
    p = Path(path)
    if not p.exists():
        return []
    with p.open(newline="") as f:
        return list(csv.DictReader(f))


def write_csv(path, fields, rows):
    with Path(path).open("w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=fields)
        w.writeheader()
        w.writerows(rows)


# ---------- ideas ----------
def idea_score(row):
    """0-100. Difficulty 1 (easy) .. 5 (hard) is inverted into 'ease'."""
    v = {k: float(row[k]) for k in ("hook_strength", "viral", "entertainment", "retention")}
    v["ease"] = 6 - float(row["difficulty"])
    return round(sum(WEIGHTS[k] * v[k] for k in WEIGHTS) * 20, 1)


def tokens(row):
    words = re.findall(r"[a-z']+", (row["title"] + " " + row["hook"]).lower())
    return {w for w in words if w not in STOP and len(w) > 2}


def similarity(a, b):
    ta, tb = tokens(a), tokens(b)
    return len(ta & tb) / len(ta | tb) if ta | tb else 0.0


def similar_ideas(row, rows, threshold=0.5):
    return [(r["id"], round(similarity(row, r), 2)) for r in rows
            if r["id"] != row.get("id") and similarity(row, r) >= threshold]


def cmd_ideas(a):
    rows = read_csv(ROOT / "data/ideas.csv")
    if a.category:
        rows = [r for r in rows if r["category"] == a.category]
    if a.status:
        rows = [r for r in rows if r["status"] == a.status]
    allrows = read_csv(ROOT / "data/ideas.csv")
    ranked = sorted(rows, key=idea_score, reverse=True)[: a.top]
    for r in ranked:
        s = idea_score(r)
        flag = "GREENLIGHT" if s >= GREENLIGHT else "rework"
        dup = similar_ideas(r, allrows)
        print(f"{r['id']} [{r['category']:8}] {s:5.1f} {flag:10} {r['title']}")
        print(f"      hook: {r['hook']}")
        if dup:
            print(f"      ! repetitive vs {', '.join(f'{i} ({s})' for i, s in dup)}")
    return 0


def cmd_add(a):
    path = ROOT / "data/ideas.csv"
    rows = read_csv(path)
    n = max([int(r["id"].split("-")[1]) for r in rows] + [0]) + 1
    row = {"id": f"I-{n:03d}", "category": a.category, "title": a.title, "hook": a.hook, "twist": a.twist,
           "hook_type": a.hook_type, "hook_strength": a.hook_strength, "viral": a.viral,
           "entertainment": a.entertainment, "retention": a.retention, "difficulty": a.difficulty,
           "status": "new", "source": a.source}
    dups = similar_ideas(row, rows)
    if dups and not a.force:
        print("Refusing: too similar to " + ", ".join(i for i, _ in dups) + " (use --force to override)")
        return 1
    rows.append(row)
    write_csv(path, list(row), rows)
    print(f"Added {row['id']} score {idea_score(row)}")
    return 0


# ---------- episodes ----------
def render_template(text, **kw):
    for k, v in kw.items():
        text = text.replace("{{" + k + "}}", v)
    return text


def cmd_new(a):
    d = ROOT / "episodes" / a.id
    if d.exists():
        print(f"{d} already exists")
        return 1
    d.mkdir(parents=True)
    tpl = (ROOT / "templates/script.md").read_text()
    (d / "script.md").write_text(render_template(tpl, id=a.id, title=a.title, category=a.category,
                                                 character=a.character, hook_type=a.hook_type))
    (d / "meta.json").write_text(json.dumps({"id": a.id, "title": a.title, "category": a.category,
                                             "format": a.format, "status": "scripted", "created": date.today().isoformat()}, indent=2))
    (d / "qc.json").write_text(json.dumps({k: False for k in MANUAL_QC}, indent=2))
    (d / "credits.md").write_text("# Audio & asset credits\n\n| asset | source | license |\n|---|---|---|\n")
    (d / "publish.md").write_text(f"# Publish\nTitle:\nDescription:\nHashtags: #Shorts #Roblox\nMade for kids: set in Studio\n")
    print(f"Created {d}. Render to {d / 'final.mp4'} then run: studio.py qc {a.id}")
    return 0


def set_status(ep, status):
    p = ROOT / "episodes" / ep / "meta.json"
    m = json.loads(p.read_text())
    m["status"] = status
    p.write_text(json.dumps(m, indent=2))


def cmd_status(a):
    set_status(a.id, a.status)
    print(f"{a.id} -> {a.status}")
    return 0


# ---------- QC ----------
def probe(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-print_format", "json", "-show_streams", "-show_format", str(path)],
                         capture_output=True, text=True)
    if out.returncode:
        raise RuntimeError(out.stderr.strip() or "ffprobe failed")
    return json.loads(out.stdout)


def loudness(path):
    p = subprocess.run(["ffmpeg", "-nostats", "-i", str(path), "-af", "ebur128", "-f", "null", "-"],
                       capture_output=True, text=True)
    m = re.findall(r"\n\s+I:\s+(-?\d+(?:\.\d+)?) LUFS", p.stderr)
    return float(m[-1]) if m else None


def auto_checks(path, fmt="short"):
    """Return list of (name, ok, detail)."""
    lo, hi = FORMATS[fmt]
    info = probe(path)
    v = next((s for s in info["streams"] if s["codec_type"] == "video"), None)
    au = next((s for s in info["streams"] if s["codec_type"] == "audio"), None)
    res = []
    if not v:
        return [("video_stream", False, "no video stream")]
    w, h = int(v["width"]), int(v["height"])
    dur = float(info["format"]["duration"])
    res.append(("resolution>=1080x1920", w >= 1080 and h >= 1920, f"{w}x{h}"))
    res.append(("aspect_9:16", abs(w / h - 9 / 16) < 0.01, f"{w / h:.4f}"))
    res.append((f"duration_{lo}-{hi}s", lo <= dur <= hi, f"{dur:.1f}s ({fmt} format)"))
    res.append(("audio_stream", au is not None, au["codec_name"] if au else "missing"))
    if au:
        lu = loudness(path)
        res.append(("loudness -16..-12 LUFS", lu is not None and -16.5 <= lu <= -11.5, f"{lu} LUFS"))
    return res


def cmd_qc(a):
    d = ROOT / "episodes" / a.id
    video = Path(a.file) if a.file else d / "final.mp4"
    if not video.exists():
        print(f"FAIL: {video} not found -- render first")
        return 1
    ok = True
    print(f"QC for {a.id}: {video}")
    meta = json.loads((d / "meta.json").read_text()) if (d / "meta.json").exists() else {}
    fmt = a.format or meta.get("format", "short")
    for name, good, detail in auto_checks(video, fmt):
        print(f"  [{'PASS' if good else 'FAIL'}] {name}: {detail}")
        ok &= good
    qc = json.loads((d / "qc.json").read_text()) if (d / "qc.json").exists() else {k: False for k in MANUAL_QC}
    missing = [k for k in MANUAL_QC if not qc.get(k)]
    for k in MANUAL_QC:
        print(f"  [{'PASS' if qc.get(k) else 'TODO'}] manual: {k}")
    ok &= not missing
    print("APPROVED" if ok else f"NOT APPROVED ({len(missing)} manual item(s) open or automated check failed)")
    if ok and (d / "meta.json").exists():
        set_status(a.id, "approved")
    return 0 if ok else 1


# ---------- analytics ----------
def num(r, k):
    try:
        return float(r.get(k) or 0)
    except ValueError:
        return 0.0


def category_stats(perf):
    by = defaultdict(list)
    for r in perf:
        by[r["category"]].append(r)
    out = {}
    for c in CATEGORIES:
        rs = by.get(c, [])
        if not rs:
            out[c] = {"n": 0}
            continue
        views = sum(num(r, "views") for r in rs)
        k = views / 1000 or 1
        out[c] = {
            "n": len(rs), "views": views, "median_views": statistics.median(num(r, "views") for r in rs),
            "retention": statistics.mean(min(num(r, "avg_view_duration_s") / (num(r, "duration_s") or 1), 1.2) for r in rs),
            "viewed_pct": statistics.mean(num(r, "viewed_pct") for r in rs),
            "likes_per_k": sum(num(r, "likes") for r in rs) / k,
            "shares_per_k": sum(num(r, "shares") for r in rs) / k,
            "comments_per_k": sum(num(r, "comments") for r in rs) / k,
            "subs": sum(num(r, "subs_gained") for r in rs), "subs_per_k": sum(num(r, "subs_gained") for r in rs) / k,
        }
    return out


COMPOSITE = {"median_views": .25, "retention": .25, "viewed_pct": .15, "shares_per_k": .15, "subs_per_k": .20}


def composite(stats):
    """Each metric is scaled to the best category (=1.0); weighted sum 0-100."""
    judged = {c: s for c, s in stats.items() if s["n"] >= MIN_VIDEOS_TO_JUDGE}
    best = {m: max((s[m] for s in judged.values()), default=0) or 1 for m in COMPOSITE}
    return {c: round(100 * sum(w * s[m] / best[m] for m, w in COMPOSITE.items()), 1) for c, s in judged.items()}


def allocation(stats):
    """Next-batch mix: equal until every category has data; then floor + performance share. Never below the floor."""
    scores = composite(stats)
    if len(scores) < len(CATEGORIES):
        return {c: round(1 / len(CATEGORIES), 3) for c in CATEGORIES}, False
    spare = 1 - CATEGORY_FLOOR * len(CATEGORIES)
    tot = sum(scores.values()) or 1
    return {c: round(CATEGORY_FLOOR + spare * scores[c] / tot, 3) for c in CATEGORIES}, True


def hook_stats(perf):
    by = defaultdict(list)
    for r in perf:
        if r.get("hook_type"):
            by[r["hook_type"]].append(min(num(r, "avg_view_duration_s") / (num(r, "duration_s") or 1), 1.2))
    return sorted(((h, statistics.mean(v), len(v)) for h, v in by.items()), key=lambda x: -x[1])


def cmd_report(a):
    perf = read_csv(ROOT / "data/performance.csv")
    if not perf:
        print("No data yet. Add rows to data/performance.csv after each Short has 48h of data.")
        return 0
    st = category_stats(perf)
    sc = composite(st)
    print(f"{'category':10} {'n':>3} {'views':>9} {'med':>8} {'retain':>7} {'viewed%':>8} {'shr/1k':>7} {'subs':>6} {'score':>6}")
    for c, s in st.items():
        if not s["n"]:
            print(f"{c:10} {0:>3}   (no videos yet)")
            continue
        print(f"{c:10} {s['n']:>3} {s['views']:>9.0f} {s['median_views']:>8.0f} {s['retention']:>6.0%} {s['viewed_pct']:>7.1f}% "
              f"{s['shares_per_k']:>7.2f} {s['subs']:>6.0f} {sc.get(c, '  n/a'):>6}")
    mix, data_ok = allocation(st)
    print("\nNext batch mix:", ", ".join(f"{c} {p:.0%}" for c, p in mix.items()))
    if not data_ok:
        print(f"(equal split: need >= {MIN_VIDEOS_TO_JUDGE} videos in every category before shifting; one video never decides)")
    hs = hook_stats(perf)
    if hs:
        print("\nHook types by retention:")
        for h, r, n in hs:
            print(f"  {h:20} {r:>5.0%}  (n={n})")
    print("\nTop 3 videos by views:")
    for r in sorted(perf, key=lambda r: -num(r, "views"))[:3]:
        print(f"  {r['video_id']} [{r['category']}] {num(r, 'views'):.0f} views - {r['title']}")
    return 0


# ---------- dashboard ----------
def build_dashboard():
    eps = [json.loads(p.read_text()) for p in sorted((ROOT / "episodes").glob("*/meta.json"))]
    perf = read_csv(ROOT / "data/performance.csv")
    ideas = read_csv(ROOT / "data/ideas.csv")
    exps = read_csv(ROOT / "data/experiments.csv")
    st = category_stats(perf)
    sc = composite(st)
    mix, _ = allocation(st)
    e = html.escape
    pipeline = {s: sum(1 for m in eps if m["status"] == s) for s in STATUSES[1:]}
    by_date = defaultdict(float)
    for r in perf:
        by_date[r["publish_date"]] += num(r, "subs_gained")
    cum, growth = 0, []
    for d in sorted(by_date):
        cum += by_date[d]
        growth.append((d, int(cum)))
    maxv = max([s.get("views", 0) for s in st.values()] + [1])

    def card(t, v):
        return f'<div class="card"><b>{e(str(v))}</b><span>{e(t)}</span></div>'
    cards = "".join([card("Videos created", len(eps)), card("Published", pipeline["published"]),
                     card("Total views", int(sum(num(r, "views") for r in perf))),
                     card("Subscribers gained", int(sum(num(r, "subs_gained") for r in perf))),
                     card("Ideas in library", len(ideas))])
    pipe = "".join(f"<div class='stage'><b>{n}</b>{e(s)}</div>" for s, n in pipeline.items())
    cat_rows = ""
    for c, name in CATEGORIES.items():
        s = st[c]
        bar = f"<i style='width:{100 * s.get('views', 0) / maxv:.0f}%'></i>"
        if s["n"]:
            cat_rows += (f"<tr><td>{e(name)}</td><td>{s['n']}</td><td>{s['views']:.0f}<div class='bar'>{bar}</div></td>"
                         f"<td>{s['retention']:.0%}</td><td>{s['viewed_pct']:.1f}%</td><td>{s['shares_per_k']:.1f}</td>"
                         f"<td>{s['subs_per_k']:.1f}</td><td>{sc.get(c, 'n/a')}</td><td>{mix[c]:.0%}</td></tr>")
        else:
            cat_rows += f"<tr><td>{e(name)}</td><td colspan=7>no videos yet</td><td>{mix[c]:.0%}</td></tr>"
    top = sorted(ideas, key=idea_score, reverse=True)[:10]
    idea_rows = "".join(f"<tr><td>{e(r['id'])}</td><td>{e(CATEGORIES.get(r['category'], r['category']))}</td><td>{e(r['title'])}</td>"
                        f"<td>{idea_score(r)}</td><td>{e(r['status'])}</td></tr>" for r in top)
    ep_rows = "".join(f"<tr><td>{e(m['id'])}</td><td>{e(m['title'])}</td><td>{e(CATEGORIES.get(m['category'], m['category']))}</td>"
                      f"<td>{e(m['status'])}</td></tr>" for m in eps) or "<tr><td colspan=4>No episodes yet</td></tr>"
    hook_rows = "".join(f"<tr><td>{e(h)}</td><td>{r:.0%}</td><td>{n}</td></tr>" for h, r, n in hook_stats(perf)) or "<tr><td colspan=3>No data yet</td></tr>"
    growth_rows = "".join(f"<tr><td>{e(d)}</td><td>{c}</td></tr>" for d, c in growth) or "<tr><td colspan=2>No data yet</td></tr>"
    exp_rows = "".join(f"<tr><td>{e(r['date'])}</td><td>{e(r['area'])}</td><td>{e(r['variant_a'])} vs {e(r['variant_b'])}</td>"
                       f"<td>{e(r['decision'])}</td></tr>" for r in exps) or "<tr><td colspan=4>No tests logged. Log in data/experiments.csv</td></tr>"
    return f"""<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<title>Roblox Shorts Studio</title><style>
body{{font:15px system-ui;margin:0;background:#f5f6f8;color:#1b1d21}}main{{max-width:1000px;margin:auto;padding:20px}}
h1{{margin:0 0 4px}}h2{{margin:28px 0 8px;font-size:17px}}.cards,.pipe{{display:flex;gap:10px;flex-wrap:wrap}}
.card,.stage{{background:#fff;border-radius:10px;padding:12px 16px;box-shadow:0 1px 3px #0001;min-width:110px}}
.card b,.stage b{{display:block;font-size:24px}}.card span,.stage{{color:#555;font-size:13px}}
table{{width:100%;border-collapse:collapse;background:#fff;border-radius:10px;overflow:hidden;box-shadow:0 1px 3px #0001}}
th,td{{padding:8px 10px;text-align:left;border-bottom:1px solid #eee;font-size:14px}}th{{background:#fafafa}}
.bar{{background:#eee;height:6px;border-radius:3px;margin-top:4px}}.bar i{{display:block;height:6px;background:#3b7ddd;border-radius:3px}}
</style><main><h1>Roblox Shorts Studio</h1><div style="color:#666">Generated {date.today()} by studio.py dashboard</div>
<h2>Overview</h2><div class=cards>{cards}</div>
<h2>Production status</h2><div class=pipe>{pipe}</div>
<h2>Category comparison (judged after {MIN_VIDEOS_TO_JUDGE}+ videos; next-batch mix has a {CATEGORY_FLOOR:.0%} floor)</h2>
<table><tr><th>Category<th>Videos<th>Views<th>Retention<th>Viewed %<th>Shares/1k<th>Subs/1k<th>Score<th>Next mix</tr>{cat_rows}</table>
<h2>Episodes</h2><table><tr><th>ID<th>Title<th>Category<th>Status</tr>{ep_rows}</table>
<h2>Idea library (top 10 by score)</h2><table><tr><th>ID<th>Category<th>Title<th>Score<th>Status</tr>{idea_rows}</table>
<h2>Best hooks (retention)</h2><table><tr><th>Hook type<th>Avg retention<th>Videos</tr>{hook_rows}</table>
<h2>Subscriber growth (cumulative)</h2><table><tr><th>Date<th>Subscribers</tr>{growth_rows}</table>
<h2>Quality tests</h2><table><tr><th>Date<th>Area<th>Test<th>Decision</tr>{exp_rows}</table></main>"""


def cmd_dashboard(a):
    out = Path(a.out) if a.out else ROOT / "dashboard.html"
    out.write_text(build_dashboard())
    print(f"Wrote {out}")
    return 0


def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("ideas"); s.add_argument("--category", choices=CATEGORIES); s.add_argument("--status"); s.add_argument("--top", type=int, default=10); s.set_defaults(f=cmd_ideas)
    s = sub.add_parser("add"); s.add_argument("--category", required=True, choices=CATEGORIES)
    for k in ("title", "hook", "twist"):
        s.add_argument("--" + k, required=True)
    s.add_argument("--hook-type", default="cold-open-conflict"); s.add_argument("--source", default="original")
    for k in ("hook_strength", "viral", "entertainment", "retention", "difficulty"):
        s.add_argument("--" + k.replace("_", "-"), dest=k, type=int, choices=range(1, 6), required=True)
    s.add_argument("--force", action="store_true"); s.set_defaults(f=cmd_add)
    s = sub.add_parser("new"); s.add_argument("id"); s.add_argument("--category", required=True, choices=CATEGORIES)
    s.add_argument("--title", required=True); s.add_argument("--character", default="-"); s.add_argument("--hook-type", default="-")
    s.add_argument("--format", choices=FORMATS, default="short"); s.set_defaults(f=cmd_new)
    s = sub.add_parser("status"); s.add_argument("id"); s.add_argument("status", choices=STATUSES); s.set_defaults(f=cmd_status)
    s = sub.add_parser("qc"); s.add_argument("id"); s.add_argument("--file"); s.add_argument("--format", choices=FORMATS); s.set_defaults(f=cmd_qc)
    s = sub.add_parser("report"); s.set_defaults(f=cmd_report)
    s = sub.add_parser("dashboard"); s.add_argument("--out"); s.set_defaults(f=cmd_dashboard)
    a = p.parse_args(argv)
    return a.f(a)


if __name__ == "__main__":
    sys.exit(main())
