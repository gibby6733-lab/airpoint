# How to reproduce the motion test

Everything is code; no AI video generation. Needs Blender 4.0.x (CPU is enough), Python 3 with numpy and Pillow, and ffmpeg. Paths below are from the project root. The atlas download is not in git (see `analysis/ASSETS.md` for the source, license and checksums).

1. **Atlas meshes** (BodyParts3D 4.0, CC BY 4.0, PART-OF OBJ, 99 % reduced) unpacked at `assets/bodyparts3d/extracted/partof_BP3D_4.0_obj_99/`, with `partof_element_parts.txt` in `assets/bodyparts3d/download/`.
2. **Build the scene** (imports skin and brain; builds nerves, spinal cord, neuron, pulses, cameras, lights in code):

   ```
   A=assets/bodyparts3d
   blender -b -P src/build_scene.py -- $A/extracted/partof_BP3D_4.0_obj_99 $A/download/partof_element_parts.txt renders/motion-test/scene_v4.blend
   ```
3. **Render frames** (resumable; existing frames are skipped; Cycles, CPU, no denoiser, 32 samples, animated-but-repeatable seed):

   ```
   blender -b renders/motion-test/scene_v4.blend -P src/render_frames.py -- renders/motion-test/frames_v1 1 192 720 1280 32
   ```
   Arguments: output dir, first frame, last frame, width, height, samples [, step].
4. **Music** (synthesized, deterministic): `python3 -I src/make_music.py assets/audio/music_test_8s.wav 8`
5. **Captions, audio and encode** (H.264, yuv420p, 24 fps, faststart):

   ```
   python3 -I src/compose.py src/motion_test_spec.json
   ```
6. `src/phase2_stills.py` renders the plain atlas check stills used in Phase 2.

Preview quickly: render with `... 1 192 270 480 8 16` (every 16th frame at 270x480, 8 samples; about 1 s per frame).

## Measured (this 4-core, CPU-only machine; Cycles; 32 samples)

| Resolution | Body shot | Neuron shot |
|---|---|---|
| 720x1280 | about 6-10 s per frame | about 6-7 s per frame |
| 1080x1920 | about 23 s per frame | about 13 s per frame |

## Known limits

Cycles has no denoiser in this build, so frames carry some grain. No GPU. The nerve paths, spinal cord and neuron are simplified illustrations, not anatomical reconstructions.
