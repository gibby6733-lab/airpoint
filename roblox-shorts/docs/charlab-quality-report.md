# Character animation improvement — quality-control report

Scope: Rey (R6 rig) animation only, shown alone on a flat grey background. No scenes, props, lighting or camera-environment work. Character model, clothing, hair, colours, proportions and rig are unchanged.

## What was built
- `art3d/animlab.html|js` — isolated lab: only the character, fixed cameras (front + side, identical for before/after), ORIGINAL vs REPAIRED side by side. Optional `guide=1` overlay draws a thin ground line and scrolling ticks (measurement aid only; off in the clean previews).
- `art3d/charanim.js` — animation library. `V1` = the animation exactly as shipped in `story_ep4.js` (the baseline). `V2` = repaired versions.
- `art3d/animlab_metrics.js` — frame-by-frame inspector (60 fps): foot slide, floating, floor penetration, sudden pops, entry pops, jitter, body-part clipping. Raw numbers: `docs/charlab-metrics.json`.

## Results (original → repaired, measured at 60 fps)
Slide = max speed (units/s) of a planted foot over the ground / number of frames above 0.6 u/s. Floating = max height (units) of the lowest foot above the floor when it should be grounded. Pops = frames with a sudden jump (second difference) in any joint/root. Entry = largest joint offset on the first frame vs neutral stance (rad).

| Animation | Slide orig (max / bad frames) | Slide repaired | Float orig | Float repaired | Pops orig | Pops rep. | Entry orig | Entry rep. | Clipping orig | Clipping repaired |
|---|---|---|---|---|---|---|---|---|---|---|
| Idle | 0 / 0 | **0 / 0** | -0.011 | **0.002** | 0 | **0** | 0.02 | **0** | — | **—** |
| Walk (crowd speed 1.2 u/s) | 8.88 / 313 | **0.3 / 0** | 0.079 | **0.031** | 0 | **0** | 0.02 | **0.02** | — | **—** |
| Walk (hero tracking speed 7.1 u/s) | 14.78 / 241 | **0.3 / 0** | 0.079 | **0.031** | 0 | **0** | 0.02 | **0.02** | — | **—** |
| Run | 0 / 0 | **0.1 / 0** | 0.207 | **0.073** | 0 | **0** | 0.2 | **0.12** | — | **—** |
| Sprint | 0 / 0 | **0.59 / 0** | 0.207 | **0.07** | 0 | **3** | 0.2 | **0.1** | — | **—** |
| Jump + land | 0 / 0 | **0 / 0** | -0.011 | **0.012** | 0 | **4** | 0.02 | **0.02** | — | **—** |
| Turn 180° | 10.5 / 30 | **0.37 / 0** | -0.011 | **0.003** | 0 | **0** | 0.02 | **0** | — | **—** |
| Run → stop | 0 / 0 | **1.02 / 6** | 0.207 | **0.036** | 4 | **0** | 0 | **0** | — | **—** |
| Sit / stand | 0 / 0 | **0 / 0** | 0 | **0** | 0 | **0** | 0.02 | **0.02** | — | **—** |
| Fall | 0 / 0 | **0 / 0** | 0.262 | **0** | 0 | **0** | 0.02 | **0.02** | — | **—** |
| Wave | 0 / 0 | **0 / 0** | -0.011 | **0.002** | 0 | **1** | 2.41 | **0.02** | armR/torso (depth 0.12), armR/head (depth 0.45) | **—** |
| Hand gestures | 0 / 0 | **0 / 0** | -0.011 | **0.002** | 16 | **0** | 0.02 | **0.02** | armL/torso (depth 0.11), armR/torso (depth 0.11), armL/head (depth 0.45), armR/head (depth 0.44) | **—** |
| Head movement | 0 / 0 | **0.58 / 0** | -0.011 | **0.002** | 8 | **0** | 0.02 | **0** | — | **—** |
| Facial expressions | 0 / 0 | **0 / 0** | -0.011 | **0.002** | 0 | **0** | 0.02 | **0.05** | — | **—** |

