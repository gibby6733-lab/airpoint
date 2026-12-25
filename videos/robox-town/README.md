# Robox town

Source for blocky "In this town..." animated shorts (1080x1920, 30 fps, about 1:45), built with Three.js.

- `kit/src/`: characters, town, rooms and the shot runner
- `kit/*.sh`, `kit/*.py`, `kit/*.js`: timing, sound, checking and rendering
- `episodes/<name>/`: one folder per video: `cfg.json`, voiceover, word times, sound cues, shots, story image
- `ROUTINE.md`: how a new batch gets made
- `IDEAS.md`: ideas waiting to be made, and the ones already used

This repository is public, so licensed music and sound effects are not in it. `kit/fetch.py` downloads them again.

Needs Node, Python 3 with numpy and scipy, ffmpeg, and Playwright with Chromium. Run `npm install` here first.
