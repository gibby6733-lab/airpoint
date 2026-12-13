# Episode 1 — QC & repair report (final: `art/anim/ep001-voiceover-v7.mp4`)

Project type: code-generated 3D (Three.js scenes + headless Chromium/SwiftShader renderer, ffmpeg mux). There is **no editable
Blender/Maya/Roblox Studio project** — the editable source *is* `art3d/` (`story_ep4.js`, `rig.js`, `civilians.js`, `look.js`,
`town_*.js`). Backup of the pre-QC state: git tag `ep001-v6-backup` (and every earlier cut is kept in `art/anim/`).

## Tools added
| Tool | What it does |
|---|---|
| `art3d/audit_ep4.js` (+ `window.auditFrame` in `story_ep4.js`) | every frame, every featured character: all parts present/visible/finite, still on their joints, not stretched, joint limits, hair mesh count & attachment to head pivot, hair covers the head (no floating/narrow/bare back), feet on ground (float/sink), face texture present, prop present. Self-tested by injecting faults (moved arm, detached hair, hidden leg, missing face texture → all flagged). |
| `art3d/check_ep4.js` | camera framing: nobody cropped (ndc ≤ .92/.80) on every frame |
| `tools/qc_video.py` | decodes every frame of the MP4: black/flat frames, sudden changes away from shot cuts, one-frame glitches (frame differs from both neighbours), duplicate frames, flicker score per shot/screen cell |
| `tools/qc_all.sh` | runs all three |

## Results on the final render (v7, 1050 frames @30 fps, 1080×1920)
| Test | Result |
|---|---|
| T1 character integrity | 0 issues / 1050 frames (scene audit) |
| T2 hair consistency | 0 issues; hair attached to head pivot on every character, one mesh set, unchanged across frames |
| T3 frame transition | 0 one-frame glitches, 0 sudden changes outside the 24 shot cuts, 0 black/flat frames, 0 duplicates |
| T4 animation / joints / feet | 0 joint-limit violations, 0 floating/sinking |
| T5 object stability | 0 (envelope prop never hidden/untextured when used) |
| T6 face | 0 (face texture present on every frame) |
| T7 rendering | 2 near-black frames = intended fade-out; sharp 1080×1920 JPEG-q92 frames → CRF17 H.264, ~8.5 Mb/s; shirt bloom/flicker fixed in v3 (bloom threshold, fill light) |
| T8 camera | `check_ep4.js` ALL FRAMES OK: nobody cropped; camera acceleration smoothed (median .143→.007) |
| T9 scene completion | every shot has full environment; checked by contact sheets |
| T10 continuity | contact sheets (12 frames) + full-res spot checks viewed |

## Problems found and repaired in this project (chronological)
| Problem | Root cause | Repair |
|---|---|---|
| Camera shake | framing guard stepped in 3 % jumps | continuous solve + temporal smoothing (window scales with fps) |
| Clothes "glitching" | bloom threshold .82 on white shirts + steep inverse-square fill light | threshold 1.4, decay-1 fill light |
| Hair wrong / floating / two styles / shards / ear-muffs / blocky back | hair built for a smaller head (roots 0.25 too low), then thin ribbons, mixed shades, side pieces wider than the head | rebuilt `styledHair` in `rig.js`: cap shell fitted to the real head box, smooth overlapping clumps in one colour, no side pieces under hats, narrow back clumps |
| 24 fps | page default | final render now 30 fps (shot lengths are in seconds so audio sync is unchanged) |

## Not verifiable / not repaired
* Hair-specific shimmer in motion: the whole-frame flicker metric is dominated by camera motion and could not separate v3 from v6 hair; not proven either way.
* I cannot hear audio (loudness measured only: -15.7 LUFS).
* Rig has no elbows/knees (design limit, not a glitch). Ponytail is a stiff tube. Locations repeat from episode to episode until a new town is built.
* Full-motion viewing was done by frame sheets, not by playing the video.

## v8 (quality upgrade)
`art/anim/ep001-voiceover-v8.mp4`: same story and voiceover as v7. 1080x1920, 60 fps, ~11.5 Mb/s, 35 s.
Changes: 60 fps; `?hq=1` pass in `story_ep4.js` (contrast 1.15, stronger vignette, bloom .34, depth of field focused on Rey / nearest cast member within 16 units); thin captions (`THIN=1 FPS=60 LOGF=<log> python3 tools/mkcap_ep001.py`); firefly clamp in `look.js`.
Checks: `check_ep4.js` at 60 fps ALL FRAMES OK; `qc_video.py` 0 issues; only the 5 end-fade frames are small. Not reviewed in motion. Not changed: town/prop textures (already bump-mapped), cast patterns.

## v9 (glitch fixes on v8)
`art/anim/ep001-voiceover-v9.mp4`. Fixes from review of v8:
- Caps, cap badges, headphones, beards and other head-height props were parented to the body, so they stayed behind when a head turned or shook (cop cap, delivery/bully caps, Mia headphones). `rig.js` now parents every head-height child to `headPivot`.
- z-fighting: the bully's cream collar yoke and sleeve stripes were exactly the size of the torso/arms (coplanar faces, flickered). Now slightly oversized. Rey's chest label nudged proud of the torso. Texture anisotropy 8 -> 16.
- New audit test T7 (`audit_ep4.js`): head-height items must sit under the head pivot. Verified it flags the old rig (cop/delivery/bully/Mia) and passes the fixed one: 2100 frames, 0 issues.
- Checked from frame crops (cop shake, bully close-up). `qc_video.py` 0 issues. Not reviewed in motion.
