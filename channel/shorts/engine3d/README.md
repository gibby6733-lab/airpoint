# 3D engine: 2D characters in 3D sets

The standard look for The Building (from Dec 2026): our 2D characters (thick ink, bean heads, lip sync) stand as
billboards inside three.js sets, with real camera moves (cranes, orbits, whip-pans, push-ins).

## Setup (fresh container)
```
mkdir -p $SCRATCH/three && cd $SCRATCH/three && npm i three@0.170.0
export THREE_DIR=$SCRATCH/three/node_modules/three/build
```
Playwright + Chromium are pre-installed (run with `NODE_PATH=$(npm root -g)`). Canvas comes from the stickman skill.

## Render
```
cd channel/shorts/engine3d
NODE_PATH=$(npm root -g) node render3d.cjs <n> <voice.mp3> <outdir> --stills=0.3,5,10   # test frames first
NODE_PATH=$(npm root -g) node render3d.cjs <n> <voice.mp3> <outdir>                     # full (~0.7 s/frame, ~10 min)
```
Output: `<outdir>/ep<n>-3d-<slug>.mp4` with voices, comedy bed, sfx, captions, VS ending and loop.

## Files
- `page.html` the sets: hallway (3A Dave's door on a hinge with his flat behind it, 3B pounded by zombies,
  3C, 3D, ceiling lights) and apartment 3B at x≈40 (rain window, TV, lamp, couch, barricaded door).
  `window.frame(t, state)` takes camera, characters, door angle, shakes, danger light; returns screen points.
- `render3d.cjs` timing, sprites, camera paths (`path3` keys, `orbit`), handheld noise, kicks, zooms, freezes,
  mood, captions, speaker tags at projected head positions, audio mix.
- `episodes/<n>.cjs` the shot list for one episode (copy `103.cjs`). Each shot: `at` (sentence), `cam(T)`,
  `chars(T)` (name → {x, z, draw, key?}), `state(T)`, optional `mood`, `hit`, `kick`, `blur`, `sfx`, `post`, `flat`.

## Framing rules (portrait 9:16 is narrow!)
Adults are ~1.75 m, heads at ~1.4 m. Horizontal view is only ~30° at fov 50, so keep the subject within
~12° of the look direction. Medium shot: 2-3 m away, fov 40-46. Close-up: ~1.8 m, fov 40. Never put the
camera behind an open door or inside a character. Always render `--stills` for every shot and look at them.
