# V8 — The Art of Motion: production status

## Environment (verified)
Ubuntu, 4 cores, 15 GiB RAM, Node 22.23, Python 3.13, FFmpeg 6.1.1, Playwright 1.63 + Chromium.
WebGL2 via ANGLE/SwiftShader (no GPU). NumPy present; SciPy not installed (audio will use NumPy only).

## Render benchmark (1080x1920, shadows on, MeshPhysicalMaterial, forced readback)
| triangles | ms/frame |
|-----------|----------|
| 246k      | ~390     |
| 946k      | ~935     |
| 4.36M     | ~1870    |
Plan: parallel Playwright workers (4), budget <= ~2M triangles visible per frame, instancing for fasteners/chain links.

## Engineering validation (`npm run validate`)
- Displacement 4.9990 L (92 x 94 x 8). Rod length constant to 1e-13 mm. Stroke 94.000 mm on all 8 cylinders.
- **Brief's firing order A1-B1-B3-A2-B2-A3-A4-B4 is invalid** for crank pins [0,90,270,180] with 45-degree banks
  (A1 TDC 45 deg, B1 TDC 315 deg: 270 deg apart, not 90).
- Valid even-fire order adopted: **A1-B4-A4-B1-B3-A3-B2-A2** (90-degree spacing, banks alternate where possible).
- Convention: phi about +Z, CCW viewed from front, pin direction (-sin t, cos t); TDC angles
  A1/B3 45, B4/A3 135, A4/B2 225, B1/A2 315.

## Not done yet
Geometry generators, materials, studio/lighting, camera system, 10-scene timeline, audio, render + encode.
Brief was received only through the start of Scene 03; Scenes 03 (remainder)-10 and the sound spec are needed.

## Delivered (build 1)
`out/V8_The_Art_of_Motion.mp4` (git-ignored, 87 MB): H.264 High, yuv420p, 1080x1920, 30 fps CFR, 1800 frames, 60.000 s,
AAC stereo 48 kHz ~256 kbps, Rec.709 tagged. Rebuild: `node tools/render.mjs 4 && python3 audio/synth.py && tools/encode.sh`
(first `node tools/export-schedule.mjs`). Full render took ~17 min on 4 cores / SwiftShader.

Brief gave Scenes 1-3 only; Scenes 4-10 were designed from the brief's own cues:
4 cam/valve macro, 5 piston/crank cutaway, 6 timing drive, 7 combustion, 8 exploded, 9 reassembly, 10 final run.

### Known gaps vs. the brief
- No depth of field and no screen-space ambient occlusion (contact occlusion is a baked radial blob + shadow map).
- Intake/exhaust ports are not modelled inside the head; manifold/header flanges mate to the head faces only.
- Valve-to-piston clearance solved with a 7 mm pent-roof chamber recess (documented deviation), min clearance 2.28 mm.
- Cam lobe timing is calibrated at 0.5 mm lift to the specified valve events; flat followers.
- Firing order A1-B4-A4-B1-B3-A3-B2-A2 (brief's order failed validation).
- Scene 1/10 engine fills ~70% of frame width, below the 82-88% target.
- Audio is synthesised (NumPy), not yet reviewed by ear.

## Build 2 — depth of field + ambient occlusion
- `src/post.js`: custom SSAO (16-tap hemisphere, depth-aware blur) and physical thin-lens DoF (48-tap gather, 7 px max CoC), then tone mapping. Custom because stock GTAO/Bokeh passes ignore the cutaway clipping planes.
- f-stops per scene in `timeline.js` `fStopAt` (hero ~f/6.3, macro f/5.6, exploded f/9); focus distance = camera orbit distance.
- Floor shadow catcher no longer writes depth (otherwise AO darkened it and left a visible edge).
- Framing: Scenes 1 and 10 retuned (frac 1.04), engine ~86% of frame width; only frames 0-270 and 1440-1799 re-rendered.
- Known: backdrop is ~4% darker than build 1 (now tone-mapped). Previous cut kept as `out/V8_build1_no_post.mp4`.
- Re-rendered 1800 frames (~29 min on 4 workers); ffprobe: H.264 yuv420p 1080x1920 30 fps, 1800 frames, 60.000 s, AAC 48 kHz stereo.
