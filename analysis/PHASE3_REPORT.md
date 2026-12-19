# Phase 3 report — choreographed exploded view, camera and sound

Status: complete, waiting at the Phase 3 gate. Nothing is committed.

## What was built
* One master timeline (`src/choreography.py`, 1800 frames, 30 fps, 60.000 s, non-looping): crank angle, every part's travel and the camera are functions of film time; renderer, clearance checker and audio all read it.
* The engine is only ever separated or re-engaged while the crank is parked at a multiple of 720° (valve train, cam) or at each bank's bottom dead centre (rods). Parts that are disconnected do not move: their pose is frozen at the phase they left, and they return at exactly that phase.
* Real assembly axes: rocker assemblies, heads, lifters and piston sets travel along their bank's bore axis (±45°); pushrods leave 40 mm along their own axis and then along the bore axis; the crank unit drops vertically.
* New geometry since Phase 2: connecting rods now have a **split big end** (rod half, bearing cap, two bearing shells) because a one-piece ring cannot leave a crank pin; the rocker pedestals moved from the head onto the rocker assembly so the rockers lift with their supports. Scene is now 143 objects.

## Timeline
| Action | Time (s) | Frames | Notes |
|---|---|---|---|
| Engine runs, coasts to rest (crank 0 → 1440°) | 0.00 – 5.00 | 0 – 150 | push-in; ends at a multiple of 720° |
| Rocker assemblies (rockers + shaft + pedestals) lift | 5.00 – 7.00 | 150 – 210 | 360 mm along each bank bore axis; bank A then B |
| Pushrods withdraw | 7.00 – 8.80 | 210 – 264 | 200 mm: 40 mm along own axis, then along bore axis; staggered front to rear |
| Cylinder heads lift (with valves and springs) | 8.80 – 11.30 | 264 – 339 | 300 mm; bank A then B |
| Lifters withdraw from their guides | 11.30 – 12.80 | 339 – 384 | 110 mm along bore axis |
| Round 1 out: crank turns to 1485° (BDC of cyl 4 & 7), caps drop, piston sets rise | 12.80 – 14.40 | 384 – 432 | turn 0.4 s, cap drop 0.35 s, rise 0.9 s |
| Round 2 out: crank turns to 1575° (BDC of cyl 2 & 3), caps drop, piston sets rise | 14.40 – 16.00 | 432 – 480 | turn 0.4 s, cap drop 0.35 s, rise 0.9 s |
| Round 3 out: crank turns to 1665° (BDC of cyl 1 & 6), caps drop, piston sets rise | 16.00 – 17.60 | 480 – 528 | turn 0.4 s, cap drop 0.35 s, rise 0.9 s |
| Round 4 out: crank turns to 1755° (BDC of cyl 5 & 8), caps drop, piston sets rise | 17.60 – 19.20 | 528 – 576 | turn 0.4 s, cap drop 0.35 s, rise 0.9 s |
| Crank unit (bedplate + main bearings + crank + caps) drops 300 mm | 19.20 – 22.70 | 576 – 681 | cam frozen: timing drive disengaged |
| Crank macro: crank turns 2160° (3 engine cycles), crank only | 22.70 – 32.20 | 681 – 966 | camera orbits crank pins and counterweights |
| Crank unit rises and re-seats | 32.20 – 35.70 | 966 – 1071 |  |
| Round 1 in: sets descend onto BDC of cyl 5 & 8 at 3915°, caps rise | 35.70 – 36.90 | 1071 – 1107 | then crank turns 90° |
| Round 2 in: sets descend onto BDC of cyl 4 & 7 at 4005°, caps rise | 37.30 – 38.50 | 1119 – 1155 | then crank turns 90° |
| Round 3 in: sets descend onto BDC of cyl 2 & 3 at 4095°, caps rise | 38.90 – 40.10 | 1167 – 1203 | then crank turns 90° |
| Round 4 in: sets descend onto BDC of cyl 1 & 6 at 4185°, caps rise | 40.50 – 41.70 | 1215 – 1251 | then crank turns 135° to park at 4320° |
| Lifters seat | 42.50 – 44.20 | 1275 – 1326 |  |
| Cylinder heads lower | 44.20 – 46.70 | 1326 – 1401 |  |
| Pushrods seat | 46.70 – 48.50 | 1401 – 1455 |  |
| Rocker assemblies lower | 48.50 – 50.50 | 1455 – 1515 |  |
| Hero hold: engine spins up and winds down to rest | 50.50 – 60.00 | 1515 – 1800 | sound decays with it |

Camera (20 keyframes in `CAM_KEYS`, Hermite-smoothed, depth of field with focus on the look-at point): hero push-in (0–5 s) → pull back and slide between the lifting heads, looking down the V (8–13 s) → low angle as piston sets rise (16 s) → follow the crank unit down (21 s) → macro orbit of pins and counterweights, f/2.8 (26–29 s) → rise with the reassembly (35–44 s) → return to the hero view and ease into the hold (50.5–60 s).
Deviations from Concept A: there are no valve covers in the model, so the 0–5 s beat is a push-in only; the crank macro is 22.7–32.2 s (Concept A: 27–40 s) and reassembly runs 32.2–50.5 s because the four BDC rounds and the crank-unit drop were added; the ending is a non-looping hero hold with the engine winding down, as briefed.

