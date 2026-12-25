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
