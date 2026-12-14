# Episode 1 v11 — asset overhaul report

Same story, voiceover, shots and town layout as v10 (60 fps, 1080x1920, 35 s). Source assets rebuilt.

## Baseline problems (v10)
Trees and bushes were smooth green blobs, cars were chunky boxes with plain black wheels, clothes were flat slabs with a smudgy texture.

## Repairs (1 cycle)
- Trees/bushes: tapered trunk with root flare, branches, faceted foliage lumps shaded by height; pine tiers; poplar. Uses a local seeded rng so the town layout is unchanged.
- Cars: wheel arches, tyres, sidewalls, spoked rims, hubs; pillars, door seams, handles, mirrors, grille with chrome slats, plates, lamp housings.
- Clothing: woven/twill bump maps, shirt hem band, collar, waistband with belt loops, sleeve and pants cuffs, pocket patches, shoe soles and tongues.

## Verification
- Unit tests: 11 OK.
- Scene audit T1-T8: 2100 frames, 0 issues.
- Frame check vs v10 (frames 330/420/500/600): layout identical.
- Render: 2100 frames; only the 5 end-fade frames are small.
- Video QC (qc_video.py, shot list): 0 issues.
- Frame sheet of 10 frames viewed; clothing detail, collars, cuffs visible; no clipping seen.

## Not checked / remaining
- Audio not listened to; video not watched in motion (frames and crops only).
- Framing check (check_ep4.js) not re-run on v11 assets.
- Old blotchy wrinkle smudges still faintly visible on some shirts.
- Trees and cars are small in most shots, so their new detail is subtle in the final video.
- Animation polish (secondary motion, expressions) and buildings/furniture passes not done.
