# Roblox Animation Shorts — Channel Production System

A faceless YouTube Shorts channel: Roblox-inspired 3D animated stories, built on a repeatable pipeline.
Quality first; volume second. A video is not "done" because the render finished — it is done when it passes QC.

## The three official categories
| Key | Category | Core feeling |
|-----|----------|--------------|
| `school` | Roblox School Stories | "What happens next?" |
| `richpoor` | Rich vs. Poor Roblox Stories | "I feel something — I need the ending" |
| `funny` | Funny Roblox Animations | "Send this to a friend" |

Every video belongs to at least one. See `docs/channel-bible.md`.

## Layout
```
docs/channel-bible.md   categories, format rules, quality bar, policy guardrails
docs/pipeline.md        the 13-step production pipeline, inputs/outputs per step
docs/qc-checklist.md    human QC checklist (mirrors episodes/<id>/qc.json)
templates/script.md     full script template (hook → twist, cameras, SFX, music)
data/characters.json    Rey (the one lead, locked spec) + civilian archetype kit
art/rey-turnaround.png, art/rey-expressions.png  Rey v1 3D renders (art3d/ = Three.js rig; npm install, node render.js)
art/cast-3d.png        Rey + 8 civilians as 3D rigs (art3d/civilians.js); art/character-lineup.png = old flat concept lineup; art/rey-reference.jpg = source avatar (regenerate: node art/make_sheet.js)
docs/scoring-rubric.md  how to score ideas honestly (greenlight ≥ 80)
data/ideas.csv          scored idea backlog (30 seeded ideas, 10 per category, scored on hook/viral/entertainment/retention/difficulty)
data/performance.csv    analytics log, one row per published Short
episodes/<id>/          one folder per video (script, qc.json, renders)
data/experiments.csv    quality tests log (styles, lighting, rigs, formats)
studio.py               CLI: ideas / add / new / status / qc / report / dashboard
tests/test_studio.py    unit tests
```

## Daily workflow
```bash
python3 roblox-shorts/studio.py ideas --top 5                 # best-scored ideas, with repetition warnings
python3 roblox-shorts/studio.py new RS-001 --category school --title "..."   # scaffold episode
# ... write script, animate, render to episodes/RS-001/final.mp4 ...
python3 roblox-shorts/studio.py qc RS-001                     # automated + manual QC gate
# publish, then log a row in data/performance.csv after 48h
python3 roblox-shorts/studio.py report                        # per-category scoreboard + next-batch mix
python3 roblox-shorts/studio.py dashboard                     # writes dashboard.html (open in a browser)
```
`python3 -m unittest discover -s roblox-shorts/tests` runs the tests (needs `ffmpeg`/`ffprobe`).

## What this repo does and does not do
It holds the **creative system, quality gates and analytics**. The actual 3D rendering is done in an
animation tool (Roblox Studio / Blender / an AI video generator); drop the exported file at
`episodes/<id>/final.mp4` and the QC gate takes over. Nothing here publishes to YouTube or claims
analytics it cannot see — you paste numbers from YouTube Studio into `performance.csv`.
