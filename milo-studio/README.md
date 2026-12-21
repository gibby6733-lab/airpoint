# Milo Animation Studio

A local, reusable 3D animation production studio. First production: **Milo's Little World — Episode 001: The Poor Kitten Nobody Wanted** (vertical 1080×1920, 30 fps, ~70 s).

Characters, environments, rigs, animation, lighting, weather, cameras and rendering are all **real Blender 3D** (procedural, original — no third-party assets or music). Python orchestrates; Blender runs in its own interpreter as a subprocess.

## Quick start

```bash
cd milo-studio
python -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/pip install bpy            # only if you do not have the Blender app (Python module, ~400 MB)
cp .env.example .env                 # optional: BLENDER_PATH, ELEVENLABS_*, CRF, FONT
.venv/bin/python -m studio.cli diagnostics        # what this machine really has
.venv/bin/python -m studio.cli validate episode-001
.venv/bin/python -m studio.cli produce episode-001 --mode draft      # works on CPU only
.venv/bin/python -m studio.cli produce episode-001 --mode final      # 1080x1920, 30 fps, 96 samples — use a GPU machine
.venv/bin/python -m studio.cli serve              # API + dashboard on http://127.0.0.1:8000
```
Dashboard dev mode: `cd frontend && npm install && npm run dev` (proxies to :8000). `npm run build` makes `frontend/dist`, which the API serves.

## What gets produced (`output/episode-001/`)
`final.mp4` (only from `--mode final`), `draft.mp4`, `clean-video.mp4` (no captions), `thumbnail.png`, `thumbnail-with-text.png`, `narration.mp3/.wav`, `subtitles.srt/.ass`, `timeline.json`, `metadata.json`, `render-report.json`, `storyboard.png`, `production-report.md`.
Spec: H.264 / AAC 192 kbps / 48 kHz / yuv420p / CRF 18 (override `CRF`) / faststart, no watermark. Captions keep out of the top 180 px, bottom 360 px and rightmost 170 px; camera framing is validated against the same safe zone.

## Rules the studio enforces
* **Paid APIs are opt-in.** ElevenLabs is called only when `--approve-paid` (or `ELEVENLABS_APPROVED=1`, or the dashboard checkbox) **and** `ELEVENLABS_API_KEY` + a voice id are present. Otherwise a silent *scratch* narration timed from the text is used and every report says so.
* Nothing large is downloaded, nothing system-level is changed. `diagnostics` reports only what it measured; missing tools come with install instructions.
* `final.mp4` is written only from a full-quality render. Draft modes render small / every Nth frame, are upscaled, and are labelled as such in `render-report.json` and `production-report.md`.

## Layout
| Path | Purpose |
|---|---|
| `blender/milo/` | characters, rig controller, 17 expressions, 44+ action library, props & ownership, environments, lighting, weather, camera (`stage.py`), scene assembler (`scenebuild.py`), importers |
| `blender/*.py` | entry points run inside Blender: `build_scene`, `render_scene`, `build_assets`, `probe_devices` |
| `studio/` | pipeline, narration/ElevenLabs, timing, captions, audio (procedural music/SFX/ambience + ducking), FFmpeg delivery, diagnostics, FastAPI |
| `data/` | `catalog.json`, characters, environments, episodes (+ narration), bone maps |
| `schema/` | JSON Schemas generated from the pydantic models |
| `frontend/` | React + TypeScript + Vite + Tailwind + Lucide dashboard |

## Episodes
An episode is `data/episodes/<id>.json` (scenes with cast, props, state changes, expressions, actions, camera, SFX, overlays) plus `<id>.narration.json`. Events use scene fractions (`at`, `dur`) or `sync` to a narration line/word. `python -m studio.cli schema` regenerates the schemas; the dashboard and `episodes.create_episode()` create new episodes from the Episode-001 template. Object ownership (e.g. the bread, the scarf) is checked for continuity across scenes before anything renders.

## Character assets & upgrading
`python -c "from studio import assets; assets.build('all')"` builds `assets/characters/<id>/<id>.blend` plus reference renders (front, back, side, 3/4, happy, sad, crying, surprised) and a contact sheet in `assets/references/<id>/`.
To replace a procedural character with a sculpted one: put the file (`.blend/.glb/.gltf/.fbx/.obj`) under `assets/`, add `"asset": {"path": "assets/...", "bone_map": "mixamo"}` to its `data/characters/<id>.json`, and run the contract check (`milo.importer.validate_contract`). The armature must provide the contract bones (root, pelvis, spine, chest, neck, head, arms, thighs, `ik_foot.*`, `eye_target`, `tail_base`; optional face/attachment bones), otherwise the precise missing list is reported. Bone maps for Mixamo and Rigify are in `data/bone_maps/`.

## Honest limitations
* The characters are procedural, built from primitives and rigged — they are **not** equivalent to hand-sculpted models. The asset-upgrade path above exists for that reason.
* Episode-001's narration lines n17–n20 are drafted completions (the supplied script ended mid-sentence at "And a place to call…").
* CPU-only rendering is slow (~5 s/frame at 270×480 / 6 samples with 4 cores). A full-quality render is meant for a GPU machine with Blender 4.5+.
* Eevee and GPU/OptiX paths are implemented but could only be exercised where a GPU/display exists; the CPU Cycles path is what has been tested.
