# Episode 1 — v10 quality-control report

Video: `art/anim/ep001-voiceover-v10.mp4` — 1080x1920, 60 fps, 35.0 s, with voiceover. Same story, voiceover and cast as v7-v9.
Backups: v7, v8, v9 kept in `art/anim/`; git history has every project change.

## Totals
| Item | Result |
|---|---|
| Duration | 35.0 s |
| Frames inspected by the automated agent | 2100 of 2100 (scene audit, framing check, video analysis all cover every frame) |
| Scenes (shots) inspected | 25 |
| Characters tracked | 8 (Rey, Mia, teacher, cop, barista, grandma, delivery, bully) |

## Automated inspection (all three run on every frame)
1. **Scene audit** (`tools/qc_all.sh`, `art3d/audit_ep4.js`): per frame, per visible character. T1 parts present/attached/finite, T2 hair attached, T4 feet floating/sinking, T5 props, T6 face, **T7 head-height items (caps, badges, headphones, glasses) parented to the head**, **T8 characters inside solid objects (buildings, lamps, trees, furniture, moving traffic and pedestrians as placed by the sim) and envelopes detached from their owner**.
2. **Camera framing** (`art3d/check_ep4.js`): every frame, 60 fps, all characters inside the safe frame.
3. **Rendered-video analysis** (`tools/qc_video.py`): consecutive-frame jumps, one-frame glitches, black/flat/duplicate frames, against the shot list.
Self-tests: T7 verified to flag the old rig (cop/delivery/bully caps, Mia headphones); T8 verified to flag a character dropped into a building, and to clear on the next call.

## Findings and repairs (cycles used: 3 of 5)
| # | Found | Cause | Fix (source) | Re-verified |
|---|---|---|---|---|
| 1 | Cop's cap/badge stayed behind when head shook (major). Same for delivery cap, bully cap, Mia headphones | head-height props parented to the body, not the head pivot | `rig.js`: every head-height child parented to `headPivot` | audit T7 0 issues; cop shake crops show cap turning with head |
| 2 | Bully's cream collar and sleeve stripes flickered (major) | decal slabs exactly the size of torso/arms: coplanar faces z-fought | `civilians.js`: decals slightly oversized; `rig.js` chest label offset | before/after crops stable across 4 frames |
| 3 | White bloom blob for 4 frames (feature reel) | HDR specular spike smearing through bloom | `look.js`: firefly clamp before bloom | re-rendered, 0 issues |
| 4 | Sparse cafe and classroom walls (minor, visual) | blank wall planes behind close-ups | `town_interiors.js`: cafe wainscot, framed pictures, pendant lamps, cup rail; classroom wainscot, cork board with notes, alphabet strip, class photo, globe | shots `barista` and `worry` re-rendered, compared against v9 |

Backups: nothing was overwritten without git history; `ep001-voiceover-v7/v8/v9.mp4` retained.

## Results by category
- **Character consistency:** audit T1/T2/T6 0 issues on 2100 frames; hairstyles, faces and clothing constant.
- **Floating/clipping objects:** T4 (feet) and T8 (solid objects) 0 issues; envelope stays on its owner.
- **Animation:** no one-frame glitches, no duplicate or frozen frames (`qc_video.py`).
- **Camera:** framing check ALL FRAMES OK; 0 sudden changes outside the 24 shot cuts.
- **Final render:** v10 re-analysed end to end: 2100 frames, 1080x1920, 60 fps, 0 black/corrupt frames; only the 5 end-fade frames are small, as expected.

## Not verified / limits (be honest)
- Reviewed from frame sheets, crops and automated metrics. **Not watched in motion, and audio/lip timing not listened to** (no audio device). Audio sync is by construction: shot lengths are in seconds and the same mix is used.
- The whole-frame flicker metric is dominated by camera motion; one-frame pulse scans found only fast-motion hits (spinning envelope, whip pans) on inspection.
- "Environment upgrade" covered the two interiors and the object/clipping checks. Town buildings, roads and props were inspected and already use bump-mapped materials; no change.
- Minor: cream collar on the bully is a design choice and looks flat; pink hairband on the barista is thin.
- Unresolved critical: 0. Unresolved major: 0. Minor: 2 (above).
