# The Sound Collector

An "In this town..." vertical 3D short rendered entirely from code on the CPU.
Story engine format: original creator on X **@Nullholt** (CC-BY-4.0).

- `script.txt`: approved script
- `cast.jpg`: cast approval sheet
- `src/ren.ispc`, `src/bake.cpp`: renderer and light baker (`bash src/build.sh`)
- `src/geo.py`, `src/ren.py`, `src/chars.py`: geometry, frame pipeline, characters
- `src/cast.py`: renders the cast sheet into `out/`

Needs ispc, g++, ffmpeg, libegl1 and Python with numpy, scipy, skia-python,
opencv-python-headless, soundfile, pyloudnorm, pocketsphinx and praat-parselmouth.
Fonts (Open Sans, Caveat, Playfair Display, Special Elite, from Google Fonts) go in `fonts/`.

## Making the film

| Step | Command (in `src/`) |
|---|---|
| Voice timing and trims | `python voice.py ../audio/take_b.mp3` |
| Contact sheet, one frame per shot | `python contact.py` |
| Review render | `python render.py 720x1280 30 1 ../out/review720.mp4` |
| Film checks | `python qa.py ../out/review720.mp4`, `python strip.py VIDEO shots` |
| Real 4K crops | `HQ=1 python crop4k.py 6,49,71` |
| Score, effects, mix | `python mix.py` (writes `audio/mix.wav` and `audio/nomusic.wav`) |
| Audio checks | `python clear.py` |
| 4K60 master | `PY=python ./go.sh` (re-run to resume) |
| Fit under 100 MB and add sound | `./finish.sh` (picture is encoded once, then reused for new audio) |

`script_final.txt` is the narration as spoken, after the approved trims.
Sets are in `sets.py`, staging helpers in `kit.py`, shots in `shots1.py` to `shots3.py`,
instruments and effects in `synth.py`. The music is original and synthesised from code.
