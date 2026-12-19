"""Composite captions + audio over a rendered PNG sequence and encode an MP4.

Run:
  python3 -I src/compose.py <spec.json>

spec.json keys: frames_dir, fps, width, height, out, music, voice (list of
{"src", "start_in", "end_in", "at"}), captions (list), title/comment metadata,
music_gain_db, voice_gain_db.

A caption is {"t0": s, "t1": s, "tag": "SLOW MOTION"|null,
              "lines": [[["text", "w"|"o"], ...], ...]}   ("o" = orange highlight)
"""
import json
import os
import subprocess
import sys
from PIL import Image, ImageDraw, ImageFont

spec = json.load(open(sys.argv[1]))
W, H, FPS = spec["width"], spec["height"], spec["fps"]
tmp = spec.get("tmp_dir", os.path.join(os.path.dirname(spec["out"]), "captions"))
os.makedirs(tmp, exist_ok=True)

FONT = "/usr/share/fonts/opentype/inter/Inter-Bold.otf"
FONT_TAG = "/usr/share/fonts/opentype/inter/Inter-SemiBold.otf"
WHITE, ORANGE = (255, 255, 255, 255), (255, 176, 136, 255)
size = round(W * 0.064)
tag_size = round(W * 0.026)
font = ImageFont.truetype(FONT, size)
tag_font = ImageFont.truetype(FONT_TAG, tag_size)
# Safe area: caption block sits in the lower third but above the platform UI (bottom ~18 %).
BASELINE_BOTTOM = 0.80  # fraction of height where the last line ends


def text_w(s, f):
    return f.getlength(s)


def render_caption(cap, idx):
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if cap.get("footer"):  # small persistent label, e.g. "Simplified illustration"
        ff = ImageFont.truetype(FONT_TAG, round(W * 0.026))
        label = cap["footer"]
        d.text(((W - text_w(label, ff)) / 2, int(H * 0.835)), label, font=ff, fill=(255, 255, 255, 170))
        p = os.path.join(tmp, f"cap_{idx:02d}.png")
        img.save(p)
        return p
    sc = cap.get("size_scale", 1.0)
    font = ImageFont.truetype(FONT, round(size * sc))
    # shrink to fit: no line may be wider than 88 % of the frame
    widest = max(text_w("".join(seg[0] for seg in ln), font) for ln in cap["lines"])
    if widest > 0.88 * W:
        font = ImageFont.truetype(FONT, int(round(size * sc) * 0.88 * W / widest))
    line_h = int(font.size * 1.28)
    n = len(cap["lines"])
    y_bottom = int(H * BASELINE_BOTTOM)
    y0 = y_bottom - n * line_h
    for li, line in enumerate(cap["lines"]):
        full = "".join(seg[0] for seg in line)
        x = (W - text_w(full, font)) / 2
        y = y0 + li * line_h
        # soft shadow for legibility on bright frames
        sh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        sd = ImageDraw.Draw(sh)
        cx = x
        for seg, col in line:
            sd.text((cx, y + 3), seg, font=font, fill=(0, 0, 0, 170))
            cx += text_w(seg, font)
        from PIL import ImageFilter
        sh = sh.filter(ImageFilter.GaussianBlur(4))
        img = Image.alpha_composite(img, sh)
        d = ImageDraw.Draw(img)
        cx = x
        for seg, col in line:
            d.text((cx, y), seg, font=font, fill=ORANGE if col == "o" else WHITE)
            cx += text_w(seg, font)
    if cap.get("tag"):
        tag = " ".join(cap["tag"])  # widely spaced small caps look
        tw = text_w(tag, tag_font) + tag_size * 0.15 * len(tag)
        d = ImageDraw.Draw(img)
        x = (W - tw) / 2
        for ch in tag:
            d.text((x, y0 - tag_size * 2.0), ch, font=tag_font, fill=(255, 255, 255, 235))
            x += text_w(ch, tag_font) + tag_size * 0.15
    p = os.path.join(tmp, f"cap_{idx:02d}.png")
    img.save(p)
    return p


