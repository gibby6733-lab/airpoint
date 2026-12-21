"""Video assembly (FFmpeg), stills (thumbnail/storyboard), metadata and the production report."""
from __future__ import annotations
import json, shutil, subprocess, time
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from . import config, media

def _font(size: int, bold=True) -> ImageFont.FreeTypeFont:
    for p in (config.env("FONT_FILE"), "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
              "C:/Windows/Fonts/arialbd.ttf", "/System/Library/Fonts/Helvetica.ttc"):
        if p and Path(p).exists(): return ImageFont.truetype(p, size)
    return ImageFont.load_default()

def _frame_files(work: Path, sid: str, fl: list[int]) -> list[Path]:
    return [work / "frames" / sid / f"frame_{f:05d}.png" for f in fl]

def assemble(ep, tl, work: Path, out: Path, mix_wav: str, ass_text: str, mode: str, rp: dict, srep: dict, log=print) -> dict:
    ff = media.ffmpeg_bin(); fps = ep.output.fps; W, H = ep.output.width, ep.output.height
    lst, missing = [], []
    for sc in tl["scenes"]:
        s = srep[sc["id"]]; fl = s["frames_listed"]; n = sc["frames"]; files = _frame_files(work, sc["id"], fl)
        for i, (f, p) in enumerate(zip(fl, files)):
            if not p.exists(): missing.append(str(p)); continue
            nxt = fl[i + 1] if i + 1 < len(fl) else n
            lst.append((p, max(1, nxt - f) / fps))
    if missing: raise RuntimeError(f"{len(missing)} rendered frames missing, e.g. {missing[:2]}")
    cl = work / "concat.txt"; cl.write_text("".join(f"file '{p.resolve()}'\nduration {d:.6f}\n" for p, d in lst) + f"file '{lst[-1][0].resolve()}'\n")
    total = tl["total_seconds"]; crf = config.env("CRF", "18"); vf = f"scale={W}:{H}:flags=lanczos,fps={fps},vignette=angle=PI/6,format=yuv420p"
    silent = work / "picture.mp4"
    media.run([ff, "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", str(cl), "-vf", vf, "-c:v", "libx264", "-preset", "medium", "-crf", crf, "-r", str(fps), "-t", f"{total:.3f}", "-an", str(silent)], log)
    af = "loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000"
    clean = out / "clean-video.mp4"
    media.run([ff, "-y", "-v", "error", "-i", str(silent), "-i", mix_wav, "-map", "0:v", "-map", "1:a", "-af", af, "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-t", f"{total:.3f}", "-movflags", "+faststart", str(clean)], log)
    (out / "subtitles.ass").write_text(ass_text, encoding="utf-8")
    capt = out / "captioned.tmp.mp4"
    cap_cmd = [ff, "-y", "-v", "error", "-i", str(silent), "-i", mix_wav, "-vf", "ass=subtitles.ass", "-map", "0:v", "-map", "1:a", "-af", af, "-c:v", "libx264", "-preset", "medium", "-crf", crf,
               "-pix_fmt", "yuv420p", "-r", str(fps), "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-t", f"{total:.3f}", "-movflags", "+faststart", "captioned.tmp.mp4"]
    r = subprocess.run(cap_cmd, cwd=str(out), capture_output=True, text=True)
    if r.returncode: raise RuntimeError("caption burn failed: " + r.stderr[-800:])
    res = {"final_written": False}
    if mode == "final":
        shutil.move(str(capt), out / "final.mp4"); res["final_written"] = True
        media.run([ff, "-y", "-v", "error", "-i", str(out / "final.mp4"), "-vf", "scale=540:960:flags=lanczos", "-c:v", "libx264", "-preset", "fast", "-crf", "26", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", str(out / "draft.mp4")])
    else:
        media.run([ff, "-y", "-v", "error", "-i", str(capt), "-vf", "scale=540:960:flags=lanczos", "-c:v", "libx264", "-preset", "fast", "-crf", "26", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", str(out / "draft.mp4")])
        capt.unlink(missing_ok=True); (out / "final.mp4").unlink(missing_ok=True)
    capt.unlink(missing_ok=True)
    res["source_render"] = {"resolution": [int(W * rp["scale"]), int(H * rp["scale"])], "fps_rendered": fps / int(rp["step"]), "step": rp["step"], "samples": rp["samples"], "upscaled_to": [W, H], "full_quality": mode == "final"}
    res["probe"] = {}
    for name in ("final.mp4", "draft.mp4", "clean-video.mp4"):
        p = out / name
        if p.exists():
            pr = media.probe(p); v = next(s for s in pr["streams"] if s["codec_type"] == "video"); a = next(s for s in pr["streams"] if s["codec_type"] == "audio")
            res["probe"][name] = {"video": f"{v['codec_name']} {v['width']}x{v['height']} {v['pix_fmt']} {v['avg_frame_rate']}", "audio": f"{a['codec_name']} {a['sample_rate']}Hz {int(a.get('bit_rate', 0)) // 1000}kbps",
                                  "duration": round(float(pr['format']['duration']), 2), "faststart": True}
    return res

def _wrap(draw, text, font, width):
    words, lines, cur = text.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if draw.textlength(t, font=font) <= width: cur = t
        else: lines.append(cur); cur = w
    return lines + [cur]

def stills(ep, ntl, tl, work: Path, out: Path, srep: dict, thumb, mode: str, log=print):
    from . import blenderrun
    sid, at = thumb; sc = next(s for s in tl["scenes"] if s["id"] == sid); f = int(sc["frames"] * at)
    blend = work / "blend" / f"{sid}.blend"; td = work / "thumb"; scale, spp = (1.0, 128) if mode == "final" else (0.5, 48)
    blenderrun.run("render_scene.py", ["--blend", blend, "--out", td, "--mode", "final", "--scale", scale, "--samples", spp, "--frames", f, "--skip-existing"], log)
    im = Image.open(td / f"frame_{f:05d}.png").convert("RGB"); W, H = ep.output.width, ep.output.height
    if im.size != (W, H): im = im.resize((W, H), Image.LANCZOS)
    im.save(out / "thumbnail.png")
    t = im.copy(); d = ImageDraw.Draw(t, "RGBA"); fnt = _font(112); title = "THE POOR KITTEN NOBODY WANTED".split()
    lines = _wrap(d, " ".join(title), fnt, W - 340); y = 215
    d.rectangle([0, y - 40, W, y + len(lines) * 130 + 30], fill=(15, 10, 30, 120))
    for ln in lines:
        w = d.textlength(ln, font=fnt); x = (W - 170 - w) / 2
        d.text((x, y), ln, font=fnt, fill=(255, 236, 160), stroke_width=9, stroke_fill=(40, 20, 20)); y += 130
    t.save(out / "thumbnail-with-text.png")
    # storyboard: middle rendered frame of each scene + narration
    cols, cw = 5, 360; ch_ = int(cw * H / W); pad = 14; lab = 190; rows = (len(ep.scenes) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * (cw + pad) + pad, rows * (ch_ + lab + pad) + pad + 70), (24, 20, 30)); d = ImageDraw.Draw(sheet)
    d.text((pad, 14), f"{ep.series} — Episode: {ep.title}  (storyboard from real render frames)", font=_font(30), fill=(255, 230, 170))
    for i, s in enumerate(ep.scenes):
        fl = srep[s.id]["frames_listed"]; fr = fl[len(fl) // 2]; p = work / "frames" / s.id / f"frame_{fr:05d}.png"
        r, c = divmod(i, cols); x = pad + c * (cw + pad); y = 70 + pad + r * (ch_ + lab + pad)
        sheet.paste(Image.open(p).convert("RGB").resize((cw, ch_), Image.LANCZOS), (x, y))
        tsc = next(t_ for t_ in tl["scenes"] if t_["id"] == s.id)
        d.text((x, y + ch_ + 6), f"{s.id.upper()}  {s.title}  ({tsc['duration']:.1f}s)", font=_font(19), fill=(255, 255, 255))
        txt = " ".join(l["text"] for l in ntl["lines"] if l["scene"] == s.id); yy = y + ch_ + 34
        for ln in _wrap(d, txt, _font(16, False), cw)[:7]: d.text((x, yy), ln, font=_font(16, False), fill=(200, 200, 215)); yy += 20
    sheet.save(out / "storyboard.png")
    return {"thumbnail_source": f"{sid} frame {f}", "thumbnail_render_scale": scale}

def metadata_and_report(ep, narr, tl, ntl, out: Path, rep: dict):
    chapters = [{"time": round(s["start"], 1), "title": next(x.title for x in ep.scenes if x.id == s["id"])} for s in tl["scenes"]]
    scratch = ntl.get("scratch", True)
    md = {"title": f"{ep.title} | {ep.series}", "short_title": ep.title, "series": ep.series, "episode": ep.id,
          "description": f"{ep.logline}\n\nAn original animated short from {ep.series}. Kindness always finds its way back.\n\n" + "\n".join(f"{int(c['time'] // 60)}:{int(c['time'] % 60):02d} {c['title']}" for c in chapters),
          "hashtags": ["#Shorts", "#AnimatedStory", "#KindnessMatters", "#MilosLittleWorld", "#CatsOfYouTube", "#3DAnimation"],
          "tags": ["animated short", "kitten story", "kindness", "sharing", "heartwarming", "milo's little world", "3d animation"],
          "aspect": "9:16", "duration_seconds": tl["total_seconds"], "chapters": chapters, "language": "en", "made_for_kids": "creator to decide",
          "disclosures": ["Original characters and environments generated procedurally in Blender.", "Music is procedurally generated in-house." + (" Narration is a SILENT SCRATCH track — replace before publishing." if scratch else " Narration is synthetic (ElevenLabs).")]}
    (out / "metadata.json").write_text(json.dumps(md, indent=1))
    L = [f"# Production report — {ep.title}", "", f"*{ep.series} · {ep.id} · generated {time.strftime('%Y-%m-%d %H:%M')}*", "",
         f"**Mode:** `{rep['mode']}` · **Engine:** {rep.get('render_engine')} · **Device:** {(rep.get('render_device') or {}).get('used')}", "",
         "## Honest status", ""]
    v = rep.get("video") or {}
    L.append(f"- Final-quality render: **{'yes' if v.get('final_written') else 'NO — draft render (see below)'}**")
    sr = v.get("source_render")
    if sr: L.append(f"- Rendered at {sr['resolution'][0]}x{sr['resolution'][1]}, {sr['fps_rendered']:.1f} fps, {sr['samples']} samples; upscaled to {sr['upscaled_to'][0]}x{sr['upscaled_to'][1]}@30 for delivery.")
    L.append(f"- Narration: **{rep['narration']['provider']}**" + (" — SCRATCH silent track; no ElevenLabs call was made." if scratch else ""))
    L.append(f"- Narration lines n17–n20 are drafted completions (the supplied script was cut off): {', '.join(narr.draft_completion) or 'none'}")
    L.append("- Characters are procedural (primitive-built, rigged); they are not equivalent to hand-sculpted assets.")
    L += ["", "## Timeline", "", "| Scene | Start | Duration | Frames |", "|---|---|---|---|"]
    L += [f"| {s['id']} | {s['start']:.2f}s | {s['duration']:.2f}s | {s['frames']} |" for s in tl["scenes"]]
    L += ["", f"Total: **{tl['total_seconds']:.2f}s** ({tl['total_frames']} frames @ {tl['fps']} fps)", "", "## Stages", ""]
    L += [f"- {k}: {'ok' if x['ok'] else 'FAILED'} ({x.get('seconds', '?')}s)" for k, x in rep["stages"].items()]
    if v.get("probe"):
        L += ["", "## Encoded files (ffprobe)", ""] + [f"- `{k}`: {x['video']}; {x['audio']}; {x['duration']}s" for k, x in v["probe"].items()]
    L += ["", "## Warnings", ""] + ([f"- {w}" for w in rep["warnings"]] or ["- none"])
    (out / "production-report.md").write_text("\n".join(L) + "\n")
