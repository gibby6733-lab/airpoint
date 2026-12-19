# Phase 2 report — working mechanism

## Backend choice
Blender 4.0.2 Python + **Cycles CPU, denoising off**. EEVEE was rejected: no GPU, software GL renders polished metal black and shadows band. Cycles gives correct metal. This Blender build has no OpenImageDenoiser, so renders are noisy at low sample counts. Python 3.13 + numpy is available separately for Phase 3 audio; FFmpeg 6.1.1 (libx264, aac) for encoding.

## Couplings and ratios (all from one clock: crank angle φ = frame × 6°)
| Coupling | Relation | Verified |
|---|---|---|
| Camshaft ↔ crank | cam = φ/2 | yes |
| Piston ↔ crank | crank-slider, r 46, L 152, stroke 92 | vs independent construction, err 1.4e-13 mm |
| Cylinder banks | 90° V, odd cyl +45°, even −45° | yes |
| Crank pins | cross-plane (0,90,270,180), paired cylinders share pins | yes |
| Firing order | 1-8-4-3-6-5-7-2, even 90° crank intervals | derived from physical valve/piston state |
| Valve events | one intake + one exhaust event per 720° per cylinder | yes |
| Lobe → lifter → pushrod → rocker (≈1.5:1 arms 45/30) → valve | valve lift obtained by inverting the real chain; peaks 11.0 / 10.5 mm | polygon error 0.0000 mm |
| Spring | never coil-binds (28.0 mm at max lift vs 23.8 solid) | yes |
Validator: 18/18 PASS (`analysis/phase2_kinematics_validation.json`).

## Clearance (`analysis/phase2_clearance.json`)
56,282 part pairs over frames 0–120 (every 2nd step): **0 intersecting pairs**. Smallest gaps: piston/bore 0.100 mm, wrist pin 0.050 mm, lifter face vs lobe 0.031 mm (designed 0.03 lash), camshaft vs block 1.29 mm, valve vs piston crown 3.77 mm, crank vs bearings 1.5 mm. A real design error was found and fixed during this check (camshaft lobes hit crank/pistons/rods at CAM_Z 102 → 135; lobes then hit the valley plate → plate raised).

## Modelled vs choreographed
Modelled (moves from the clock): crankshaft, 8 rods, 8 pistons + wrist pins, camshaft, 16 lifters, 16 pushrods, 16 rockers, 16 valves + springs.
Choreographed/static (Phase 3): camera, lighting, explosion offsets, sound. Static frame: block, 2 heads, rocker shafts, bedplate, main bearings.

## Simplifications / intended contacts
Flat-crown pistons, no rings beyond grooves; no combustion chambers, ports, manifolds, gaskets, spark plugs; valve seat contact omitted (head sits 0.6 mm below pocket ceiling); skeletal cutaway block (sleeves + plates); static frame pieces fused; springs are scaled helices; pushrod ball ends fixed in lifter/rocker frames; rocker pad contact approximated; lash 0.03 mm geometric only; no torque/friction; preview crank speed 30 rpm (audio rate is a Phase 3 decision); left-bank transform matrix is a mirror (improper).

## Measured times
| Step | Time |
|---|---|
| Scene build | 1.1 s |
| Kinematics validation | not timed (seconds) |
| Clearance, 121 frames | 87 s |
| 1080×1920 still @64 spp | 84–224 s (wide 84–85 s; valvetrain 138 s; rods 147 s; cam close-up 224 s) |
| 360×640 preview @16 spp | 2.78 s/frame, 334 s for 120 frames (wall 5 m 35 s) |
Total session time: unknown (not tracked).

## Unresolved issues / risks
1. **Render time.** Full 1080×1920 @64 spp wide shot ≈ 85 s/frame → 1800 frames ≈ 42 h (close-ups up to 224 s ≈ 112 h) on this 4-core CPU. Unmeasured for the final scene and sampling. Needs your decision (fewer samples, simpler scene, ffmpeg denoise post, or other) — your earlier answer to this question was not received.
2. **Noise.** No denoiser; stills show visible grain at 64 spp.
3. **Framing.** The wide shot sits low in the 9:16 frame with a faint band at the top; the explosion choreography will reframe it in Phase 3.
4. Preview loop is at 30 rpm only; real audio/RPM mapping undecided.

## Files
Stills: `renders/stills/` (wide_f000, wide_f120_loop, valvetrain_f030, rods_f015, cam_f045). Preview: `renders/phase2_preview.mp4` (360×640, 30 fps, 120 frames). All untracked.
