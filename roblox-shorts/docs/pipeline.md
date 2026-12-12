# Production Pipeline (13 steps)

| # | Step | Output | Gate to pass |
|---|------|--------|--------------|
| 1 | Research trending Roblox content | notes in `data/ideas.csv` `source` column | ≥3 references per idea, none copied |
| 2 | Generate original concepts | new rows via `studio.py add` | no hook overlap warning (>0.5) |
| 3 | Score concepts (hook, viral, entertainment, retention, difficulty) | auto score in `studio.py ideas` | score ≥ 80 to greenlight (see docs/scoring-rubric.md) |
| 4 | Write full script | `episodes/<id>/script.md` | every section of the template filled; 20–60 s read-through timed |
| 5 | Prep characters, rigs, environments, props | cast + sets confirmed vs `characters.json` | rig test: walk/run/jump/emote with no glitches |
| 6 | Animate every scene | scene clips | no placeholder/unfinished shots |
| 7 | Dialogue, SFX, music | mixed audio | dialogue clear, loudness −16…−12 LUFS |
| 8 | Render complete video | `episodes/<id>/final.mp4` | 1080×1920 or higher, 9:16 |
| 9 | QC inspection | `studio.py qc <id>` | automated checks pass |
| 10 | Fix problems, re-render, re-QC | revised file | loop 8→9 until clean |
| 11 | Export for Shorts | H.264/AAC mp4, 30 fps | file ≤ platform limits |
| 12 | Title, description, hashtags | `episodes/<id>/publish.md` | title ≤ 60 chars, `#Shorts` + 3–5 tags |
| 13 | Publish prep + analytics | scheduled upload; after 48 h paste YouTube Studio numbers into `performance.csv`, run `report` | category + hook_type recorded |

## Reuse to go faster without lowering quality
Locked cast sheets, reusable sets (school hallway, cafeteria, mansion, Brookhaven-style street, classroom),
a SFX/music library with licenses recorded, script template, and the automated QC gate.

## Cadence suggestion
Start at 1 polished Short/day or 5/week. Raise volume only when QC pass rate on first render is high (>80%).
Review analytics weekly (`studio.py report`); change category mix at most once a week.
