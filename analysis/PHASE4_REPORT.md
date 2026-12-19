# Phase 4 report - Review and improve (INSIDE THE V8 ENGINE)

Judged from rendered frames (Phase 3 stills + preview) and measured data. Phase 3 versions kept in `analysis/p4/phase3_versions/`, `renders/engine_phase3.blend`, `renders/p3stills/`. After stills: `renders/p4stills/` (frames 195, 420, 800, 1230, 1790; top row = before, bottom = after in `before_after.png`).

## Issues found (timecode, cause) and status
| # | Issue | Timecode | Cause | Status |
|---|---|---|---|---|
| A | Exploded views overflow frame / sit low / macro dark | 3-7 s, 10-14 s, macro 22-33 s (luma 26 vs 41 avg) | hand-placed camera keys; lights fixed in space | **Improved**: wide keys auto-fitted (x 0.05-0.95 at keys 8,13,16,19,21,35,39,44,50.5), lights follow camera target. Close-up beats (push-in 5 s, rocker lift 6-7 s, V look 10.5 s, 22 s) still crop by design. Wide exploded V still fills ~40% of portrait height (inherent to the layout) - unchanged |
| B | Macro orbit too fast | 27.5 s (frames 825-837), look rate 76.8 deg/s, diff spikes | short camera keys | **Fixed/improved**: 140 deg arc over 24.2-30.8 s; peak look rate now 41.3 deg/s (frame 939, key transition), top speed 1158 mm/s (frame 438, was 985) - speed slightly higher, not fixed |
| C | Highlight clipping, horizon band | 6-7 s, ~0.5% frames white; whole film horizon | Standard view transform; floor visible to horizon | **Improved**: AgX, floor fades to world colour. Visible in after stills |
| - | Noise (no denoiser in this Blender build) | all | 64 spp, no OIDN | **Unchanged** - render-time decision is yours |
| - | Audio never listened to; -22.8 LUFS, LRA 18.2 LU, TP -0.6 dBFS; whoosh level flat | all | - | **Unchanged**, only measured |
| - | Blue-black steel on dark floor lacks separation; no valve covers | wide beats | style/material | **Unchanged** |

Camera-floor check found 87.1 mm at frame 497 after re-keying; fixed by raising keys 16.0 and 19.0 (z -8->70, 57->110). Pre-fix copy: `analysis/p4/choreography_pre_floorfix.py`.

## Re-run clearance (Phase 4 scene, all 1800 frames)
0 intersections / 683,051 exact pair tests. Camera closest to any part 255.2 mm (rodcap_1, frame 768); lowest above floor 163.0 mm (frame 891). Part motion unchanged from Phase 3.

## Times (measured)
Clearance 4 parallel chunks 237.7/175.0/253.3/339.6 s (plus an earlier partial run, discarded); 5 stills at 1080x1920, 64 spp: 6 min 8 s wall (one still 87.7 s). Total session time: unknown (not timed).

## Open risk
Full render of 1800 frames at ~69-88 s/frame is roughly 35-44 h, extrapolated, not measured.
