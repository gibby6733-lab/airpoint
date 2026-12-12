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

## Towns (`art3d/town*.js`)
`buildTown(themeKey, seed)` returns `{root, background, fog, sun, fitSun, ferris, blocks}`. v2 is a **full town**: 5 avenues × 5 streets (about 520×420 units, 16 blocks) with named streets, intersections (crosswalks, traffic lights, stop signs, street-name signs, manholes), sidewalks, parked and moving cars, street lamps, hydrants, bins, bus stops, trees.
Districts (`ZONES` in town.js): `res` (houses with yards, fences, mailboxes, garages/driveways, backyards with pools/trampolines/sheds), `down` (shops, cafe, diner, apartments, bank, cinema, hotel + parking lot behind), `civic` (town hall with clock tower, library, fire station, police station, statue plaza), `school` (school, track and field, playground, bus), `park` (pond, fountain, working **Ferris wheel**, bandstand, playground, hot-dog cart), `hospital`, `mall` (supermarket + parking), `church` (+ graveyard), `gasres` (gas station, diner). Outskirts: lake with dock and boat, forest, hills, water tower, welcome arch.
Detail: procedural brick/siding/stucco textures, shingle roofs with dormers, chimneys, shutters, flower boxes, balconies, awnings, signage, shop goods in windows, rooftop clutter, lit windows at night.
Files: `town_themes.js` (palettes: `maple`, `seaside`, `autumn`, `night`; add a theme = a new entry), `town_kit.js` (materials/textures/helpers), `town_build.js` (building constructors), `town.js` (layout, props, outskirts, `bake()` which merges thousands of meshes by material, `populate()` which scatters civilians on sidewalks, `fitSun()` which fits the shadow map to the shot).
Stills: `node render_town.js <theme> <aerial|street|downtown|park|house|civic|corner|hero|vertical> out.png [w h]` (`hero`/`vertical` include Rey + civilians). Renders in `art/town/`. Build takes about 1.5 s plus about 3 s render.
Because the town is baked, scene objects are not individually movable; the Ferris wheel (`town.ferris`) and anything added after `buildTown` (civilians, Rey, vehicles) are. Next: moving traffic and crowds, interiors, camera paths for video, per-seed layout variation (zones are fixed today; seed changes lots, colours, props).