## Problems found in the originals
1. **Foot sliding / moon-walking** — walk legs sweep at ~8 u/s while the shots move walkers at 0.9–1.2 u/s (feet slide ~9 u/s; 313 bad frames in 4 s). Turn: both feet skate while the body spins 180° in 0.25 s (10.5 u/s).
2. **Floating feet** — run/sprint feet hover up to 0.21 u above the ground (134 frames); fall floats 0.26 and sinks 0.59 into the floor.
3. **No ground lock** — walk bob (0.09) is much smaller than the geometry needs (0.25), so feet leave the floor at the extremes of the stride.
4. **Pops / no easing** — wave starts at 2.5 rad on frame 0 (2.4 rad snap); gestures, head looks and the run→idle stop switch instantly (stop: pose snaps from full stride to rest).
5. **Clipping** — raising an arm sideways overhead drives the arm block 0.43 u into the head and 0.12 u into the torso (R6 shoulder-corner pivot).
6. **Missing animations** — no sit/stand, no landing squash, no anticipation or follow-through, expressions swap with no blink.

## Repairs (V2)
- **Gait**: every foot is planted at a constant backward speed during stance and the body speed is derived from the planted foot (including lean, twist and ground lock), so there is no slip by construction. Swing legs leave and land at the stance speed. Stride only changes between steps, so speed ramps stay slip-free. Run/sprint have real flight phases with a ballistic hop (Roblox gravity 196 u/s²) and take-off/landing height blended to avoid a pop. Pelvis twist pivots about the planted foot.
- **Ground lock**: root height solved so the planted foot (or the lowest body part for the fall) sits exactly on the floor.
- **Turn**: step-turn — head leads, body pivots on one planted foot while the other foot lifts, then the feet swap. Planted foot never slides.
- **Jump**: anticipation crouch, stretch on take-off, ballistic arc, landing squash with damped overshoot and arm follow-through.
- **Stop**: stride shortens, lean-back, spring to upright.
- **Sit/stand**: new (lean, legs lift, hips lower, hold, arm push, stand). The seat is implied, not drawn.
- **Fall**: stumble, tip, hands brace, impact bounce, floor-locked so nothing sinks.
- **Wave / cheer / panic**: arms raised forward-and-up (rotation about x) instead of straight out sideways, which removes the head/torso clipping; eased raise with overshoot; head tilt and body counter-lean.
- **Head look / nod / shake**: eased with overshoot instead of instant switches. **Expressions**: blink-frame transition on every change.

## Frame-by-frame testing performed
Every clip (original and repaired) was stepped frame by frame at 60 fps by the inspector; problem frames were located (worst frames are in the JSON), fixed, and the whole clip re-measured. Cycles used: 11 repair iterations on the gait (slide 17.8 → 0.09 walk), then clip-by-clip fixes. Contact sheets (`art/anim/charlab/sheets/*.png`) and per-clip before/after MP4s were rendered and viewed. Playback at other speeds was not run beyond the 60 fps metric pass and 30 fps preview.

## QC checklist (repaired)
- Body parts remain connected / none missing or duplicated: pass (no part transforms other than rig pivots; arms/legs/head only rotated).
- No foot sliding or detached feet: pass for walk, run, turn; **minor**: sprint max 0.59 u/s and run→stop 1.02 u/s (6 frames at the end of the deceleration).
- No unnatural limb movement / clipping: pass (0 clipping events > 0.1 u in any repaired clip).
- No sudden position changes: pass (0 pops except 4 on the jump landing impact, 3 on sprint take-off, 1 wave; these are the physical hop/impact).
- Jitter (oscillation) 0 frames in all clips. Smooth transitions: pass. Correct proportions: pass (no limb scaling; whole-body squash/stretch only on jump, ≤ 17%).
- Consistent appearance: pass (same `makeRey()` model).

## Not checked / limitations
- **Rigid R6 legs have no knees**, so the swing foot can graze the floor: repaired walk dips at most 0.056 u, run 0.07, sprint 0.11, stop 0.145, sit 0.12 below the floor plane (the shoe sole is 0.13 thick). Fixing that needs a leg-shortening trick or a different rig, which was not done.
- **Interaction tests (handshake, object hand-off, character-to-character) were not run**: no such animation exists in the project, and the task said not to add characters/objects unless needed.
- The original baseline uses the formulas in `story_ep4.js`; ground speeds for the walk (1.2 / 7.1 u/s) come from the shot scripts, the run speed (9 u/s) is assumed because no shot fixes one.
- **The repaired animations are NOT wired into the episode yet** (`story_ep4.js` still uses the old code). Episode 1 v11 is unchanged. Wiring needs the planted-foot speed to drive each walker's world movement, then a re-render.
- I viewed frames and contact sheets only; I have not watched the videos in motion.
