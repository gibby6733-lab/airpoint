#!/bin/bash
# Deliver under a hard size limit, then lay the current mix on without re-encoding the picture.
# ./finish.sh [master.mp4] [name] ; LIMIT is in bytes, ZONES (x264: first,last,b=multiplier/...) moves bits to chosen frames. Engine format: X @Nullholt (CC-BY-4.0).
cd "$(dirname "$0")"; set -e
IN=${1:-../out/master_video.mp4}; NAME=${2:-in_this_town_4k60}; LIMIT=${LIMIT:-100000000}; FIT=${IN%.mp4}_fit.mp4
DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$IN"); FPS=$(ffprobe -v error -select_streams v -show_entries stream=r_frame_rate -of csv=p=0 "$IN")
# room for picture: 96% of the limit, minus 320k audio and container overhead
ROOM=$(python3 -c "print(int($LIMIT*.96 - $DUR*(320000+8000)/8))"); [ "$ROOM" -gt 0 ]
if [ "$(stat -c %s "$IN")" -le "$ROOM" ]; then echo "master already fits, picture kept as is"; V=$IN
else V=$FIT; KEY="$(stat -c '%s %Y' "$IN") $LIMIT $ZONES"
  if [ ! -f "$FIT" ] || [ "$(cat "$FIT.key" 2>/dev/null)" != "$KEY" ]; then
    BR=$(python3 -c "print(int($ROOM*8/$DUR))"); echo "two-pass picture at $BR bit/s"; G=$(python3 -c "print(round($FPS)*2)"); L="$FIT.pass"
    C=(-an -c:v libx264 -profile:v high -pix_fmt yuv420p -preset medium -b:v $BR -maxrate $((BR*3)) -bufsize $((BR*4)) -g $G -aq-mode 3 -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv -passlogfile "$L"); [ -n "$ZONES" ] && C+=(-x264-params "zones=$ZONES")
    ffmpeg -y -v error -i "$IN" "${C[@]}" -pass 1 -f null - ; ffmpeg -y -v error -i "$IN" "${C[@]}" -pass 2 -movflags +faststart "$FIT.part.mp4"; mv "$FIT.part.mp4" "$FIT"; echo "$KEY" > "$FIT.key"; rm -f "$L"*
  fi
fi
for a in mix nomusic; do o=../out/$NAME.mp4; [ $a = nomusic ] && o=../out/${NAME}_nomusic.mp4
  ffmpeg -y -v error -i "$V" -i ../audio/$a.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -ar 48000 -movflags +faststart "$o"
  S=$(stat -c %s "$o"); echo "$o $S bytes"; [ "$S" -lt "$LIMIT" ] || { echo "OVER LIMIT"; exit 1; }; done
