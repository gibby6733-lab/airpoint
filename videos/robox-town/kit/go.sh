#!/usr/bin/env bash
# Run in an episode folder after audio/master.wav exists: build, render on 4 workers, join, check. About 10-15 minutes; run it in the background.
# The lock stops two copies writing the same files, which corrupts the video.
exec 9>.lock; flock -n 9 || { echo "already running here"; exit 1; }
set -e; K=$(cd "$(dirname "$0")" && pwd); O=$(basename "$PWD"); bash "$K/build.sh"; rm -f render.log seg/*.mp4 "$O.mp4" "$O-upload.mp4"
N=$(python3 - <<'P'
import re
N=int(float(re.search(r'DUR=([\d.]+)',open('proj/src/words.js').read())[1])*30)
open('jobs.txt','w').write('\n'.join(f'{round(i*N/12)} {round((i+1)*N/12)} seg/{i:02d}.mp4' for i in range(12))+'\n');print(N)
P
)
xargs -P4 -L1 node "$K/render.js" < jobs.txt > render.log 2>&1 || true
[ "$(grep -c DONE render.log)" -eq 12 ] && ! grep -q ERR render.log || { echo "RENDER FAILED"; grep -v '^[0-9]' render.log | head; exit 1; }
for i in seg/*.mp4; do echo "file '$PWD/$i'"; done > list.txt
ffmpeg -v error -y -f concat -safe 0 -i list.txt -i audio/master.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -movflags +faststart "$O.mp4"
ffmpeg -v error -y -i "$O.mp4" -c:v libx264 -preset fast -crf 19 -maxrate 6M -bufsize 12M -pix_fmt yuv420p -c:a copy -movflags +faststart "$O-upload.mp4"
for k in 0 1; do ffmpeg -v error -y -ss $((k*55)) -t 55 -i "$O.mp4" -vf "fps=1,scale=180:-1,tile=11x5" -frames:v 1 final$k.jpg; done
bad=0; for f in "$O.mp4" "$O-upload.mp4"; do
  n=$(ffprobe -v error -select_streams v -count_packets -show_entries stream=nb_read_packets -of csv=p=0 "$f"); e=$(ffmpeg -v error -i "$f" -f null - 2>&1 | wc -l)
  echo "$f bytes=$(stat -c %s "$f") frames=$n/$N decode_errors=$e"; [ "$n" = "$N" ] && [ "$e" = 0 ] || bad=1
  ffmpeg -hide_banner -i "$f" -af ebur128=peak=true -f null - 2>&1 | grep -E '^ +(I|LRA|Peak):'; done
ffmpeg -hide_banner -i "$O-upload.mp4" -vf blackdetect=d=0.1,freezedetect=n=0.0005:d=0.5 -an -f null - 2>&1 | grep -oE 'black_start.*|freeze_start.*' || true
[ $bad = 0 ] && echo FINISHED || { echo "CHECK FAILED"; exit 1; }
