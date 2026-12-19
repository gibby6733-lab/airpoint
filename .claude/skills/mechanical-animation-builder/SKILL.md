---
name: mechanical-animation-builder
description: Make an original 3D animation of a working mechanism with code. Use when the user wants an exploded view, cutaway or camera flight inside a watch, gearbox, lock, engine or other mechanism, with mechanically coherent motion, built from licensed 3D models and rendered by code (for example a GPU renderer or Blender Python) rather than an AI video generator.
---

# Mechanical animation builder

Help the user make an original 3D animation of a working mechanism, rendered entirely by code: the assembled mechanism, an exploded view, a camera flight inside and reassembly. Work in five phases. Stop at every gate and wait for the user.

## Inputs to collect

- **Mechanism:** what the film shows, for example a mechanical wristwatch or a car gearbox, and what should come apart.
- **3D assets:** models the user is allowed to use (a folder, usually `./assets`), with source and license.
- **Optional:** an engineering source (simulator, CAD, drawings), style reference clips (usually `./references`, that the user has permission to study), length and size.

Ask only for what's missing. Never choose the mechanism for the user.

## Rules for every phase

- **Inspect, don't guess.** Check which tools exist before relying on them. Never describe media or models you haven't opened. Judge quality from rendered frames, not code.
- **Leave the originals alone.** Never modify reference clips or the user's asset files. Use `./analysis`, `./src` and `./renders`. Never overwrite an approved version.
- **Licensed assets only.** Record each asset's source, author, license and modifications. If an asset has no clear license, don't use its geometry or materials, and tell the user.
- **Stay original and code-only.** References teach composition, camera, motion, pacing and loops, never supply material. No AI video generation, paid video-generation APIs or stock footage. Make any sound with code, or use audio clearly licensed for reuse.
- **Mechanically coherent.** Drive every moving part from one clock and real couplings. Meshing gears turn in opposite directions. No disconnected spinning parts. Keep a list of what is modelled and what is choreographed.
- **No clipping.** Sample every frame for part intersections and camera clearance.
- **Repeatable renders.** An explicit time for every frame, fixed seeds, small previews before full resolution.
- **Be honest.** No numeric quality scores, no claims of matching the references. Report measured render time and total time separately, mark anything unmeasured as unknown, and report external costs.
- **Ask first** before large or system-wide installs.

## Phase 1: Assets, references and direction → gate

1. Check every supplied file opens. For each model list meshes, hierarchy, materials, scale, units and the pivots of moving parts; note what's too coarse for close-ups.
2. If there's an engineering source, study how it drives the mechanism.
3. If there are references, check for ffprobe and ffmpeg, record each clip's duration, size, frame rate and audio, sample frames and make a contact sheet. Note the hook, composition, camera, lighting, motion speed and loop construction.
4. Check the operating system, GPU, renderers and libraries, ffmpeg and free disk space.
5. Propose two original concepts and recommend one: a storyboard with a timeline (hook, disassembly, flight inside, macro, reassembly), the render approach, risks and checks. Write `./analysis/STYLE_BIBLE.md`: materials, lighting, palette, camera language, depth of field, sound, pacing, what must stay consistent.

**Gate:** summarize in about 15 lines, list each asset with its license, and wait for the user to choose or correct.

## Phase 2: Build the working mechanism → gate

1. Choose the backend with the best visual quality on this machine (for example Metal, OpenGL, Vulkan or WebGPU, or Blender Python). Explain the choice and its limits.
2. Source in `./src`, with geometry, motion, camera, materials and lighting, rendering, audio and encoding separate.
3. Reuse assets where they hold up; add or rebuild geometry procedurally where close-ups need it. Derive all motion from one clock and the real couplings. For a loop, end every rotation on a symmetry.
4. Physically based materials: polished and brushed metal, fine scratches, jewels, studio reflections, controlled depth of field.
5. Render a low-resolution motion preview and full-resolution stills, including the first frame and the loop point.

**Gate:** deliver the preview, stills, README with exact commands, a table of couplings and ratios, the modelled and choreographed lists, unresolved issues and measured times.

## Phase 3: Choreograph the exploded view → gate

1. Split the mechanism into groups; separate parts where they were built and add newly visible bores, stems and clearances.
2. Stagger the disassembly along each part's axis; unscrew screws with real turns; hold the train at a sensible phase while it's apart and re-engage it before the close-ups.
3. Move the camera through real 3D space between the layers and into the mechanism, with parallax and changing focus. Something new every one or two seconds.
4. Reassemble in sequence back to the opening composition; for a loop, match camera, positions and periodic patterns and drop the duplicate end frame.
5. Sample every frame plus the loop endpoint for intersections and camera clearance; fix collisions and report the closest clearance and intended contacts.
6. Add code-made sound synchronised to the motion.

**Gate:** deliver the preview, stills of each phase, the timeline and the clearance report.

## Phase 4: Review and improve → gate (repeat)

1. Extract a contact sheet and full-resolution frames at regular intervals and every transition; step through camera moves and the loop point; measure audio loudness and peak.
2. Check hook, legibility, mechanical correctness, synchronisation, clipping, camera speed, focus, exposure, reflections, flicker, motion blur and loop continuity. Flag each issue with a timecode and cause.
3. Fix the two or three issues that matter most; render before-and-after at the same times; keep old versions.
4. Report each issue as fixed, improved or unchanged; re-run the clearance check if anything moved.

**Gate:** wait for approval before the full render.

## Phase 5: Render, verify and document → gate

1. Render with the approved frame schedule: 1080×1920 at 30 fps by default, H.264, yuv420p, stereo AAC, colour metadata, faststart.
2. Decode the whole file; check frame count, duration, frame timing, audio loudness, peak and sync, aspect ratio and the loop boundary. View frames across the film. Fix and re-render real problems.
3. Export an editable scene (for example GLB with parts, animation and camera) and check it loads.
4. If the user gives a size limit, make a separate smaller version, check its size and keep the master.
5. Write a README (prerequisites, exact build, preview, render and export commands, platform limits, source map) and a CREDITS.md (every asset's source, author, license and modifications). Share only redistributable files: no reference videos, secrets, local absolute paths or build caches.

**Gate:** deliver the film, any smaller version, the editable scene, poster, contact sheet, README, credits, limitations and measured times.

## Further reading

`format-guides/mechanical_exploded_view.md` in the playbook folder has creative and technical notes, and `examples/inside-the-watch/` has a finished film's source, assets and the prompts behind it.
