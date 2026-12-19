#!/bin/bash
# Render the film in resumable 150-frame chunks; encode each to a video-only H.264 chunk and push it.
# Usage: src/render_film.sh <film.blend> [first_chunk]   (run from the repo root)
set -u
BLEND=$1; FIRST=${2:-0}
FR=renders/film/frames; CH=renders/film/chunks; N=150; END=1656
mkdir -p $FR $CH
for ((c=FIRST; c*N+1<=END; c++)); do
  s=$((c*N+1)); e=$(((c+1)*N)); [ $e -gt $END ] && e=$END
  blender -b $BLEND -P src/render_frames.py -- $FR $s $e 1080 1920 24 2>&1 | grep -E "^FRAME|^DONE|Error" >> renders/film/render.log
  out=$(printf "%s/chunk_%02d.mp4" $CH $c)
  if [ $(ls $FR | awk -v s=$s -v e=$e -F'[_.]' '{n=$2+0; if(n>=s&&n<=e)k++} END{print k+0}') -eq $((e-s+1)) ]; then
    ffmpeg -y -loglevel error -framerate 24 -start_number $s -i $FR/frame_%04d.png -frames:v $((e-s+1)) \
      -c:v libx264 -crf 15 -preset slow -pix_fmt yuv420p -an $out && \
    git add -f $out && git commit -q -m "Film chunk $c (frames $s-$e, video only)

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_013umtZo7miALU1upTxRag2T" && \
    (git push -q origin claude/elegant-euler-gwk1ba || (sleep 20; git push -q origin claude/elegant-euler-gwk1ba)) ; echo "CHUNK $c pushed $(date +%T)" >> renders/film/render.log
  else
    echo "CHUNK $c INCOMPLETE" >> renders/film/render.log
  fi
done
echo "ALL DONE $(date +%T)" >> renders/film/render.log
