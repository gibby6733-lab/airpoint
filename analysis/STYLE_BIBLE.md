# STYLE BIBLE: Inside the V8 Engine

Status: Phase 1 draft, awaiting approval. Governs every later phase.

## Look: premium minimalist
- One engine, one backdrop, one accent. No clutter, no text, no logos, no watermarks.
- Backdrop: seamless graphite gradient (about 6-12% luminance), floor with a soft
  reflective falloff. Never pure black, never pure white (avoid the "overly dark scene" failure).
- Restraint: only parts that explain the mechanism are visible. No decorative fasteners
  unless they unscrew in the exploded view.

## Materials (physically based, all procedural)
| Part group | Material |
| --- | --- |
| Block, heads, pan, covers | Brushed aluminium: metallic 1.0, roughness 0.30-0.38, anisotropic brushing along machining direction |
| Crankshaft, camshaft, pins, valves, pushrods | Polished steel: roughness 0.08-0.15, fine procedural scratches |
| Pistons | Machined aluminium, darker skirt coating, ring grooves modelled |
| Bearings and bushings | Warm bronze, the single accent colour |
| Springs, bolts | Satin steel / blackened steel |
| Gaskets (if shown) | Matte dark grey, non-metallic |
No plastic look: every surface needs a roughness variation map and chamfered edges that catch highlights.
Procedural textures only (no downloaded images).

## Lighting
- Large soft area lights as studio softboxes: key (warm, ~4800 K) upper front-left, cool rim (~7500 K)
  from behind, low fill. No external HDRI download; reflections come from the studio setup itself, so
  large strip lights must exist in the scene to give metal something to reflect.
- Lighting rig is fixed across the film and only dims or brightens at the ending.
- Exposure kept so mid-greys stay readable. Highlights compress gently, no blown white areas.

## Camera language
- Vertical 1080 x 1920 (9:16). Physical lens 35-85 mm, f/2.8-f/5.6 depth of field with focus pulls between
  parts. Sensor and focal length are recorded per shot.
- Smooth eased moves with continuous velocity. No shake, no whip pans, no Dutch angles.
- Camera travels through real 3D space between layers (parallax), never through solid parts.
- Minimum camera clearance to any surface is enforced and reported for all 1800 frames.

## Motion
- One deterministic master clock drives everything (frame n -> t = n/30 s).
- Exploded separation eased (slow in, slow out), staggered, along each part's own assembly axis.
- Engine keeps running in slow, readable motion while assembled and while apart, only where couplings exist.
- A disconnected part never spins.

## Colour
- Neutral grey and aluminium dominate. Bronze is the only accent. A restrained warm key against a cool rim.
- Fixed colour pipeline: scene-linear working space, a single filmic/AgX-style view transform, one grade for the whole film.

## Sound (code-synthesized, no samples)
- Built from the same master clock: firing pulses, valve and lifter ticks, gear and chain whirr, bearing hiss,
  air movement. Pitch and level follow the modelled crank speed.
- Quiet, premium mix: low-end warmth, no clipping. Target a measured integrated loudness and true peak,
  both reported in Phase 5.
- Ending: cinematic, non-looping, resolves to a held hero frame with sound decaying to near-silence.

## Pacing
- Hook in the first second: moving toward the assembled engine while something begins to lift.
- A new visual event every 1-2 seconds. No static product shots.
- Emphasis on legibility: each layer reads before the next one separates.

## Must stay consistent
Units (mm), coordinate convention, part colours and materials, rig, lens language, transition speeds, audio level.

## Avoid
Floating gears, mechanically impossible motion, part interpenetration, camera inside solid metal, plastic materials,
overly dark scenes, heavy motion blur, slow starts, logos, watermarks, unlicensed assets.
