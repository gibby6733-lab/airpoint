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
