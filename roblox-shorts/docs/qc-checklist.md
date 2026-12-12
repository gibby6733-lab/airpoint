# QC Checklist — a video is NOT approved until every box is true

Automated by `studio.py qc <id>`: resolution, aspect ratio, duration (short 20–60 s / story 60–180 s), audio stream, loudness.
Manual (watch the whole video twice — once with sound, once muted, at full screen on a phone):

- [ ] `scenes_complete` — every scene finished; no placeholder, untextured or T-pose frames
- [ ] `characters_consistent` — outfits/colors match `characters.json` in every shot
- [ ] `no_body_defects` — no missing/distorted body parts, broken rigs, floating or clipping objects
- [ ] `expressions_ok` — faces readable and match the line being delivered
- [ ] `lipsync_ok` — mouth matches dialogue
- [ ] `camera_framing_ok` — subjects inside the Shorts safe zone (keep key action/captions off the bottom ~20% and right ~12%)
- [ ] `lighting_ok` — consistent lighting/shadows; no flicker or z-fighting
- [ ] `background_ok` — set detailed, nothing distracting or unfinished
- [ ] `audio_levels_ok` — dialogue clear over music/SFX; no clipping
- [ ] `captions_ok` — spelling right, timed to speech, readable (story format: one word at a time, key words highlighted)
- [ ] `hook_ok` — something compelling happens in the first 2 seconds
- [ ] `payoff_ok` — ending lands (twist/punchline/emotional beat); loop point checked
- [ ] `pacing_ok` — no dead air; every second advances the story or joke; nothing can be cut without loss
- [ ] `no_render_artifacts` — no banding, compression blocks, dropped frames

If any item fails: fix → re-render → re-run QC. Never approve "to fix later".
