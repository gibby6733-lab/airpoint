#!/bin/bash
# Put the current mix on the finished picture without re-encoding it. Engine format: X @Nullholt (CC-BY-4.0).
cd "$(dirname "$0")"; set -e
for a in mix nomusic; do n=in_this_town_4k60; [ $a = nomusic ] && n=${n}_nomusic
ffmpeg -y -v error -i ../out/master_video.mp4 -i ../audio/$a.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -ar 48000 -movflags +faststart ../out/$n.mp4; done; ls -la ../out/in_this_town_4k60*.mp4
