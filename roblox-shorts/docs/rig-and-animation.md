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
`buildTown(themeKey, seed, { editable })` returns `{root, background, fog, sun, fitSun, ferris, xs, zs, ext, sig, blocks, buildings, info, lights, obst, makeCar, editable}`. A **full town**: 5×5 streets (about 520×420 units, 16 blocks) with named streets, crosswalks, traffic lights at the 9 central intersections, stop signs elsewhere, sidewalks, parked cars, street lamps, hydrants, bins, bus stops, trees, plus a lake, forest, hills, water tower, welcome arch.
**Sidewalks are 9 wide (was 5); each pedestrian ring side picks its own inset to stay clear of lamps/trees/benches (`T.obst`), and `qa_town.js` checks it (a few park/yard trees still graze within ~2 units on some seeds). Roads are 26 wide (v3.1: widened from 18, block sizes unchanged), lanes at ±4.2, traffic about half as dense, parked cars spaced ≥15.** **Layout varies per seed** (v3): street spacing, which block is the park / civic / school / downtown / hospital / mall / church / gas+restaurant / houses, the lake side (W/E/N/S, with a dock), the water-tower side, and the arch all change. `T.info` gives `{lakeSide, mainZ, park, civic, school, hospital, mall, church, gas, down[], res[]}` so shots can be placed by district instead of by coordinates (`town_view.js` does this).
Detail: procedural brick/siding/stucco textures, shingle roofs with dormers, chimneys, shutters, flower boxes, balconies, awnings, signage, shop goods in windows, rooftop clutter, lit windows at night.
**Baking:** default (`frozen`) merges everything by material for speed (about 650 meshes, 1.5 s build). With `{editable:true}` every building stays a separate group: `T.buildings[i] = {id, kind, group, x, z, face, box}`, so you can `group.position`, `.rotation`, `.visible = false`, or swap one. Roads, trees and small props are always baked. `kind` is e.g. `shop:BAKERY`, `house`, `townhall`.
**Motion** (`town_sim.js`): `createSim(T, scene, {seed, center, radius, cars, peds})` returns `advance(t)` which is deterministic (fixed 1/30 s steps from t=0; going backwards resets), so frames can render in parallel. Traffic: right-hand lanes, IDM car-following, stops at red/yellow at the signalised intersections, wraps at the ends. Lights: real 25 s cycle (E-W green 0-9 s, yellow 9-11, N-S green 12.5-21.5 with all-red gaps) driving the lamp materials. Pedestrians walk block perimeters (never cross roads) with a walk cycle, some stand idle. Ferris wheel turns and gondolas stay level.
**Flythrough video:** `PAGE=town_anim.html QS='theme=maple&seed=7&dur=12' node render_anim.js <outDir> 720 1280 24 4` then ffmpeg (`-framerate 24 -i f_%05d.jpg -c:v libx264 -pix_fmt yuv420p -crf 18`). About 3 min for 288 frames at 720×1280 on 4 CPUs. Camera path: high arc, swoop to Main St, glide along it above traffic.
**Interiors** (`town_interiors.js`): `buildInterior(kind, theme, seed)` for `cafe`, `bakery`, `living`, `classroom`, `hospital` returns `{root, camera, spots:{rey, civ[]}, background, exposure}`. These are **film sets**: open-front rooms with a window backdrop, furniture, lighting, and marked spots for Rey and civilians. They are NOT connected to town buildings (you cannot walk from the street into the cafe); `INTERIOR_FOR` maps a building kind to a suitable set. Stills: `PAGE=interior.html node render_town.js <theme> <kind> out.png [w h seed]`.
Stills: `node render_town.js <theme> <view> out.png [w h seed extra]`, views `aerial street downtown park house civic school hospital mall church gas corner corner2 edge hero vertical`; `hero`/`vertical` pick a sidewalk spot for Rey with a small depth-probe so no pole/awning/tree is in front of the lens. `extra` takes `&editable=1&hide=<kind prefix>`.
**QA:** `node qa_town.js <seeds> <themes>` builds each town in the browser and checks: no exceptions, no NaN geometry, no building footprints overlapping each other, no building more than ~4 units into a road (front steps/awnings may overhang the curb a little), an editable building can be moved and hidden, sim is deterministic (two paths to t=40 agree), no cars overlapping in a lane. Passed for maple seeds 1-8 and seaside/autumn/night seeds 21-23. Run it after any change to town.js / town_build.js.
Files: `town_themes.js` (palettes; add a theme = a new entry), `town_kit.js` (materials/textures/helpers), `town_build.js` (building constructors), `town.js` (layout, props, outskirts, bake), `town_sim.js`, `town_view.js`, `town_anim.js`, `town_interiors.js`, `interior_view.js`.
Known limits: the QA checks geometry, not looks; views were eyeballed on seeds 3, 5, 7, 8 and 11 but not every angle of every seed. Cars/buses repeat a small set of models and many are yellow. The sim spawns cars only within its radius, so a camera that leaves it sees empty roads. Pedestrians only walk sidewalks (no crossing, no entering buildings). Interiors are not lit from their windows. Rey in `hero` shots stands still (the walk/wave clips from `motion.js` are not wired into town shots yet).