## Clearance report (`analysis/p3/clearance_film.json`)
All 1800 frames, 683,051 exact triangle-level pair tests (bounding-box prefilter, no pair excluded): **0 intersecting pairs.**
Closest approaches (mm; intended contacts are the sub-millimetre ones): lifter face vs cam lobe 0.030 (designed 0.03 lash); wrist pin vs piston 0.050; piston vs bore 0.100; rocker vs shaft 0.100; lifter vs guide 0.122; pushrod vs lifter 0.137; pushrod vs rocker 0.140; valve vs head guide 0.353; spring vs retainer 0.461; rod vs crank pin 1.000; camshaft vs block 1.290; crankshaft vs bearings 1.500; rod cap vs rod 1.523; valve vs piston crown 3.767; crank vs block 4.500; rod cap vs bedplate 6.084; piston vs counterweight 8.113; rod vs sleeve 10.880; camshaft vs crank 18.858.
Camera: closest approach to any part **119.4 mm** (crank, frame 826); lowest height above the floor 158.6 mm (frame 863); clip plane 10 mm.
Found and fixed during this phase: (1) whole-rod collisions with crank/block/camshaft in 38 pair-classes when rods were withdrawn at an arbitrary crank angle with a one-piece big end → split rods, crank turned to BDC per bank; (2) bearing caps clipping the bedplate for 2–4 frames each → two-stage cap path (35 mm straight, then 25° toward the valley); (3) camera dipping below the lowered floor at ~19 s → camera keys raised and a floor-height test added.

## Sound (`renders/audio/film_audio.wav`, 48 kHz stereo, 60.000 s, synthesised from the same clock)
Layers: compression thumps (37) at each piston's firing TDC while head and rods are in; valve ticks (75) and tocks (74) when a valve leaves/lands on its seat, only while the whole lifter–pushrod–rocker chain is assembled; gear-whine tones phase-locked to crank angle (harmonics 24/48/96) plus low rumble and air hiss that follow crank speed; slide whoosh that follows the summed speed of travelling parts; unseat ticks (53) and seat clunks (53) with part-specific ring modes (head, bed, rocker, pushrod, lifter, piston, cap); quiet room tone; short synthetic reverb. Combustion is not modelled: the engine is being turned over by a motor.
Sync check (`src/verify_sync.py`, independent evaluation of the picture state): ticks 75/75, tocks 74/74, thumps 37/37, seats 53/53, unseats 53/53 within one frame. Measured: integrated loudness −22.8 LUFS, loudness range 18.2 LU, sample peak −1 dBFS / true peak −0.6 dBFS. **I have not listened to the audio** (no way to here); judgement of timbre is a Phase 4 task for you.

## Files
`renders/phase3_preview.mp4` (270×480, 30 fps, 1800 frames, H.264 + AAC, 60.000 s, 18 MB) · stills of each phase in `renders/p3stills/` at 1080×1920 (frames 15, 195, 300, 420, 630, 800, 1230, 1420, 1790) with a thumbnail strip `renders/p3/stills_sheet.png` · preview contact sheet `renders/p3/preview_sheet.png` · audio spectrogram `renders/p3/audio_spectrogram.png` (earlier mix).

## Measured times
| Step | Time |
|---|---|
| Scene build | 0.9 s |
| Clearance, 1800 frames, 4 parallel chunks | 407 s wall (chunks 296–407 s) |
| Audio synthesis | 4.7 s |
| Motion preview, 1800 frames @270×480, 8 spp | 27 min 39 s wall (0.92 s/frame mean) |
| 9 full-res stills @1080×1920, 64 spp | 10 min 24 s wall; 45–128 s each, mean 69.3 s |
| mp4 encode | not timed |
| Total session time | unknown |

## Known issues (to fix in Phase 4; none are mechanical)
1. **Render time still the main risk.** Mean 69 s/frame at final resolution/64 spp → ~35 h for 1800 frames (range 22–64 h by shot); extrapolated, not measured on the full film. Needs your decision: fewer samples, simpler scene, or ffmpeg denoise in post.
2. **Noise**: no denoiser in this Blender build; floor reflections and dark metal are visibly grainy at 64 spp.
3. **Composition**: in the wide exploded shots the stack sits low and the upper half of the frame is empty while the top corners clip rocker assemblies (e.g. frame 420).
4. **Macro lighting**: the key light is aimed at the original engine height, so the lowered crank unit is dark and low-contrast (frame 800).
5. Hard horizon line where the floor plane meets the background; blue-black steel on a dark floor lacks separation.
6. Audio not yet listened to; its slide whoosh is flat in level during each group's motion.

## Modelled vs choreographed (updated)
Modelled kinematic couplings: crank, cam (= crank/2 only while the crank unit is seated), 8 rod sets with split caps, pistons, 16 lifter–pushrod–rocker–valve–spring chains. Choreographed: all travel distances/timings, camera, the floor dropping with the crank unit, caps riding with the crank unit after removal. Not modelled: timing chain/gears (so the cam is simply frozen while the crank unit is away), bolts/fasteners, gaskets, oil, torque. All Phase 2 simplifications still apply.
