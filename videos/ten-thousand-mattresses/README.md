# In this town, everyone sleeps on 10,000 mattresses

Source for a 2:08 vertical animated short (1080x1920, 30 fps), built with Three.js.

## Not in this repository

This repository is public, so these files are left out. Copy them from the private project zip:

- `audio/sfx/*.mp3`: Epidemic Sound effects (`mix.py` lists the ID prefix of each one)
- `audio/bedA.mp3`, `audio/bedB.mp3`: ElevenLabs music
- `proj/src/world-3d.js`, `proj/src/caption-overlay.css`: templates from the ai-robox-videos skill pack

## Rebuild

Needs Node, Python 3 with numpy and scipy, ffmpeg, and Playwright's Chromium.

    npm install
    npx playwright install chromium
    bash make.sh          # writes final.mp4; set WORKERS to change parallel renders

Without a GPU, rendering takes roughly 15 to 20 minutes on 4 cores.

## Files

- `proj/src/main.js`: shots, cameras, captions
- `proj/src/world.js`: characters, tower, town, giant
- `timing.py`: turns the voiceover and transcript into `words.js` and `vo.wav`
- `audio/mix.py`, `audio/master.sh`: sound cues, ducking, loudness
- `audio/mask.py`: lists any words covered by sound effects
- `snap.js`: contact sheets for checking shots
