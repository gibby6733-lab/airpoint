---
name: video-qc-loop
description: Use for every Stick3D / Your Move Studios video render. Do not hand a video to the user, mux a final, or offer to schedule it until the QC loop finds no glitching, flickering, popping, or objects clipping through / sitting inside other objects. Loop: check, fix, re-render only the affected frames, check again.
---

# Video QC loop - "not done until clean"

A video is NOT finished while any of these exist. Keep fixing and re-checking; do not deliver a version with a known defect, and do not call it done early.

1. **Glitching**: undecodable/cut-off PNGs, black or white frames away from a cut, sudden pops, texture/z-fighting shimmer, shadows or lights popping on/off, characters teleporting.
2. **Flickering**: frame-to-frame brightness or colour oscillation in steady areas (bloom, GI, specular sparkle, thin geometry, caption jitter).
3. **Things inside other things**: any prop, character, hand, hat, cube, tube, mummy, etc. clipping through a wall, floor, table, another character or another prop; objects floating or sunk into surfaces; characters standing inside furniture; cameras inside geometry or behind a wall.

## Loop (repeat until the final pass is clean)

1. Free disk first (`df -h /tmp`; delete old frame folders by literal path).
2. **Static pass**: render every shot's start, middle and end frame at native size with `renderViews.js` (and a second angle for every shot where two things are near each other). LOOK at each image (crop to native size where detail matters): clipping, floating, sunk, cut-off, blown-out, wrong-facing, hands/props intersecting bodies.
3. **Clipping check in code** (`checkOverlap.js`, copy next to the renderers in the work dir and run with the story QS; it checks cast/props vs meshes AND signs/planes cut by other objects; intended overlaps must be justified in the report): for each set, list the world bounding boxes of characters and props (THREE.Box3) at the shot's key times and report overlaps that are not intended (character vs furniture, prop vs prop, prop vs wall/floor). Fix by moving objects, not by hiding the camera angle. Animated objects (arms, drops, balls, wheels) must be checked at several times, not just frame 0.
4. **Full render**, then `python3 .claude/skills/video-qc-loop/qc.py <frames_dir> <cuts.json>` (cuts.json = shot boundary seconds). Exit code 0 = no automatic findings. Fix every finding (or prove it is an intended transition) and re-render ONLY the affected frame ranges (include the dissolve frames around each cut), merge, and run qc.py on the merged folder.
5. **Eyes pass**: contact sheet of every shot plus native-size crops of any region the tools flagged. Zoom on faces, hands, props in hands, text.
6. Repeat from 2 for anything changed. Only when steps 2-5 are all clean, mux, measure loudness, and deliver.

## Honesty rules
- Say exactly what was checked: which frames were looked at, which were only measured by tool. Never claim to have watched the video or heard the audio.
- "Clean" means: qc.py has no findings, every shot start/mid/end frame was inspected, no overlaps in the bounding-box report, and the changed ranges were re-inspected. If a check could not be done, say so and do not call the video clean.
- Intended effects (a dissolve dip, a held shot, a deliberate flash the user asked for) are listed as intended, not hidden.
- If a defect cannot be fixed in the engine, tell the user plainly what remains instead of shipping it silently.
- Never publish or schedule; the user does that.
