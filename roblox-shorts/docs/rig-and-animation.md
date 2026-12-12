# Rig & animation reference

Everything is Three.js rendered headless in Playwright Chromium (SwiftShader). Code lives in `art3d/`; run `npm install` there once (`node_modules` is gitignored).

## Files
- `rig.js` — `makeCharacter(spec)` / `makeRey()`; expressions, hair "locks", face canvas texture, `parts` (`torso, legL, legR, armL, armR, head, headPivot, face, hair`), `setExpression(name, blink)`.
- `civilians.js` — `CIVILIANS` archetype builders on the same rig.
- `sheet.js` / `render.js` — still sheets: `node render.js cast|turnaround|expressions [out.png]`.
- `motion.js` — procedural clips (pure functions of time -> flat pose), blending, integrated walk/run phase + scenery distance.
- `anim.html/js`, `render_anim.js` — frame renderer. `node render_anim.js <frameDir> <w> <h> <fps> [workers=4] [start] [end]`, then `ffmpeg -framerate 30 -i f_%05d.jpg -c:v libx264 -pix_fmt yuv420p -crf 17 out.mp4`. 804 frames at 720×1280 take ~2 min with 4 workers.

## Rig facts
- R6 proportions: torso 2×2×1, limbs 1×2×1, head ~1.2. **No elbows or knees.**
- Characters face +z. Limb pivot `rotation.x = +θ` swings the bottom backward; negative swings forward/up. `rotation.z` positive moves the bottom toward +x. Relaxed: armR z=+.1, armL z=−.1.
- **Arms pivot at the torso's shoulder corner (x=±.98, y=3.9), not the arm centre**, so they never detach. Props added to `parts.armX` are redirected to an inner group, so old local coordinates still work.
- Head turns/nods use `parts.headPivot` (head, face, hair, earbud follow). Root uses Euler order `'YXZ'`; lean forward = +x.
- Walk: keep the stance foot planted, `y = -2(1-cos θ)`. Facing +x for side-view walk/run: `ry = π/2`.
- Materials: base colour white when a map is set (texture carries colour). Glass/lens uses `depthWrite:false`. VSM shadows.

## Motion clips (`CLIPS` in motion.js)
idle, walk (1 Hz), run (ramps to ~2.1 Hz, lean, hops, brake), wave, jump + 360° spin (squash/stretch), double-take, laugh, shrug ("Okay… so this is happening"), idle. Segments crossfade over 0.3 s; expression switches at the midpoint; blink every ~3.1 s. Add a clip by pushing `{name, sub, dur, fn(t, phase)}` returning `P({...})`.

## Known gaps / next
Elbows/knees, hands that grip props, mouth lip-sync, civilians in animation scenes, sets and props, camera moves, final 1080×1920 render, audio.

## Towns (`art3d/town.js`)
`buildTown(themeKey, seed)` returns `{root, background, fog, sun}`. Same street plan every time (main street along X, a cross street at x=22, shops/cafe/houses/school/mansion/park, lamps, trees, cars, welcome arch); each **episode picks a theme + seed** so the town looks different. Themes: `maple` (Maple Crossing, sunny), `seaside` (Pastel Bay), `autumn` (Amber Hollow, golden hour), `night` (Neon Hollow, lit windows + lamp glow). Add a theme by adding an entry to `THEMES` (sky, fog, sun, palettes, `windows` glow, optional `water`).
Stills: `node render_town.js <theme> <street|aerial|hero|corner|vertical> out.png [w h]` (`hero`/`vertical` include Rey + civilians for scale). Renders in `art/town/`. Scale: a character is ~5 units tall, a floor is 7. Next: more building kinds, interior sets, moving cars/NPC crowds, camera paths for animation shots.
