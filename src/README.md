# INSIDE THE V8 ENGINE — Phase 2 source

Backend: Blender 4.0.2 (Python API), Cycles CPU, denoising off. Run all commands from the repo root.

| Module | Role |
|---|---|
| `engine_params.py` | single source of truth for dimensions (mm / deg) |
| `kinematics.py` | master clock + crank-slider, valve train (pure Python) |
| `validate_kinematics.py` | independent kinematic validator (18 checks) |
| `geometry.py` | procedural mesh builders for every part (pure Python) |
| `materials.py` | procedural PBR metals |
| `scene.py` | builds the Blender scene, lighting, camera, poses parts from crank angle |
| `build_engine.py` | builds and saves `renders/engine_phase2.blend` |
| `render_frames.py` | stills / frame ranges |
| `clearance.py` | mesh-level intersection + min-distance check over frames |

Audio and encoding modules are Phase 3.

## Commands
```
python3 src/validate_kinematics.py                       # -> analysis/phase2_kinematics_validation.json
blender -b -P src/build_engine.py -- renders/engine_phase2.blend
blender -b renders/engine_phase2.blend -P src/clearance.py -- 0 120 analysis/phase2_clearance.json 2
# full-res still (shots: wide valvetrain rods cam top)
blender -b renders/engine_phase2.blend -P src/render_frames.py -- --shot wide --frame 0 --res 1080x1920 --samples 64 --out renders/stills/wide_f000.png
# low-res motion preview (one 720 deg cycle) + encode
blender -b renders/engine_phase2.blend -P src/render_frames.py -- --shot wide --start 0 --end 119 --res 360x640 --samples 16 --out renders/preview/f_
ffmpeg -framerate 30 -i renders/preview/f_%04d.png -c:v libx264 -pix_fmt yuv420p -crf 18 renders/phase2_preview.mp4
```
Preview clock: frame -> crank angle = frame * 6 deg (180 deg/s at 30 fps); frame 120 == frame 0 (loop).

---
# Phase 3 additions (choreography, camera, audio, encode)

| Module | Role |
|---|---|
| `choreography.py` | **master timeline**: crank angle, every part's travel, camera path (pure Python; used by renderer, checker and audio) |
| `scene.py` (`pose_t`, `set_camera`) | poses every object and the camera for film time t |
| `render_film.py` | renders film frames (frame f = t f/30 s) |
| `clearance_film.py`, `merge_clearance.py` | per-frame intersection + clearance + camera-clearance check, and merge of parallel chunks |
| `audio.py` | code-synthesised stereo audio from the same clock (system Python + numpy) |
| `verify_sync.py` | independent check that every sound event coincides with its picture event (within 1 frame) |
| `encode.py` | frames + audio -> H.264 / AAC mp4 |
| `timeline_report.py`, `contact_sheet.py` | documentation helpers |

```
blender -b -P src/build_engine.py -- renders/engine_phase2.blend                     # rebuild scene (143 objects)
# stills / frames (frame f is film time f/30 s; 0..1799)
blender -b renders/engine_phase2.blend -P src/render_film.py -- --frames 15,420,800 --res 1080x1920 --samples 64 --out renders/p3stills/s_
# full-film clearance, four parallel chunks, then merge
for i in 0 1 2 3; do a=$((i*450)); b=$((a+449)); blender -b renders/engine_phase2.blend -P src/clearance_film.py -- $a $b analysis/p3/clearance_$i.json 3 & done; wait
python3 src/merge_clearance.py analysis/p3/clearance_*.json -o analysis/p3/clearance_film.json
# audio + sync check
python3 -I src/audio.py renders/audio/film_audio.wav analysis/p3/audio_events.json
python3 -I src/verify_sync.py analysis/p3/audio_events.json analysis/p3/sync_check.json
# motion preview (270x480, 8 spp) and encode
blender -b renders/engine_phase2.blend -P src/render_film.py -- --start 0 --end 1799 --res 270x480 --samples 8 --out renders/p3prev/f_
python3 src/encode.py "renders/p3prev/f_%04d.png" renders/audio/film_audio.wav renders/phase3_preview.mp4 20
python3 src/timeline_report.py > analysis/p3/timeline_table.md
```
