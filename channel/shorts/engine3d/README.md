# 3D engine (2D characters in a 3D set)

Setup once: `mkdir -p /tmp/three && cd /tmp/three && npm init -y && npm i three@0.170.0`

Run: `node poc.cjs /tmp/three/node_modules/three/build out.mp4 6`

Renders with Playwright Chromium (software WebGL, ~0.65 s per 1080x1920 frame). Characters are drawn each frame by `../engine/core.cjs` (thick ink) and placed as camera-facing billboards; the set is real 3D (toon shading, inked edges, point lights, shadows, fog).
