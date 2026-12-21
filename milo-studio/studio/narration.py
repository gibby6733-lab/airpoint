"""Narration: ElevenLabs TTS (approval-gated), cached per line, with a clearly-labelled scratch fallback.

Paid API calls only happen when an API key + voice id exist AND the user approved (approve_paid=True,
ELEVENLABS_APPROVED=1 or the dashboard checkbox). Otherwise a SCRATCH narration (silence timed from text) is produced
so the rest of the pipeline can run; it is flagged `scratch: true` everywhere.
"""
from __future__ import annotations
import base64, hashlib, json, re, subprocess
from pathlib import Path
import httpx
from . import config, media
from .models import NarrationScript

SR = 48000

def words_of(text: str) -> list[str]:
    return re.findall(r"\S+", text)

def estimate_duration(text: str) -> float:
    """~2.9 words/s plus punctuation pauses; used for scratch timing."""
    w = len(words_of(text))
    pauses = 0.18 * text.count(",") + 0.35 * (text.count("...") + text.count("…")) + 0.22 * len(re.findall(r"[.!?](?!\.)", text))
    return round(w / 2.9 + pauses + 0.1, 3)

def _estimate_words(text: str, dur: float) -> list[dict]:
    ws = words_of(text)
    weights = [len(re.sub(r"\W", "", w)) + 2 + (3 if re.search(r"[,.!?…]$", w) else 0) for w in ws]
    tot, t, out = sum(weights), 0.0, []
    for w, wt in zip(ws, weights):
        d = dur * wt / tot
        out.append({"w": w, "start": round(t, 3), "end": round(t + d, 3)}); t += d
    return out

def _alignment_to_words(text: str, al: dict) -> list[dict]:
    chars, st, en = al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]
    out, cur, s, e = [], "", None, None
    for ch, a, b in zip(chars, st, en):
        if ch.isspace():
            if cur: out.append({"w": cur, "start": round(s, 3), "end": round(e, 3)}); cur = ""
            continue
        if not cur: s = a
        cur += ch; e = b
    if cur: out.append({"w": cur, "start": round(s, 3), "end": round(e, 3)})
    return out

def paid_allowed(approve_paid: bool) -> bool:
    return bool(approve_paid or config.env("ELEVENLABS_APPROVED") == "1")

def has_credentials(script: NarrationScript) -> bool:
    return bool(config.env("ELEVENLABS_API_KEY") and (script.voice.voice_id or config.env("ELEVENLABS_VOICE_ID")))

def _tts_line(script: NarrationScript, i: int, cache: Path, log) -> dict:
    v, line = script.voice, script.lines[i]
    voice_id = v.voice_id or config.env("ELEVENLABS_VOICE_ID")
    model = config.env("ELEVENLABS_MODEL") or v.model_id
    key = hashlib.sha256(json.dumps([line.text, voice_id, model, v.stability, v.similarity_boost, v.style, v.speed]).encode()).hexdigest()[:24]
    mp3, meta = cache / f"{key}.mp3", cache / f"{key}.json"
    if mp3.exists() and meta.exists():
        log(f"  {line.id}: cached"); return json.loads(meta.read_text())
    body = {"text": line.text, "model_id": model,
            "voice_settings": {"stability": v.stability, "similarity_boost": v.similarity_boost, "style": v.style, "speed": v.speed, "use_speaker_boost": True}}
    if i > 0: body["previous_text"] = script.lines[i - 1].text
    if i + 1 < len(script.lines): body["next_text"] = script.lines[i + 1].text
    r = httpx.post(f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}/with-timestamps",
                   params={"output_format": "mp3_44100_128"}, headers={"xi-api-key": config.env("ELEVENLABS_API_KEY")}, json=body, timeout=120)
    if r.status_code != 200:
        raise RuntimeError(f"ElevenLabs error {r.status_code}: {r.text[:300]}")
    j = r.json()
    mp3.write_bytes(base64.b64decode(j["audio_base64"]))
    dur = media.duration(mp3)
    words = _alignment_to_words(line.text, j["alignment"]) if j.get("alignment") else _estimate_words(line.text, dur)
    meta.write_text(json.dumps({"duration": dur, "words": words})); log(f"  {line.id}: synthesized {dur:.2f}s")
    return json.loads(meta.read_text())

def synthesize(script: NarrationScript, out_dir: Path, approve_paid: bool = False, log=print) -> dict:
    """Build narration.wav/.mp3 + narration.timeline.json. Returns the timeline dict."""
    out_dir.mkdir(parents=True, exist_ok=True)
    cache = config.CACHE / "tts"; cache.mkdir(parents=True, exist_ok=True)
    provider, scratch = "scratch-silence", True
    use_paid = paid_allowed(approve_paid) and has_credentials(script)
    if paid_allowed(approve_paid) and not has_credentials(script):
        log("! ElevenLabs approved but ELEVENLABS_API_KEY / voice id missing -> scratch narration")
    elif not paid_allowed(approve_paid):
        log("! Paid ElevenLabs calls NOT approved -> scratch (silent, text-timed) narration")
    parts, lines, t = [], [], 0.0
    ff = media.ffmpeg_bin()
    for i, ln in enumerate(script.lines):
        seg = out_dir / f"_seg_{ln.id}.wav"
        if use_paid:
            m = _tts_line(script, i, cache, log)
            src = [k for k in cache.glob("*.mp3") if k.stem == next(iter([p.stem for p in cache.glob('*.json') if json.loads(p.read_text()) == m]), "")]
            mp3 = src[0]
            media.run([ff, "-y", "-v", "error", "-i", str(mp3), "-ar", str(SR), "-ac", "1", str(seg)])
            dur, words = m["duration"], m["words"]; provider, scratch = "elevenlabs", False
        else:
            dur = estimate_duration(ln.text) / max(script.voice.speed, 0.5)
            media.run([ff, "-y", "-v", "error", "-f", "lavfi", "-i", f"anullsrc=r={SR}:cl=mono", "-t", f"{dur:.3f}", str(seg)])
            words = _estimate_words(ln.text, dur)
        lines.append({"id": ln.id, "scene": ln.scene, "text": ln.text, "start": round(t, 3), "end": round(t + dur, 3),
                      "words": [{**w, "start": round(w["start"] + t, 3), "end": round(w["end"] + t, 3)} for w in words]})
        parts.append(seg)
        t += dur
        if ln.pause_after > 0 and i + 1 < len(script.lines):
            gap = out_dir / f"_gap_{ln.id}.wav"
            media.run([ff, "-y", "-v", "error", "-f", "lavfi", "-i", f"anullsrc=r={SR}:cl=mono", "-t", f"{ln.pause_after:.3f}", str(gap)])
            parts.append(gap); t += ln.pause_after
    lst = out_dir / "_concat.txt"
    lst.write_text("".join(f"file '{p.resolve()}'\n" for p in parts))
    media.run([ff, "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", str(lst), "-ar", str(SR), "-ac", "1", str(out_dir / "narration.wav")])
    media.run([ff, "-y", "-v", "error", "-i", str(out_dir / "narration.wav"), "-b:a", "192k", str(out_dir / "narration.mp3")])
    for p in parts + [lst]: p.unlink(missing_ok=True)
    tl = {"provider": provider, "scratch": scratch, "total": round(t, 3), "lines": lines}
    (out_dir / "narration.timeline.json").write_text(json.dumps(tl, indent=1))
    return tl
