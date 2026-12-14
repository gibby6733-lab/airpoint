#!/bin/sh
# One command: picture, score, mux. LIB = the Lemo-Opuscar library (needs `setup.sh deps` run once).
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-/home/user/lemomo-ai/lemo-opuscar}
export LIB
cd "$LIB"
node core/render/events.mjs "$HERE" --size 1080x1920
node core/render/video.mjs "$HERE" --fps 30 --workers 4 --size 1080x1920 --out "$HERE/out/video.mp4"
"$LIB/.venv/bin/python" "$HERE/mix.py"
# core/render/mux.sh needs ffmpeg 7+; with ffmpeg 6 use the equivalent below (loudnorm to -14 LUFS, TP -1.5):
if [ "$(ffmpeg -version | sed -n '1s/^ffmpeg version n\{0,1\}\([0-9]*\)\..*/\1/p')" -ge 7 ]; then
  sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/cobra-effect.mp4" 30 0
else
  ffmpeg -y -i "$HERE/out/video.mp4" -i "$HERE/out/mix.wav" -map 0:v -map 1:a -af "loudnorm=I=-14:TP=-1.5:LRA=11,alimiter=limit=0.85:level=false,aresample=48000" \
    -c:v libx264 -crf 17 -preset medium -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart -shortest "$HERE/cobra-effect.mp4"
fi