def make_scrim():
    """Transparent-to-dark vertical gradient so captions stay legible on bright frames."""
    import numpy as np
    y = np.linspace(0, 1, H)[:, None]
    a = np.clip((y - 0.52) / 0.38, 0, 1) ** 1.6 * 0.78
    arr = np.zeros((H, W, 4), dtype=np.uint8)
    arr[..., 0], arr[..., 1], arr[..., 2] = 4, 8, 18
    arr[..., 3] = (np.repeat(a, W, axis=1) * 255).astype(np.uint8)
    p = os.path.join(tmp, "scrim.png")
    Image.fromarray(arr, "RGBA").save(p)
    return p


if spec.get("footer"):
    spec["captions"] = spec["captions"] + [{"t0": 0.0, "t1": spec["duration"], "tag": None, "footer": spec["footer"], "lines": []}]
caps = spec["captions"]
paths = [render_caption(c, i) for i, c in enumerate(caps)]
scrim = make_scrim() if spec.get("scrim", True) else None

frames = os.path.join(spec["frames_dir"], "frame_%04d.png")
dur = spec["duration"]
cmd = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-framerate", str(FPS), "-i", frames]
for p in paths + ([scrim] if scrim else []):
    cmd += ["-loop", "1", "-framerate", str(FPS), "-t", f"{dur:.3f}", "-i", p]
n_img = 1 + len(paths) + (1 if scrim else 0)
audio_inputs = []
if spec.get("music"):
    cmd += ["-i", spec["music"]]
    audio_inputs.append(("music", n_img))
    n_img += 1
for v in spec.get("voice", []):
    cmd += ["-i", v["src"]]
    audio_inputs.append(("voice", n_img, v))
    n_img += 1

fc = []
dn = spec.get("denoise", "hqdn3d=2.5:2.5:5:5")
fc.append(f"[0:v]{dn}[base]" if dn else "[0:v]null[base]")
prev = "base"
if scrim:
    fc.append(f"[base][{1 + len(paths)}:v]overlay=0:0[sc]")
    prev = "sc"
for i, c in enumerate(caps):
    k = i + 1
    f_in, f_out = 0.25, 0.25
    fc.append(f"[{k}:v]format=rgba,fade=t=in:st={c['t0']:.3f}:d={f_in}:alpha=1,"
              f"fade=t=out:st={c['t1'] - f_out:.3f}:d={f_out}:alpha=1[c{i}]")
    fc.append(f"[{prev}][c{i}]overlay=0:0:enable='between(t,{c['t0']:.3f},{c['t1']:.3f})'[v{i}]")
    prev = f"v{i}"
fc.append(f"[{prev}]format=yuv420p[vout]")

alabels = []
for a in audio_inputs:
    if a[0] == "music":
        g = spec.get("music_gain_db", -20)
        fc.append(f"[{a[1]}:a]atrim=0:{dur:.3f},asetpts=PTS-STARTPTS,volume={g}dB,aformat=channel_layouts=stereo,"
                  f"afade=t=out:st={dur - 2:.3f}:d=2[am]")
        alabels.append("[am]")
    else:
        v = a[2]
        g = spec.get("voice_gain_db", 0)
        delay = int(v["at"] * 1000)
        fc.append(f"[{a[1]}:a]atrim={v['start_in']}:{v['end_in']},asetpts=PTS-STARTPTS,volume={g}dB,"
                  f"aformat=channel_layouts=stereo,adelay={delay}|{delay}[av{a[1]}]")
        alabels.append(f"[av{a[1]}]")
if alabels:
    fc.append("".join(alabels) + f"amix=inputs={len(alabels)}:normalize=0,alimiter=limit=0.8[aout]")

cmd += ["-filter_complex", ";".join(fc), "-map", "[vout]"]
if alabels:
    cmd += ["-map", "[aout]", "-c:a", "aac", "-b:a", "192k"]
cmd += ["-t", f"{dur:.3f}", "-r", str(FPS), "-c:v", "libx264", "-preset", "medium", "-crf", "17",
        "-pix_fmt", "yuv420p", "-movflags", "+faststart",
        "-metadata", f"title={spec.get('title', '')}", "-metadata", f"comment={spec.get('comment', '')}",
        spec["out"]]
print(" ".join(cmd[:6]), "...", flush=True)
subprocess.run(cmd, check=True)
print("wrote", spec["out"])
