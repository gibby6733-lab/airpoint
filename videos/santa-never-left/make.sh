#!/usr/bin/env bash
# Full rebuild: voice timing, bundle, soundtrack, frames, final MP4
set -e; cd "$(dirname "$0")"; mkdir -p seg
python3 timing.py; bash build.sh
(cd audio && python3 mix.py && bash master.sh)
N=3278; W=${WORKERS:-4}; : > list.txt; pids=()
for ((k=0;k<W;k++)); do
  echo "file 'seg/$k.mp4'" >> list.txt
  node render.js $((N*k/W)) $((N*(k+1)/W)) seg/$k.mp4 & pids+=($!)
done
for p in "${pids[@]}"; do wait "$p"; done
ffmpeg -v error -y -f concat -i list.txt -i audio/master.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -movflags +faststart final.mp4
